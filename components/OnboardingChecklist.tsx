"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import { Button } from "./Button";

type OnboardingStats = {
  totalFarms: number;
  cropCount: number;
  inventoryCount: number;
  taskCount: number;
};

const STORAGE_KEY = "agri-onboarding-complete";

type OnboardingChecklistProps = {
  stats: OnboardingStats;
};

export function OnboardingChecklist({ stats }: OnboardingChecklistProps) {
  const [open, setOpen] = useState(false);

  const steps = [
    { id: "farm", label: "Create farm profile", href: "/farms", done: stats.totalFarms > 0 },
    { id: "crops", label: "Register crops & livestock", href: "/crops", done: stats.cropCount > 0 },
    { id: "inventory", label: "Set up inventory", href: "/inventory", done: stats.inventoryCount > 0 },
    { id: "tasks", label: "Start activity tracking", href: "/tasks", done: stats.taskCount > 0 },
  ];

  const completedCount = steps.filter((step) => step.done).length;
  const allComplete = completedCount === steps.length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(STORAGE_KEY) === "true") return;
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!allComplete) return;
    localStorage.setItem(STORAGE_KEY, "true");
    setOpen(false);
  }, [allComplete]);

  if (!open) {
    return null;
  }

  return (
    <div className="onboarding-modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
      <div
        className="onboarding-modal"
        role="dialog"
        aria-labelledby="onboarding-title"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="onboarding-modal-header">
          <div>
            <h2 id="onboarding-title">Onboarding checklist</h2>
            <p>
              {completedCount} of {steps.length} steps complete
            </p>
          </div>
          <Button variant="icon" type="button" onClick={() => setOpen(false)} aria-label="Close checklist">
            <FiX aria-hidden="true" />
          </Button>
        </header>

        <ol className="onboarding-steps">
          {steps.map((step) => (
            <li key={step.id} className={step.done ? "done" : ""}>
              <span className="onboarding-step-icon" aria-hidden="true">
                {step.done ? <FiCheck /> : step.id}
              </span>
              <Link href={step.href} onClick={() => setOpen(false)}>
                {step.label}
              </Link>
            </li>
          ))}
        </ol>

        {allComplete ? (
          <p className="form-success">All set! Your workspace is ready for farm operations.</p>
        ) : (
          <p className="form-hint">Complete each step to unlock the full platform. This checklist closes when finished.</p>
        )}
      </div>
    </div>
  );
}
