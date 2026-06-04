"use client";

import { type FormEvent, useEffect, useState } from "react";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";

const plans = [
  {
    id: "free",
    name: "Free",
    price: "₦0/mo",
    description: "Basic farm management for getting started.",
    features: ["Farm & field profiles", "Crop & livestock tracking", "Task reminders", "In-app notifications"],
    selfService: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: "₦49,000/mo",
    description: "Analytics, reporting, and advanced operational visibility.",
    features: ["Everything in Free", "Yield & productivity reports", "Cost & revenue snapshots", "Seasonal KPI tracking"],
    selfService: false,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    description: "Multi-user operations with API access and priority support.",
    features: ["Everything in Pro", "Multi-organization tenants", "API access", "Dedicated support"],
    selfService: false,
  },
];

export function SubscriptionManager() {
  const { can } = usePermissions();
  const canManage = can("canManageSubscription");
  const [currentPlan, setCurrentPlan] = useState("free");
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/subscribe")
      .then((res) => res.json())
      .then((data: { effectivePlan?: string; subscription?: { plan: string } | null }) => {
        const plan = data.effectivePlan ?? data.subscription?.plan ?? "free";
        setCurrentPlan(plan);
        setSelectedPlan(plan);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const plan = plans.find((p) => p.id === selectedPlan);
    if (!plan?.selfService) {
      setError("Pro and Enterprise require payment setup. Contact support to upgrade.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: selectedPlan }),
      });
      const data = (await response.json()) as { success?: boolean; message?: string; error?: string };

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? "Unable to update subscription.");
      }

      setCurrentPlan(selectedPlan);
      setMessage(data.message ?? `Subscription updated to ${selectedPlan}.`);
      setIsOpen(false);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update subscription.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const activePlan = plans.find((plan) => plan.id === currentPlan);

  if (loading) {
    return <p className="form-hint">Loading subscription…</p>;
  }

  return (
    <div className="subscription-manager">
      <div className="subscription-summary">
        <div>
          <strong>Current plan</strong>
          <p>
            {activePlan?.name ?? currentPlan} — {activePlan?.price}
          </p>
          <p>{activePlan?.description}</p>
        </div>
        {canManage ? (
          <Button variant="primary" type="button" onClick={() => setIsOpen((open) => !open)}>
            Manage plan
          </Button>
        ) : null}
      </div>

      {isOpen && canManage ? (
        <form className="subscription-form" onSubmit={handleSubmit}>
          <p className="form-hint">
            Only the Free plan can be selected here. Paid upgrades require billing integration.
          </p>
          <div className="plan-grid">
            {plans.map((plan) => (
              <label
                className={`plan-option${selectedPlan === plan.id ? " selected" : ""}${!plan.selfService ? " disabled" : ""}`}
                key={plan.id}
              >
                <input
                  type="radio"
                  name="plan"
                  value={plan.id}
                  checked={selectedPlan === plan.id}
                  disabled={!plan.selfService}
                  onChange={(event) => setSelectedPlan(event.target.value)}
                />
                <span>
                  <strong>{plan.name}</strong>
                  <small>{plan.price}</small>
                  {!plan.selfService ? <small> — contact support</small> : null}
                  <em>{plan.description}</em>
                  <ul className="plan-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </span>
              </label>
            ))}
          </div>

          {error ? <p className="form-error">{error}</p> : null}

          <div className="form-actions">
            <Button type="button" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={isSubmitting || selectedPlan === currentPlan || !plans.find((p) => p.id === selectedPlan)?.selfService}
            >
              {isSubmitting ? "Updating..." : "Confirm Free plan"}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
