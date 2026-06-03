"use client";

import { type FormEvent, useState } from "react";
import { usePermissions } from "../hooks/usePermissions";
import { Button } from "./Button";

const plans = [
  {
    id: "free",
    name: "Free",
    price: "₦0/mo",
    description: "Basic farm management for getting started.",
    features: ["Farm & field profiles", "Crop tracking", "Task reminders", "In-app notifications"],
  },
  {
    id: "pro",
    name: "Pro",
    price: "₦49,000/mo",
    description: "Analytics, reporting, and advanced operational visibility.",
    features: ["Everything in Free", "Yield & productivity reports", "Cost & revenue snapshots", "Seasonal KPI tracking"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    description: "Multi-user operations with API access and priority support.",
    features: ["Everything in Pro", "Multi-organization tenants", "API access", "Dedicated support"],
  },
];

export function SubscriptionManager() {
  const { can } = usePermissions();
  const canManage = can("canManageSubscription");
  const [currentPlan, setCurrentPlan] = useState("pro");
  const [selectedPlan, setSelectedPlan] = useState("pro");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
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
            Change plan
          </Button>
        ) : null}
      </div>

      {isOpen && canManage ? (
        <form className="subscription-form" onSubmit={handleSubmit}>
          <div className="plan-grid">
            {plans.map((plan) => (
              <label className={`plan-option${selectedPlan === plan.id ? " selected" : ""}`} key={plan.id}>
                <input
                  type="radio"
                  name="plan"
                  value={plan.id}
                  checked={selectedPlan === plan.id}
                  onChange={(event) => setSelectedPlan(event.target.value)}
                />
                <span>
                  <strong>{plan.name}</strong>
                  <small>{plan.price}</small>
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
            <Button variant="primary" type="submit" disabled={isSubmitting || selectedPlan === currentPlan}>
              {isSubmitting ? "Updating..." : "Update plan"}
            </Button>
          </div>
        </form>
      ) : null}

      {message ? <p className="form-success">{message}</p> : null}
    </div>
  );
}
