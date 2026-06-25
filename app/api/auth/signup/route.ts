import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { isInvitationExpired } from "../../../../lib/invitations";
import { enforceRateLimit } from "../../../../lib/rate-limit";
import { prisma } from "../../../../lib/prisma";
import { validatePassword, generateSecureToken } from "../../../../lib/security";
import { buildAppUrl, sendEmail } from "../../../../lib/email";

const GENERIC_AUTH_ERROR =
  "Unable to create an account with these details. If you already have an account, sign in instead.";

function signupErrorMessage(error: unknown) {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "Database connection failed. Check DATABASE_URL on the server.";
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2021") {
      return "Database tables are missing. Redeploy after running prisma db push.";
    }
  }
  return "Unable to create account.";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      organization?: string;
      email?: string;
      password?: string;
      inviteToken?: string;
    };

    const name = body.name?.trim();
    const organization = body.organization?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;
    const inviteToken = body.inviteToken?.trim();

    const rateLimited = enforceRateLimit(request, "signup", 5, 60 * 60 * 1000);
    if (rateLimited) {
      return rateLimited;
    }

    if (email) {
      const emailLimited = enforceRateLimit(request, `signup-email:${email}`, 3, 60 * 60 * 1000);
      if (emailLimited) {
        return emailLimited;
      }
    }

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required." }, { status: 400 });
    }

    if (!inviteToken && !organization) {
      return NextResponse.json({ error: "Organization name is required." }, { status: 400 });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    if (inviteToken) {
      const invitation = await prisma.organizationInvitation.findUnique({
        where: { token: inviteToken },
        include: { organization: true },
      });

      if (!invitation || invitation.status !== "pending") {
        return NextResponse.json({ error: "Invalid or already used invitation." }, { status: 400 });
      }

      if (isInvitationExpired(invitation.expiresAt)) {
        return NextResponse.json({ error: "This invitation has expired." }, { status: 410 });
      }

      if (email !== invitation.email.toLowerCase()) {
        return NextResponse.json(
          { error: "Use the same email address that received the invitation." },
          { status: 400 }
        );
      }

      const memberCount = await prisma.user.count({
        where: { organizationId: invitation.organizationId },
      });

      if (memberCount >= invitation.organization.maxUsers) {
        return NextResponse.json({ error: "This workspace has reached its user limit." }, { status: 400 });
      }

      const { user, org } = await prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email,
            password: hashedPassword,
            name,
            role: invitation.role,
            organizationId: invitation.organizationId,
            emailVerified: new Date(),
          },
        });

        await tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { status: "accepted" },
        });

        await tx.subscription.create({
          data: {
            plan: invitation.organization.plan,
            status: "active",
            userId: createdUser.id,
            organizationId: invitation.organizationId,
          },
        });

        return { user: createdUser, org: invitation.organization };
      });

      return NextResponse.json(
        {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            organization: org,
            organizationId: org.id,
            role: user.role,
          },
          requiresVerification: false,
        },
        { status: 201 }
      );
    }

    const slugBase = organization!
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const { user, org } = await prisma.$transaction(async (tx) => {
      const createdOrg = await tx.organization.create({
        data: {
          name: organization!,
          slug: `${slugBase || "farm"}-${Date.now()}`,
          plan: "free",
          maxUsers: 10,
          maxFarms: 3,
        },
      });

      const createdUser = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: UserRole.ADMIN,
          organizationId: createdOrg.id,
        },
      });

      await tx.subscription.create({
        data: {
          plan: "free",
          status: "active",
          userId: createdUser.id,
          organizationId: createdOrg.id,
        },
      });

      return { user: createdUser, org: createdOrg };
    });

    const token = generateSecureToken(32);
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.verificationToken.create({
      data: { identifier: email, token, expires },
    });

    const verifyUrl = buildAppUrl(`/verify-email?token=${encodeURIComponent(token)}`, request);
    await sendEmail({
      to: email,
      subject: "Verify your AgriSaaS account",
      html: `<p>Hi ${name},</p><p>Welcome to AgriSaaS. Verify your email to sign in:</p><p><a href="${verifyUrl}">Verify email</a></p>`,
      text: `Verify your AgriSaaS account: ${verifyUrl}`,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          organization: org,
          organizationId: org.id,
          role: user.role,
        },
        requiresVerification: true,
        message: "Account created. Check your email to verify before signing in.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[signup]", error);
    const message = signupErrorMessage(error);
    const status =
      error instanceof Prisma.PrismaClientInitializationError ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
