"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { FiCopy, FiRefreshCw, FiShield, FiShieldOff } from "react-icons/fi";
import Image from "next/image";
import { AuthAlert } from "./AuthAlert";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";
import { readApiResponse, toUserFetchError } from "../lib/api-response";

type MfaStatus = {
  mfaEnabled: boolean;
  hasPendingSecret: boolean;
};

type MfaSetup = {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
};

export function MfaSettings() {
  const { t } = useLanguage();
  const { update: updateSession } = useSession();
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [code, setCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const data = await readApiResponse<MfaStatus>(
        await fetch("/api/settings/mfa"),
        "Unable to load MFA status."
      );
      setStatus(data);
      if (data.mfaEnabled) {
        setSetup(null);
        setCode("");
      }
    } catch (caughtError) {
      setError(toUserFetchError(caughtError));
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  async function handleStartSetup() {
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const data = await readApiResponse<MfaSetup>(
        await fetch("/api/settings/mfa/setup", { method: "POST" }),
        "Unable to start multi-factor setup."
      );
      setSetup(data);
      setCode("");
    } catch (caughtError) {
      setError(toUserFetchError(caughtError));
    } finally {
      setBusy(false);
    }
  }

  async function handleEnable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(code)) {
      setError(t("settings.mfa.invalidCode"));
      return;
    }

    setBusy(true);

    try {
      await readApiResponse(
        await fetch("/api/settings/mfa/enable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        }),
        "Unable to enable multi-factor authentication."
      );

      setSetup(null);
      setCode("");
      setMessage(t("settings.mfa.enabledMessage"));
      await loadStatus();
      await updateSession({}).catch(() => undefined);
    } catch (caughtError) {
      setError(toUserFetchError(caughtError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!disablePassword || !/^\d{6}$/.test(disableCode)) {
      setError(t("settings.mfa.disableValidation"));
      return;
    }

    setBusy(true);

    try {
      await readApiResponse(
        await fetch("/api/settings/mfa/disable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: disablePassword, code: disableCode }),
        }),
        "Unable to disable multi-factor authentication."
      );

      setDisablePassword("");
      setDisableCode("");
      setMessage(t("settings.mfa.disabledMessage"));
      await loadStatus();
      await updateSession({}).catch(() => undefined);
    } catch (caughtError) {
      setError(toUserFetchError(caughtError));
    } finally {
      setBusy(false);
    }
  }

  async function copySecret() {
    if (!setup) {
      return;
    }
    try {
      await navigator.clipboard.writeText(setup.secret);
      setMessage(t("settings.mfa.secretCopied"));
    } catch {
      setError(t("settings.mfa.copyFailed"));
    }
  }

  if (!status) {
    return <p className="form-hint">{t("common.loading")}</p>;
  }

  return (
    <div className="mfa-settings">
      <div className="mfa-status-row">
        <span className={`status-pill ${status.mfaEnabled ? "healthy" : "attention"}`}>
          {status.mfaEnabled ? t("settings.mfa.enabled") : t("settings.mfa.disabled")}
        </span>
        <span className="mfa-status-required">{t("settings.mfa.enforced")}</span>
      </div>

      {!status.mfaEnabled ? (
        <AuthAlert variant="info">{t("settings.mfa.requiredNotice")}</AuthAlert>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}

      {!status.mfaEnabled && !setup ? (
        <div className="form-actions">
          <Button variant="primary" type="button" onClick={handleStartSetup} disabled={busy}>
            <FiShield aria-hidden="true" />
            {t("settings.mfa.start")}
          </Button>
        </div>
      ) : null}

      {setup ? (
        <form className="mfa-setup" onSubmit={handleEnable}>
          <div className="mfa-setup-steps">
            <div className="mfa-qr-block">
              <Image src={setup.qrDataUrl} alt={t("settings.mfa.qrAlt")} className="mfa-qr" width={220} height={220} />
            </div>
            <div className="mfa-setup-guide">
              <p>{t("settings.mfa.step1")}</p>
              <p>{t("settings.mfa.step2")}</p>
              <label className="mfa-secret-label">
                {t("settings.mfa.secretLabel")}
                <span className="mfa-secret">
                  {setup.secret}
                  <button
                    type="button"
                    className="mfa-copy-btn"
                    onClick={copySecret}
                    aria-label={t("settings.mfa.copySecret")}
                  >
                    <FiCopy aria-hidden="true" />
                  </button>
                </span>
              </label>
            </div>
          </div>

          <label className="mfa-code-field">
            {t("settings.mfa.codeLabel")}
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              required
              aria-invalid={Boolean(error)}
            />
          </label>

          <div className="form-actions">
            <Button variant="primary" type="submit" disabled={busy}>
              {t("settings.mfa.confirm")}
            </Button>
            <Button
              variant="secondary"
              type="button"
              disabled={busy}
              onClick={handleStartSetup}
              title={t("settings.mfa.regenerateTitle")}
            >
              <FiRefreshCw aria-hidden="true" />
              {t("settings.mfa.regenerate")}
            </Button>
          </div>
        </form>
      ) : null}

      {status.mfaEnabled ? (
        <form className="mfa-disable" onSubmit={handleDisable}>
          <h3>{t("settings.mfa.disableTitle")}</h3>
          <p className="form-hint">{t("settings.mfa.disableHint")}</p>
          <div className="form-grid">
            <label>
              {t("settings.mfa.passwordLabel")}
              <input
                type="password"
                autoComplete="current-password"
                value={disablePassword}
                onChange={(event) => setDisablePassword(event.target.value)}
                required
              />
            </label>
            <label>
              {t("settings.mfa.codeLabel")}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={disableCode}
                onChange={(event) => setDisableCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                required
              />
            </label>
          </div>
          <div className="form-actions">
            <Button variant="secondary" type="submit" disabled={busy}>
              <FiShieldOff aria-hidden="true" />
              {t("settings.mfa.disable")}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
