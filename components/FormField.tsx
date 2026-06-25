import type { ReactNode } from "react";

type FormFieldProps = {
  label: string;
  htmlFor: string;
  icon?: ReactNode;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function FormField({
  label,
  htmlFor,
  icon,
  hint,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={`form-field${error ? " has-error" : ""}${className ? ` ${className}` : ""}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="form-required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {hint ? <span className="form-field-hint">{hint}</span> : null}
      <div className="form-input-wrap">
        {icon ? <span className="form-input-icon" aria-hidden="true">{icon}</span> : null}
        {children}
      </div>
      {error ? (
        <span className="form-field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
