"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

export function SubscriptionManager() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const { can } = usePermissions();
  const canManage = can("canManageSubscription");
  const [currentPlan, setCurrentPlan] = useState("free");
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const plans = useMemo(
    () => [
      {
        id: "free",
        name: t("subscription.plan.free"),
        price: t("subscription.plan.freePrice"),
        description: t("subscription.plan.freeDesc"),
        features: [
          t("subscription.features.farmProfiles"),
          t("subscription.features.cropLivestock"),
          t("subscription.features.taskReminders"),
          t("subscription.features.inAppNotifications"),
        ],
        selfService: true,
        payable: false,
      },
      {
        id: "pro",
        name: t("subscription.plan.pro"),
        price: t("subscription.plan.proPrice"),
        description: t("subscription.plan.proDesc"),
        features: [
          t("subscription.features.everythingFree"),
          t("subscription.features.yieldReports"),
          t("subscription.features.costRevenue"),
          t("subscription.features.seasonKpi"),
        ],
        selfService: false,
        payable: true,
      },
      {
        id: "enterprise",
        name: t("subscription.plan.enterprise"),
        price: t("subscription.plan.enterprisePrice"),
        description: t("subscription.plan.enterpriseDesc"),
        features: [
          t("subscription.features.everythingPro"),
          t("subscription.features.multiOrg"),
          t("subscription.features.apiAccess"),
          t("subscription.features.dedicatedSupport"),
        ],
        selfService: false,
        payable: false,
      },
    ],
    [t],
  );

  const loadSubscription = useCallback(() => {
    return fetch("/api/subscribe")
      .then((res) => res.json())
      .then(
        (data: {
          effectivePlan?: string;
          subscription?: { plan: string } | null;
          billingEnabled?: boolean;
        }) => {
          const plan = data.effectivePlan ?? data.subscription?.plan ?? "free";
          setCurrentPlan(plan);
          setSelectedPlan(plan);
          setBillingEnabled(Boolean(data.billingEnabled));
        },
      );
  }, []);

  const verifyPayment = useCallback(
    async (transactionId: string, txRef: string) => {
      setIsSubmitting(true);
      setMessage("");
      setError("");

      try {
        const response = await fetch("/api/subscribe/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transactionId, txRef }),
        });
        const data = (await response.json()) as {
          success?: boolean;
          message?: string;
          error?: string;
          subscription?: { plan: string };
        };

        if (!response.ok || !data.success) {
          throw new Error(data.error ?? t("subscription.errors.paymentFailed"));
        }

        const planId = data.subscription?.plan ?? "pro";
        setCurrentPlan(planId);
        setSelectedPlan(planId);
        setMessage(data.message ?? t("subscription.paymentSuccess", { plan: planId }));
        setIsOpen(false);
        window.history.replaceState({}, "", "/subscription");
      } catch (caughtError) {
        setError(
          caughtError instanceof Error ? caughtError.message : t("subscription.errors.paymentFailed"),
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [t],
  );

  useEffect(() => {
    loadSubscription().finally(() => setLoading(false));
  }, [loadSubscription]);

  useEffect(() => {
    if (searchParams.get("payment") !== "flutterwave") {
      return;
    }

    const status = searchParams.get("status");
    const transactionId = searchParams.get("transaction_id");
    const txRef = searchParams.get("tx_ref");

    if (status === "cancelled") {
      setError(t("subscription.errors.paymentCancelled"));
      window.history.replaceState({}, "", "/subscription");
      return;
    }

    if (transactionId && txRef) {
      void verifyPayment(transactionId, txRef);
    }
  }, [searchParams, t, verifyPayment]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const plan = plans.find((p) => p.id === selectedPlan);
    if (!plan) {
      return;
    }

    if (plan.id === "free") {
      setIsSubmitting(true);

      try {
        const response = await fetch("/api/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan: selectedPlan }),
        });
        const data = (await response.json()) as { success?: boolean; message?: string; error?: string };

        if (!response.ok || !data.success) {
          throw new Error(data.error ?? t("subscription.errors.updateFailed"));
        }

        setCurrentPlan(selectedPlan);
        setMessage(data.message ?? t("subscription.success", { plan: plan.name }));
        setIsOpen(false);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error ? caughtError.message : t("subscription.errors.updateFailed"),
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (plan.payable && billingEnabled) {
      setIsSubmitting(true);

      try {
        const response = await fetch("/api/subscribe/payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan: selectedPlan }),
        });
        const data = (await response.json()) as {
          success?: boolean;
          paymentLink?: string;
          error?: string;
        };

        if (!response.ok || !data.paymentLink) {
          throw new Error(data.error ?? t("subscription.errors.paymentStartFailed"));
        }

        window.location.href = data.paymentLink;
      } catch (caughtError) {
        setError(
          caughtError instanceof Error ? caughtError.message : t("subscription.errors.paymentStartFailed"),
        );
        setIsSubmitting(false);
      }
      return;
    }

    setError(t("subscription.paidUpgradeError"));
  }

  const activePlan = plans.find((plan) => plan.id === currentPlan);
  const selectedPlanConfig = plans.find((plan) => plan.id === selectedPlan);
  const canSelectPlan = (plan: (typeof plans)[number]) => {
    if (plan.id === "free") {
      return true;
    }
    if (plan.payable && billingEnabled) {
      return true;
    }
    return false;
  };

  const submitLabel =
    selectedPlan === "free"
      ? isSubmitting
        ? t("subscription.confirmSubmitting")
        : t("subscription.confirmFree")
      : isSubmitting
        ? t("subscription.paymentRedirecting")
        : t("subscription.payWithFlutterwave");

  const submitDisabled =
    isSubmitting ||
    selectedPlan === currentPlan ||
    !canSelectPlan(selectedPlanConfig ?? plans[0]);

  if (loading) {
    return <p className="form-hint">{t("subscription.loading")}</p>;
  }

  return (
    <div className="subscription-manager">
      <div className="subscription-summary">
        <div>
          <strong>{t("subscription.currentPlan")}</strong>
          <p>
            {activePlan?.name ?? currentPlan} — {activePlan?.price}
          </p>
          <p>{activePlan?.description}</p>
          {billingEnabled ? <p className="form-hint">{t("subscription.flutterwaveEnabled")}</p> : null}
        </div>
        {canManage ? (
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            {t("subscription.managePlan")}
          </Button>
        ) : null}
      </div>

      {isOpen && canManage ? (
        <form className="subscription-form" onSubmit={handleSubmit}>
          <p className="form-hint">
            {billingEnabled ? t("subscription.manageHintBilling") : t("subscription.manageHintPaid")}
          </p>
          <div className="plan-grid">
            {plans.map((plan) => {
              const selectable = canSelectPlan(plan);
              return (
                <label
                  className={`plan-option${selectedPlan === plan.id ? " selected" : ""}${!selectable ? " disabled" : ""}`}
                  key={plan.id}
                >
                  <input
                    type="radio"
                    name="plan"
                    value={plan.id}
                    checked={selectedPlan === plan.id}
                    disabled={!selectable}
                    onChange={(event) => setSelectedPlan(event.target.value)}
                  />
                  <span>
                    <strong>{plan.name}</strong>
                    <small>{plan.price}</small>
                    {!selectable ? (
                      <small>
                        {" "}
                        — {t("subscription.contactSupport")}
                      </small>
                    ) : null}
                    {plan.payable && billingEnabled ? (
                      <small> — {t("subscription.payOnline")}</small>
                    ) : null}
                    <em>{plan.description}</em>
                    <ul className="plan-features">
                      {plan.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </span>
                </label>
              );
            })}
          </div>

          {error ? <p className="form-error">{error}</p> : null}

          <div className="form-actions">
            <Button type="button" onClick={() => setIsOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" type="submit" disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
