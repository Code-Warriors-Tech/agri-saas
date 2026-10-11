import { OperationsWorkspace } from "../../components/OperationsWorkspace";

export default function OperationsPage({ searchParams }: { searchParams?: { farmId?: string } }) {
  return <OperationsWorkspace initialFarmId={searchParams?.farmId ?? ""} />;
}
