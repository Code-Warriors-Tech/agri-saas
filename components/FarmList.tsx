import Link from "next/link";
import { Button } from "./Button";
import { DataList } from "./DataList";

type Farm = {
  id: string;
  name: string;
  region: string;
  status: string;
  crops: string[];
  area?: string;
  soilType?: string;
};

export function FarmList({ farms }: { farms: Farm[] }) {
  return (
    <DataList
      rows={farms}
      rowKey={(farm) => farm.id}
      emptyMessage="No farms yet. Add your first farm profile to begin onboarding."
      columns={[
        {
          key: "name",
          label: "Farm",
          render: (farm) => (
            <Link className="table-link" href={`/farms/${farm.id}`}>
              {farm.name}
            </Link>
          ),
        },
        { key: "region", label: "Region" },
        { key: "area", label: "Size", hideOnMobile: true },
        { key: "soilType", label: "Soil", hideOnMobile: true },
        {
          key: "crops",
          label: "Crops",
          render: (farm) => farm.crops.length,
          hideOnMobile: true,
        },
        {
          key: "status",
          label: "Status",
          render: (farm) => <span className={`status-pill ${farm.status === "Healthy" ? "healthy" : "attention"}`}>{farm.status}</span>,
        },
        {
          key: "details",
          label: "Details",
          render: (farm) => (
            <Button variant="table" href={`/farms/${farm.id}`}>
              Edit
            </Button>
          ),
        },
      ]}
    />
  );
}
