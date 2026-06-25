import Link from "next/link";
import type { ReactNode } from "react";
import { FiGrid, FiPackage, FiUsers } from "react-icons/fi";
import { BrandLogo } from "./BrandLogo";

const highlights = [
  { icon: FiGrid, text: "Track crops and field cycles in one place" },
  { icon: FiPackage, text: "Monitor inventory and farm resources" },
  { icon: FiUsers, text: "Collaborate with your team in real time" },
];

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

export function AuthLayout({ title, subtitle, children, footer, wide = false }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-hero" aria-label="AgriSaaS overview">
        <div className="auth-hero-inner">
          <Link href="/" className="auth-hero-logo" aria-label="AgriSaaS home">
            <BrandLogo variant="auth" priority />
          </Link>
          <p className="auth-hero-tagline">Farm operations platform for teams of every size</p>
          <h2 className="auth-hero-headline">Run smarter farms with clarity and control</h2>
          <ul className="auth-hero-list">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span className="auth-hero-list-icon-wrap" aria-hidden="true">
                  <Icon />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="auth-hero-pattern" aria-hidden="true" />
      </aside>

      <div className="auth-panel">
        <div className={`auth-card${wide ? " auth-card-wide" : ""}`}>
          <Link href="/" className="auth-card-logo" aria-label="AgriSaaS home">
            <BrandLogo variant="auth" priority />
          </Link>
          <header className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
          {footer ? <footer className="auth-footer">{footer}</footer> : null}
        </div>
      </div>
    </div>
  );
}
