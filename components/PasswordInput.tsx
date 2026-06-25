"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { FiEye, FiEyeOff, FiLock } from "react-icons/fi";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  icon?: ReactNode;
};

export function PasswordInput({ icon, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span className={`auth-input password-input${className ? ` ${className}` : ""}`}>
      {icon ?? <FiLock aria-hidden="true" />}
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
      </button>
    </span>
  );
}
