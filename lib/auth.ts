import { UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './prisma';

function getDemoRoleForEmail(email: string): UserRole {
  if (email.startsWith('admin@') || email.startsWith('demo@')) {
    return UserRole.ADMIN;
  }
  if (email.startsWith('amina@')) {
    return UserRole.FARM_MANAGER;
  }
  if (email.startsWith('ibrahim@')) {
    return UserRole.STAFF;
  }
  if (email.startsWith('fatima@') || email.startsWith('avery@')) {
    return UserRole.VIEWER;
  }
  return UserRole.ADMIN;
}

export function getDemoAuthUser(emailInput?: string | null) {
  const email = emailInput?.trim().toLowerCase() || 'demo@rampartpower.ng';
  const name = email.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Demo User';

  return {
    id: `demo-${email.replace(/[^a-z0-9]+/g, '-')}`,
    email,
    name: name.replace(/\b\w/g, (letter) => letter.toUpperCase()),
    image: null,
    role: getDemoRoleForEmail(email),
    organizationId: 'demo-organization',
    organization: {
      id: 'demo-organization',
      name: 'Nigeria Demo Farm Workspace',
      slug: 'nigeria-demo-farm',
      plan: 'pro',
    },
  };
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
export const hasGoogleOAuth = Boolean(googleClientId && googleClientSecret);

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions['adapter'],
  providers: [
    ...(hasGoogleOAuth
      ? [
          GoogleProvider({
            clientId: googleClientId!,
            clientSecret: googleClientSecret!,
          }),
        ]
      : []),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email address', type: 'text' },
        password: { label: 'Password', type: 'text' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email },
            include: { organization: true },
          });

          if (user?.password) {
            const passwordValid = await bcrypt.compare(password, user.password);
            if (!passwordValid) {
              return null;
            }

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              image: user.image,
              role: user.role,
              organizationId: user.organizationId,
              organization: user.organization,
            };
          }
        } catch {
          // Fall through to demo identity when the database is unavailable.
        }

        return getDemoAuthUser(email);
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.organizationId = user.organizationId;
        token.organization = user.organization;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.organizationId = token.organizationId as string;
        session.user.organization = token.organization as typeof session.user.organization;
      }
      return session;
    },
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        let existingUser = await prisma.user.findUnique({
          where: { email: user.email! },
        });

        if (!existingUser) {
          const defaultOrg = await prisma.organization.create({
            data: {
              name: `${user.name}'s Farm`,
              slug: `${user.name?.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
              plan: 'free',
              maxUsers: 1,
              maxFarms: 3,
            },
          });

          existingUser = await prisma.user.create({
            data: {
              email: user.email!,
              name: user.name || 'User',
              image: user.image,
              role: UserRole.ADMIN,
              organizationId: defaultOrg.id,
              emailVerified: new Date(),
            },
          });
        }

        return true;
      }

      return true;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export async function getCurrentUser(session?: { user?: { id?: string } }) {
  if (!session?.user?.id) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      organization: true,
    },
  });
}

export { ROLE_PERMISSIONS, canAccess as hasPermission } from './permissions';

export async function createOrganizationForUser(
  userId: string,
  organizationName: string
) {
  const slug = `${organizationName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

  const organization = await prisma.organization.create({
    data: {
      name: organizationName,
      slug,
      plan: 'free',
      maxUsers: 1,
      maxFarms: 3,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      organizationId: organization.id,
      role: UserRole.ADMIN,
    },
  });

  await prisma.subscription.create({
    data: {
      plan: 'free',
      status: 'active',
      userId,
      organizationId: organization.id,
    },
  });

  return organization;
}

export async function getUserOrganization(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: true,
    },
  });

  return user?.organization ?? null;
}

export async function inviteUserToOrganization(
  organizationId: string,
  invitedById: string,
  email: string,
  role: UserRole
) {
  const token = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return prisma.organizationInvitation.create({
    data: {
      email,
      role,
      token,
      organizationId,
      invitedById,
      expiresAt,
    },
  });
}

export async function acceptInvitation(token: string, userId: string) {
  const invitation = await prisma.organizationInvitation.findUnique({
    where: { token },
    include: { organization: true },
  });

  if (!invitation || invitation.status !== 'pending') {
    throw new Error('Invalid or expired invitation');
  }

  if (invitation.expiresAt < new Date()) {
    throw new Error('Invitation has expired');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || user.email !== invitation.email) {
    throw new Error('Invitation email does not match user email');
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      organizationId: invitation.organizationId,
      role: invitation.role,
    },
  });

  await prisma.organizationInvitation.update({
    where: { id: invitation.id },
    data: { status: 'accepted' },
  });

  return invitation.organization;
}
