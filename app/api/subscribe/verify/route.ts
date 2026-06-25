import { NextResponse } from "next/server";
import {
  isFlutterwaveConfigured,
  isSuccessfulFlutterwavePayment,
  verifyFlutterwaveTransaction,
} from "../../../../lib/flutterwave";
import { requirePermission } from "../../../../lib/api-auth";
import {
  getSubscriptionPlan,
  isPaidSubscriptionPlan,
  parsePaymentReference,
} from "../../../../lib/subscription-plans";
import { activateSubscriptionPlan } from "../../../../lib/subscription-service";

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

    const body = (await request.json()) as {
      transactionId?: string | number;
      txRef?: string;
    };

    const transactionId = String(body.transactionId ?? "").trim();
    const txRef = body.txRef?.trim() ?? "";

    if (!transactionId || !txRef) {
      return NextResponse.json(
        { error: "Transaction ID and payment reference are required." },
        { status: 400 },
      );
    }

    const parsedReference = parsePaymentReference(txRef);
    if (!parsedReference || parsedReference.userId !== auth.user!.id) {
      return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
    }

    if (!isPaidSubscriptionPlan(parsedReference.plan)) {
      return NextResponse.json({ error: "Invalid subscription plan." }, { status: 400 });
    }

    const planConfig = getSubscriptionPlan(parsedReference.plan);
    if (!planConfig?.amount) {
      return NextResponse.json({ error: "Plan pricing is unavailable." }, { status: 400 });
    }

    const payment = await verifyFlutterwaveTransaction(transactionId);

    if (!isSuccessfulFlutterwavePayment(payment)) {
      return NextResponse.json({ error: "Payment was not successful." }, { status: 402 });
    }

    if (payment.tx_ref !== txRef) {
      return NextResponse.json({ error: "Payment reference mismatch." }, { status: 400 });
    }

    if (payment.currency !== planConfig.currency || Number(payment.amount) < planConfig.amount) {
      return NextResponse.json({ error: "Paid amount does not match plan price." }, { status: 400 });
    }

    const subscription = await activateSubscriptionPlan({
      userId: auth.user!.id,
      organizationId: auth.user!.organizationId,
      plan: parsedReference.plan,
      amount: Number(payment.amount),
      currency: payment.currency,
      paymentMethod: "flutterwave",
      paymentReference: txRef,
    });

    return NextResponse.json({
      success: true,
      message: `Subscription upgraded to ${parsedReference.plan}.`,
      subscription: {
        id: subscription.id,
        plan: subscription.plan,
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd,
      },
    });
  } catch (error) {
    console.error("[subscribe verify]", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to verify Flutterwave payment.",
      },
      { status: 500 },
    );
  }
}
