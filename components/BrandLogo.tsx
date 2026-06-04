import Image from "next/image";

const LOGO_SRC = "/agrisaas-logo.png";

type BrandLogoProps = {
  variant?: "auth" | "sidebar" | "sidebarCollapsed";
  className?: string;
  priority?: boolean;
};

export function BrandLogo({
  variant = "auth",
  className = "",
  priority = false,
}: BrandLogoProps) {
  const variantClass =
    variant === "auth"
      ? "brand-logo brand-logo--auth"
      : variant === "sidebarCollapsed"
        ? "brand-logo brand-logo--sidebar-collapsed"
        : "brand-logo brand-logo--sidebar";

  return (
    <Image
      src={LOGO_SRC}
      alt="AgriSaaS — Farm Operations Platform"
      width={640}
      height={320}
      className={`${variantClass} ${className}`.trim()}
      priority={priority}
    />
  );
}
