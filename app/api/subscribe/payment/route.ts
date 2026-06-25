import { NextResponse } from "next/server";
import { initializeFlutterwavePayment, isFlutterwaveConfigured } from "../../../../lib/flutterwave";
import { requirePermission } from "../../../../lib/api-auth";
import {
  buildPaymentReference,
  getSubscriptionPlan,
  isPaidSubscriptionPlan,
} from "../../../../lib/subscription-plans";

export async function POST(request: Request) {
  try {
    if (!isFlutterwaveConfigured()) {
      return NextResponse.json(
        { error: "Flutterwave billing is not configured." },
        { status: 503 },
      );
    }

    const auth = await requirePermission("canManageSubscription");
    if (auth.error) {
      return auth.error;
    }

    const body = (await request.json()) as { plan?: string };
    const plan = body.plan?.trim().toLowerCase() ?? "";

    if (!isPaidSubscriptionPlan(plan)) {
      return NextResponse.json(
        { error: "Only paid self-service plans can be purchased online." },
        { status: 400 },
      );
    }

    const planConfig = getSubscriptionPlan(plan);
    if (!planConfig?.amount) {
      return NextResponse.json({ error: "Plan pricing is unavailable." }, { status: 400 });
    }

    const user = auth.user!;
    const txRef = buildPaymentReference(user.id, plan);
    const baseUrl = process.env.NEXTAUTH_URL ?? new URL(request.url).origin;
    const redirectUrl = `${baseUrl}/subscription?payment=flutterwave&tx_ref=${encodeURIComponent(txRef)}`;

    const paymentLink = await initializeFlutterwavePayment({
      txRef,
      amount: planConfig.amount,
      currency: planConfig.currency,
      email: user.email ?? "billing@agrisaas.local",
      name: user.name ?? user.email ?? "AgriSaaS customer",
      plan,
      userId: user.id,
      redirectUrl,
    });

    return NextResponse.json({
      success: true,
      paymentLink,
      txRef,
      amount: planConfig.amount,
      currency: planConfig.currency,
    });
  } catch (error) {
    console.error("[subscribe payment]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to initialize Flutterwave payment.",
      },
      { status: 500 },
    );
  }
}
