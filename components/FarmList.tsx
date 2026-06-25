"use client";

import Link from "next/link";
import { Button } from "./Button";
import { DataList } from "./DataList";
import { useLanguage } from "./LanguageSelector";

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
  const { t } = useLanguage();

  return (
    <DataList
      rows={farms}
      rowKey={(farm) => farm.id}
      emptyMessage={t("farms.empty")}
      columns={[
        {
          key: "name",
          label: t("farms.table.farm"),
          render: (farm) => (
            <Link className="table-link" href={`/farms/${farm.id}`}>
              {farm.name}
            </Link>
          ),
        },
        { key: "region", label: t("farms.table.region") },
        { key: "area", label: t("farms.table.size"), hideOnMobile: true },
        { key: "soilType", label: t("farms.table.soil"), hideOnMobile: true },
        {
          key: "crops",
          label: t("farms.table.crops"),
          render: (farm) => farm.crops.length,
          hideOnMobile: true,
        },
        {
          key: "status",
          label: t("farms.table.status"),
          render: (farm) => (
            <span className={`status-pill ${farm.status === "Healthy" ? "healthy" : "attention"}`}>{farm.status}</span>
          ),
        },
        {
          key: "details",
          label: t("farms.table.details"),
          render: (farm) => (
            <Button variant="table" href={`/farms/${farm.id}`}>
              {t("common.edit")}
            </Button>
          ),
        },
      ]}
    />
  );
}
