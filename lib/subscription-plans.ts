export type PaidPlanId = "pro";

export type SubscriptionPlanId = "free" | PaidPlanId | "enterprise";

export type SubscriptionPlanConfig = {
  id: SubscriptionPlanId;
  amount: number | null;
  currency: string;
  maxUsers: number;
  maxFarms: number;
  billingCycleDays: number;
  trialPeriodDays: number;
};

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlanId, SubscriptionPlanConfig> = {
  free: {
    id: "free",
    amount: 0,
    currency: "NGN",
    maxUsers: 10,
    maxFarms: 3,
    billingCycleDays: 30,
    trialPeriodDays: 0,
  },
  pro: {
    id: "pro",
    amount: 49000,
    currency: "NGN",
    maxUsers: 10,
    maxFarms: 5,
    billingCycleDays: 180,   // bi-annual (6 months)
    trialPeriodDays: 90,     // 3 months free trial
  },
  enterprise: {
    id: "enterprise",
    amount: null,
    currency: "NGN",
    maxUsers: 50,
    maxFarms: 20,
    billingCycleDays: 180,   // bi-annual (6 months)
    trialPeriodDays: 90,     // 3 months free trial
  },
};

export const FREE_PLAN_MAX_USERS = SUBSCRIPTION_PLANS.free.maxUsers;

export function isFreeSubscriptionPlan(plan: string) {
  return (plan.trim().toLowerCase() || "free") === "free";
}

export function getSubscriptionPlan(plan: string): SubscriptionPlanConfig | null {
  const key = plan.trim().toLowerCase() as SubscriptionPlanId;
  return SUBSCRIPTION_PLANS[key] ?? null;
}

export function getPlanLimits(plan: string) {
  const config = getSubscriptionPlan(plan);
  if (!config) {
    return null;
  }
  return { maxUsers: config.maxUsers, maxFarms: config.maxFarms };
}

export function isPaidSubscriptionPlan(plan: string): plan is PaidPlanId {
  const config = getSubscriptionPlan(plan);
  return config != null && config.amount != null && config.amount > 0;
}

export function buildPaymentReference(userId: string, plan: PaidPlanId) {
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return `agri_${userId}_${plan}_${suffix}`;
}

export function parsePaymentReference(txRef: string) {
  const match = /^agri_([^_]+)_([^_]+)_[a-z0-9]+$/i.exec(txRef.trim());
  if (!match) {
    return null;
  }

  return {
    userId: match[1],
    plan: match[2].toLowerCase() as PaidPlanId,
  };
}
