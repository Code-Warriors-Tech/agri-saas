import { BrandLogo } from "./BrandLogo";

export function AuthBrand() {
  return (
    <div className="auth-brand">
      <BrandLogo variant="auth" priority />
      <p className="auth-brand-tagline">Nigeria farm operations case study</p>
    </div>
  );
}
