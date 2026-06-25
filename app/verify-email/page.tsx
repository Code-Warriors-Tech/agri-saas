"use client";

import { Suspense } from "react";
import VerifyEmailClient from "./VerifyEmailClient";
import { useLanguage } from "../../components/LanguageSelector";

function VerifyEmailPageContent() {
  const { t } = useLanguage();

  return (
    <Suspense
      fallback={
        <p className="form-hint" role="status">
          {t("common.loading")}
        </p>
      }
    >
      <VerifyEmailClient />
    </Suspense>
  );
}

export default function VerifyEmailPage() {
  return <VerifyEmailPageContent />;
}
