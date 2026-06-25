"use client";

import type { ReactNode } from "react";
import { FiX } from "react-icons/fi";
import { Button } from "./Button";
import { useLanguage } from "./LanguageSelector";

type FormPanelProps = {
  title: string;
  description?: string;
  onClose?: () => void;
  children: ReactNode;
  footer?: ReactNode;
};

export function FormPanel({ title, description, onClose, children, footer }: FormPanelProps) {
  const { t } = useLanguage();

  return (
    <div className="form-panel">
      <header className="form-panel-header">
        <div>
          <h3 className="form-panel-title">{title}</h3>
          {description ? <p className="form-panel-description">{description}</p> : null}
        </div>
        {onClose ? (
          <Button variant="icon" type="button" onClick={onClose} aria-label={t("common.closeForm")}>
            <FiX aria-hidden="true" />
          </Button>
        ) : null}
      </header>
      <div className="form-panel-body">{children}</div>
      {footer ? <footer className="form-panel-footer">{footer}</footer> : null}
    </div>
  );
}
