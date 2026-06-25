import { prisma } from "./prisma";
import {
  getSubscriptionPlan,
  isPaidSubscriptionPlan,
  type PaidPlanId,
  type SubscriptionPlanId,
} from "./subscription-plans";

export async function activateSubscriptionPlan(input: {
  userId: string;
  organizationId: string | null;
  plan: SubscriptionPlanId;
  amount?: number | null;
  currency?: string;
  paymentMethod?: string;
  paymentReference?: string;
}) {
  const planConfig = getSubscriptionPlan(input.plan);
  if (!planConfig) {
    throw new Error("Invalid subscription plan.");
  }

  const periodStart = new Date();
  const periodEnd = new Date(periodStart);
  periodEnd.setDate(periodEnd.getDate() + planConfig.billingCycleDays);

  await prisma.subscription.updateMany({
    where: { userId: input.userId, status: "active" },
    data: { status: "cancelled" },
  });

  const subscription = await prisma.subscription.create({
    data: {
      plan: input.plan,
      status: "active",
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      amount: input.amount ?? planConfig.amount,
      currency: input.currency ?? planConfig.currency,
      paymentMethod: input.paymentMethod ?? (isPaidSubscriptionPlan(input.plan) ? "flutterwave" : null),
      stripeSubscriptionId: input.paymentReference ?? null,
      userId: input.userId,
      organizationId: input.organizationId,
    },
  });

  if (input.organizationId) {
    await prisma.organization.update({
      where: { id: input.organizationId },
      data: {
        plan: input.plan,
        maxUsers: planConfig.maxUsers,
        maxFarms: planConfig.maxFarms,
      },
    });
  }

  return subscription;
}

export function assertPaidPlan(plan: string): asserts plan is PaidPlanId {
  if (!isPaidSubscriptionPlan(plan)) {
    throw new Error("This plan requires a custom quote.");
  }
}
