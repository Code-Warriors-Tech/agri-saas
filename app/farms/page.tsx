import { FarmManager } from "../../components/FarmManager";
import { PageHeader } from "../../components/PageHeader";
import { getSampleFarms } from "../../lib/demo-data";

export default function FarmsPage() {
  const farms = getSampleFarms();

  return (
    <div className="page">
      <PageHeader
        title="Farm management"
        description="Create farm profiles across Nigerian states, manage plots and fields, assign crops, and track soil and irrigation data."
      />

      <section className="section">
        <FarmManager initialFarms={farms} />
      </section>
    </div>
  );
}
