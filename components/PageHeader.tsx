import type { ReactNode } from "react";
import { RoleBadge } from "./RoleBadge";

type PageHeaderProps = {
  title: string;
  description: string;
  actions?: ReactNode;
  showRole?: boolean;
};

export function PageHeader({ title, description, actions, showRole = true }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header-copy">
        <div className="page-header-title-row">
          <h1>{title}</h1>
          {showRole ? <RoleBadge /> : null}
        </div>
        <p>{description}</p>
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </header>
  );
}
