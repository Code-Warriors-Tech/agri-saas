import { FarmManager } from "../../components/FarmManager";
import { PageHeader } from "../../components/PageHeader";

export default function FarmsPage() {
  return (
    <div className="page">
      <PageHeader
        title="Farm management"
        description="Create farm profiles, manage plots and fields, assign crops, and track soil and irrigation data."
      />

      <section className="section">
        <FarmManager />
      </section>
    </div>
  );
}
