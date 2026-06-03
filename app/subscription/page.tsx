import { PageHeader } from "../../components/PageHeader";
import { SubscriptionManager } from "../../components/SubscriptionManager";

export default function SubscriptionPage() {
  return (
    <div className="page">
      <PageHeader
        title="Subscription plans"
        description="Choose Free, Pro, or Enterprise plans aligned with your farm operation scale."
        showRole={false}
      />

      <section className="section">
        <SubscriptionManager />
      </section>
    </div>
  );
}
