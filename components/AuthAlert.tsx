import type { ReactNode } from "react";
import { FiAlertCircle, FiCheckCircle, FiInfo } from "react-icons/fi";

type AuthAlertVariant = "error" | "success" | "info";

const icons: Record<AuthAlertVariant, typeof FiInfo> = {
  error: FiAlertCircle,
  success: FiCheckCircle,
  info: FiInfo,
};

type AuthAlertProps = {
  variant?: AuthAlertVariant;
  title?: string;
  children: ReactNode;
};

export function AuthAlert({ variant = "info", title, children }: AuthAlertProps) {
  const Icon = icons[variant];

  return (
    <div className={`auth-alert auth-alert-${variant}`} role={variant === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" className="auth-alert-icon" />
      <div>
        {title ? <strong>{title}</strong> : null}
        <p>{children}</p>
      </div>
    </div>
  );
}
