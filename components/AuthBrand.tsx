import { BrandLogo } from "./BrandLogo";

export function AuthBrand() {
  return (
    <div className="auth-brand">
      <BrandLogo variant="auth" priority />
      <p className="auth-brand-tagline">Farm operations platform for teams of every size</p>
    </div>
  );
}
