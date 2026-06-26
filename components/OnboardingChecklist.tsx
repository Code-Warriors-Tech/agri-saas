"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiLayers,
  FiMapPin,
  FiPackage,
  FiX,
} from "react-icons/fi";
import { Button } from "./Button";
import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageSelector";
import { canAccess } from "../lib/permissions";

type OnboardingStats = {
  totalFarms: number;
  cropCount: number;
  inventoryCount: number;
  taskCount: number;
};

const COMPLETE_KEY = "agri-onboarding-complete";
const SNOOZE_KEY = "agri-onboarding-snooze-until";

type Step = {
  id: string;
  label: string;
  description: string;
  href: string;
  done: boolean;
  icon: typeof FiMapPin;
};

type OnboardingChecklistProps = {
  stats: OnboardingStats;
};

function isSnoozed() {
  if (typeof window === "undefined") {
    return true;
  }
  const until = localStorage.getItem(SNOOZE_KEY);
  if (!until) {
    return false;
  }
  return Date.now() < Number(until);
}

export function OnboardingChecklist({ stats }: OnboardingChecklistProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const showOnboarding = canAccess(user?.role, "canViewOnboarding");
  const [open, setOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [snoozed, setSnoozed] = useState(false);

  const steps: Step[] = useMemo(
    () => [
      {
        id: "farm",
        label: t("onboarding.steps.farm.label"),
        description: t("onboarding.steps.farm.description"),
        href: "/farms",
        done: stats.totalFarms > 0,
        icon: FiMapPin,
      },
      {
        id: "crops",
        label: t("onboarding.steps.crops.label"),
        description: t("onboarding.steps.crops.description"),
        href: "/crops",
        done: stats.cropCount > 0,
        icon: FiLayers,
      },
      {
        id: "inventory",
        label: t("onboarding.steps.inventory.label"),
        description: t("onboarding.steps.inventory.description"),
        href: "/inventory",
        done: stats.inventoryCount > 0,
        icon: FiPackage,
      },
      {
        id: "tasks",
        label: t("onboarding.steps.tasks.label"),
        description: t("onboarding.steps.tasks.description"),
        href: "/tasks",
        done: stats.taskCount > 0,
        icon: FiCheckCircle,
      },
    ],
    [stats, t],
  );

  const completedCount = steps.filter((step) => step.done).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const allComplete = completedCount === steps.length;
  const nextStepIndex = steps.findIndex((step) => !step.done);

  useEffect(() => {
    setMounted(true);
    const complete = localStorage.getItem(COMPLETE_KEY) === "true";
    const snoozeActive = isSnoozed();
    setIsComplete(complete);
    setSnoozed(snoozeActive);
    if (!complete && !snoozeActive) {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!allComplete || !open) {
      return;
    }
    setShowSuccess(true);
    setIsComplete(true);
    localStorage.setItem(COMPLETE_KEY, "true");
    const timer = window.setTimeout(() => setOpen(false), 2200);
    return () => window.clearTimeout(timer);
  }, [allComplete, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function dismissForLater() {
    const snoozeUntil = Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem(SNOOZE_KEY, String(snoozeUntil));
    setSnoozed(true);
    setOpen(false);
  }

  function reopenGuide() {
    localStorage.removeItem(SNOOZE_KEY);
    setSnoozed(false);
    setOpen(true);
  }

  if (!showOnboarding) {
    return null;
  }

  if (!mounted) {
    return null;
  }

  if (!open && !allComplete && !isComplete && snoozed) {
    return (
      <button type="button" className="onboarding-launcher" onClick={reopenGuide}>
        <span className="onboarding-launcher-ring" style={{ ["--progress" as string]: `${progressPercent}%` }} />
        <span className="onboarding-launcher-text">
          {t("onboarding.launcher")}
          <strong>
            {completedCount}/{steps.length}
          </strong>
        </span>
      </button>
    );
  }

  if (!open) {
    return null;
  }

  return (
    <div className="onboarding-modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
      <div
        className={`onboarding-modal${showSuccess ? " onboarding-modal-success" : ""}`}
        role="dialog"
        aria-labelledby="onboarding-title"
        aria-describedby="onboarding-description"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="onboarding-modal-accent" aria-hidden="true" />

        <header className="onboarding-modal-header">
          <div className="onboarding-modal-intro">
            <p className="onboarding-modal-eyebrow">{t("onboarding.eyebrow")}</p>
            <h2 id="onboarding-title">
              {showSuccess ? t("onboarding.title.complete") : t("onboarding.title.inProgress")}
            </h2>
            <p id="onboarding-description">
              {showSuccess
                ? t("onboarding.description.complete")
                : t("onboarding.description.inProgress")}
            </p>
          </div>
          <Button variant="icon" type="button" onClick={() => setOpen(false)} aria-label={t("onboarding.closeAria")}>
            <FiX aria-hidden="true" />
          </Button>
        </header>

        {!showSuccess ? (
          <>
            <div className="onboarding-progress-card">
              <div
                className="onboarding-progress-ring"
                style={{ ["--progress" as string]: `${progressPercent}%` }}
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t("onboarding.progress.aria", {
                  completed: completedCount,
                  total: steps.length,
                })}
              >
                <span className="onboarding-progress-value">{progressPercent}%</span>
              </div>
              <div className="onboarding-progress-copy">
                <strong>
                  {t("onboarding.progress.summary", { completed: completedCount, total: steps.length })}
                </strong>
                <span>
                  {nextStepIndex >= 0
                    ? t("onboarding.progress.upNext", { step: steps[nextStepIndex]?.label ?? "" })
                    : t("onboarding.progress.allDone")}
                </span>
              </div>
            </div>

            <ol className="onboarding-steps">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isNext = !step.done && index === nextStepIndex;

                return (
                  <li
                    key={step.id}
                    className={`onboarding-step${step.done ? " is-done" : ""}${isNext ? " is-next" : ""}`}
                  >
                    <span className="onboarding-step-marker" aria-hidden="true">
                      {step.done ? <FiCheck /> : <Icon />}
                    </span>

                    <div className="onboarding-step-body">
                      <div className="onboarding-step-top">
                        <span className="onboarding-step-index">
                          {t("onboarding.step.index", { n: index + 1 })}
                        </span>
                        {step.done ? (
                          <span className="onboarding-step-badge done">{t("onboarding.step.done")}</span>
                        ) : null}
                        {isNext ? (
                          <span className="onboarding-step-badge next">{t("onboarding.step.upNext")}</span>
                        ) : null}
                      </div>
                      <h3>{step.label}</h3>
                      <p>{step.description}</p>
                    </div>

                    {step.done ? (
                      <span className="onboarding-step-action done" aria-hidden="true">
                        <FiCheck />
                      </span>
                    ) : (
                      <Link href={step.href} className="onboarding-step-action" onClick={() => setOpen(false)}>
                        {isNext ? t("onboarding.step.start") : t("onboarding.step.open")}
                        <FiArrowRight aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>

            <footer className="onboarding-modal-footer">
              <button type="button" className="onboarding-skip" onClick={dismissForLater}>
                {t("onboarding.remindTomorrow")}
              </button>
              {nextStepIndex >= 0 ? (
                <Button
                  variant="primary"
                  href={steps[nextStepIndex].href}
                  onClick={() => setOpen(false)}
                >
                  {t("onboarding.continueSetup")}
                </Button>
              ) : null}
            </footer>
          </>
        ) : (
          <div className="onboarding-success-panel" role="status">
            <div className="onboarding-success-icon" aria-hidden="true">
              <FiCheckCircle />
            </div>
            <p>{t("onboarding.closing")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
