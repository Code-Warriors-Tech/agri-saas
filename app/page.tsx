"use client";

import Link from "next/link";
import {
  FiArrowRight,
  FiBox,
  FiCheck,
  FiClipboard,
  FiDroplet,
  FiFeather,
  FiMapPin,
  FiPackage,
  FiShoppingBag,
  FiTag,
  FiTrendingUp,
  FiTruck,
} from "react-icons/fi";
import { BrandLogo } from "../components/BrandLogo";
import { useLanguage } from "../components/LanguageSelector";
import { SUBSCRIPTION_PLANS } from "../lib/subscription-plans";

const FEATURES = [
  { icon: FiMapPin, titleKey: "landing.features.farms.title", descKey: "landing.features.farms.desc" },
  { icon: FiDroplet, titleKey: "landing.features.crops.title", descKey: "landing.features.crops.desc" },
  { icon: FiFeather, titleKey: "landing.features.livestock.title", descKey: "landing.features.livestock.desc" },
  { icon: FiClipboard, titleKey: "landing.features.tasks.title", descKey: "landing.features.tasks.desc" },
  { icon: FiBox, titleKey: "landing.features.inventory.title", descKey: "landing.features.inventory.desc" },
  {
    icon: FiTrendingUp,
    titleKey: "landing.features.analytics.title",
    descKey: "landing.features.analytics.desc",
  },
] as const;

const STEPS = [
  { titleKey: "landing.how.step1.title", descKey: "landing.how.step1.desc" },
  { titleKey: "landing.how.step2.title", descKey: "landing.how.step2.desc" },
  { titleKey: "landing.how.step3.title", descKey: "landing.how.step3.desc" },
] as const;

const LISTINGS = [
  { icon: FiShoppingBag, name: "Fresh tomatoes", price: 4500, unit: "/ basket", location: "Kaduna" },
  { icon: FiPackage, name: "White maize", price: 320, unit: "/ kg", location: "Ilorin" },
  { icon: FiTag, name: "NPK fertilizer", price: 28000, unit: "/ bag", location: "Ibadan" },
  { icon: FiTruck, name: "Irrigation pump", price: 95000, unit: "/ unit", location: "Jos" },
] as const;

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export default function LandingPage() {
  const { t } = useLanguage();
  const plans = [SUBSCRIPTION_PLANS.free, SUBSCRIPTION_PLANS.pro, SUBSCRIPTION_PLANS.enterprise];

  return (
    <div className="landing">
      <nav className="landing-nav">
        <Link href="/" className="landing-brand" aria-label="AgriSaaS home">
          <BrandLogo className="landing-brand-logo" priority />
        </Link>
        <div className="landing-nav-links">
          <a href="#features">{t("landing.nav.features")}</a>
          <a href="#how">{t("landing.nav.how")}</a>
          <a href="#marketplace">{t("landing.nav.marketplace")}</a>
          <a href="#pricing">{t("landing.nav.pricing")}</a>
        </div>
        <div className="landing-nav-actions">
          <Link href="/login" className="landing-btn landing-btn-ghost">
            {t("landing.hero.ctaSecondary")}
          </Link>
          <Link href="/signup" className="landing-btn landing-btn-primary">
            {t("landing.nav.cta")}
          </Link>
        </div>
      </nav>

      <header className="landing-hero">
        <span className="landing-hero-badge">{t("landing.hero.badge")}</span>
        <h1>{t("landing.hero.title")}</h1>
        <p>{t("landing.hero.subtitle")}</p>
        <div className="landing-hero-actions">
          <Link href="/signup" className="landing-btn landing-btn-hero">
            {t("landing.hero.cta")}
            <FiArrowRight aria-hidden="true" />
          </Link>
          <Link href="/login" className="landing-btn landing-btn-hero-ghost">
            {t("landing.hero.ctaSecondary")}
          </Link>
        </div>
        <span className="landing-hero-trust">{t("landing.hero.trust")}</span>
      </header>

      <main>
        <section className="landing-section" id="features">
          <h2>{t("landing.features.title")}</h2>
          <p className="landing-section-subtitle">{t("landing.features.subtitle")}</p>
          <div className="landing-features-grid">
            {FEATURES.map(({ icon: Icon, titleKey, descKey }) => (
              <article key={titleKey} className="landing-feature-card">
                <span className="landing-feature-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3>{t(titleKey)}</h3>
                <p>{t(descKey)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section landing-section-alt" id="how">
          <h2>{t("landing.how.title")}</h2>
          <div className="landing-steps">
            {STEPS.map((step, index) => (
              <article key={step.titleKey} className="landing-step">
                <span className="landing-step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{t(step.titleKey)}</h3>
                <p>{t(step.descKey)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section" id="marketplace">
          <h2>{t("landing.marketplace.title")}</h2>
          <p className="landing-section-subtitle">{t("landing.marketplace.subtitle")}</p>
          <div className="landing-marketplace-grid">
            {LISTINGS.map(({ icon: Icon, name, price, unit, location }) => (
              <article key={name} className="landing-listing-card">
                <span className="landing-listing-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3>{name}</h3>
                <p className="landing-listing-price">
                  {naira.format(price)}
                  <span className="landing-listing-unit">{unit}</span>
                </p>
                <p className="landing-listing-location">
                  <FiMapPin aria-hidden="true" />
                  {location}
                </p>
              </article>
            ))}
          </div>
          <div className="landing-marketplace-cta">
            <Link href="/marketplace" className="landing-btn landing-btn-primary">
              {t("landing.marketplace.cta")}
              <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="landing-section" id="pricing">
          <h2>{t("landing.pricing.title")}</h2>
          <p className="landing-section-subtitle">{t("landing.pricing.subtitle")}</p>
          <div className="landing-pricing-grid">
            {plans.map((plan) => {
              const featured = plan.id === "pro";
              const billingCycle = plan.billingCycleDays === 180 ? "bi-annual" : "monthly";
              const billingLabel = billingCycle === "bi-annual"
                ? `${t("landing.pricing.perCycle")} (${plan.billingCycleDays / 30}${t("landing.pricing.months")})`
                : `${t("landing.pricing.perMonth")}`;
              const trialInfo = plan.trialPeriodDays > 0
                ? <p>{t("landing.pricing.trial", { days: plan.trialPeriodDays })}</p>
                : null;
              return (
                <article
                  key={plan.id}
                  className={`landing-price-card${featured ? " landing-price-card-featured" : ""}`}
                >
                  {featured && <span className="landing-price-flag">{t("landing.pricing.popular")}</span>}
                  <h3 className="landing-price-name">{plan.id}</h3>
                  <p className="landing-price-amount">
                    {plan.amount === null
                      ? t("landing.pricing.custom")
                      : naira.format(plan.amount)}
                    {plan.amount !== null && plan.amount > 0 && (
                      <span className="landing-price-cycle">{billingLabel}</span>
                    )}
                  </p>
                  {trialInfo}
                  <ul className="landing-price-list">
                    <li>
                      <FiCheck aria-hidden="true" />
                      {t("landing.pricing.farms", { count: plan.maxFarms })}
                    </li>
                    <li>
                      <FiCheck aria-hidden="true" />
                      {t("landing.pricing.users", { count: plan.maxUsers })}
                    </li>
                  </ul>
                  <Link href="/signup" className="landing-btn landing-btn-primary landing-btn-block">
                    {t("landing.pricing.cta")}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div>
            <Link href="/" className="landing-brand landing-brand-light">
              <span className="landing-brand-chip">
                <BrandLogo className="landing-brand-logo" />
              </span>
            </Link>
            <p>{t("landing.footer.tagline")}</p>
          </div>
          <p className="landing-footer-rights">
            {t("landing.footer.rights", { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>
    </div>
  );
}
