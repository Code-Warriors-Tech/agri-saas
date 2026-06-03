/** Nigeria-focused demo / case study defaults for Rampart Power */

export const CASE_STUDY = {
  country: "Nigeria",
  currency: "NGN",
  currencySymbol: "₦",
  locale: "en-NG",
  primaryState: "Kaduna State",
  weatherLocation: "Kaduna, Nigeria",
} as const;

export function formatNaira(amount: number) {
  return `${CASE_STUDY.currencySymbol}${amount.toLocaleString(CASE_STUDY.locale)}`;
}
