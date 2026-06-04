import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { isInvitationExpired } from "../../../../lib/invitations";
import { prisma } from "../../../../lib/prisma";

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

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required." }, { status: 400 });
    }

    if (!inviteToken && !organization) {
      return NextResponse.json({ error: "Organization name is required." }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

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

    // Return user data (excluding password)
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
