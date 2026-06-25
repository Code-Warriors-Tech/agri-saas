import type { ReactNode } from "react";

type AuthFieldProps = {
  label: string;
  htmlFor: string;
  icon?: ReactNode;
  hint?: string;
  error?: string;
  required?: boolean;
  unwrapped?: boolean;
  children: ReactNode;
};

export function AuthField({ label, htmlFor, icon, hint, error, required, unwrapped, children }: AuthFieldProps) {
  return (
    <div className={`auth-field${error ? " has-error" : ""}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="auth-required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {hint ? <span className="auth-field-hint">{hint}</span> : null}
      {unwrapped ? children : <div className="auth-input">{icon}{children}</div>}
      {error ? (
        <span className="auth-field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
