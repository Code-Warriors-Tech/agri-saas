import { UserRole } from '@prisma/client';
import { FREE_PLAN_MAX_USERS } from './subscription-plans';
import { checkRateLimit } from './rate-limit';
import { generateSecureToken } from './security';
import bcrypt from 'bcryptjs';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './prisma';
import type { AppRole } from './roles';
import { isOrganizationActive, organizationSuspendedMessage } from './organization-access';
import { isSuperAdmin } from './super-admin';
import { INCORRECT_CREDENTIALS_MESSAGE, EMAIL_NOT_VERIFIED_MESSAGE, toUserAuthError } from './auth-messages';

import { getGoogleOAuthCredentials, hasGoogleOAuth } from './oauth-config';

const allowGoogleSignup = process.env.ALLOW_GOOGLE_SIGNUP === 'true';

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions['adapter'],
  providers: [
    ...(hasGoogleOAuth
      ? [
          GoogleProvider({
            clientId: getGoogleOAuthCredentials()!.clientId,
            clientSecret: getGoogleOAuthCredentials()!.clientSecret,
          }),
        ]
      : []),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email address', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          throw new Error(INCORRECT_CREDENTIALS_MESSAGE);
        }

        const loginLimit = checkRateLimit(`login:${email}`, 10, 15 * 60 * 1000);
        if (!loginLimit.allowed) {
          throw new Error(INCORRECT_CREDENTIALS_MESSAGE);
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email },
            include: { organization: true },
          });

          if (!user?.password) {
            throw new Error(INCORRECT_CREDENTIALS_MESSAGE);
          }

          if (!user.emailVerified) {
            throw new Error(EMAIL_NOT_VERIFIED_MESSAGE);
          }

          const passwordValid = await bcrypt.compare(password, user.password);
          if (!passwordValid) {
            throw new Error(INCORRECT_CREDENTIALS_MESSAGE);
          }

          if (
            !isSuperAdmin(user.role) &&
            user.organization &&
            !isOrganizationActive(user.organization.status)
          ) {
            throw new Error(organizationSuspendedMessage());
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: user.role as AppRole,
            organizationId: user.organizationId,
            organization: user.organization,
          };
        } catch (error) {
          throw toUserAuthError(error);
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.organizationId = user.organizationId;
        token.organization = user.organization;
      }

      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          include: {
            organization: {
              select: { id: true, name: true, slug: true, plan: true, status: true },
            },
          },
        });

        if (!dbUser) {
          return token;
        }

        token.role = dbUser.role as AppRole;
        token.organizationId = dbUser.organizationId;
        token.organization = dbUser.organization;
      }

      return token;
    },
    async session({ session, token }) {
      if (!token.id) {
        return session;
      }

      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as AppRole;
        session.user.organizationId = token.organizationId as string | null;
        session.user.organization = token.organization as typeof session.user.organization;
      }
      return session;
    },
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email! },
        });

        if (!existingUser) {
          if (!allowGoogleSignup) {
            return false;
          }

          const defaultOrg = await prisma.organization.create({
            data: {
              name: `${user.name}'s Farm`,
              slug: `${user.name?.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
              plan: 'free',
              maxUsers: FREE_PLAN_MAX_USERS,
              maxFarms: 3,
            },
          });

          await prisma.user.create({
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

export async function inviteUserToOrganization(
  organizationId: string,
  invitedById: string,
  email: string,
  role: UserRole
) {
  const token = generateSecureToken(32);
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
