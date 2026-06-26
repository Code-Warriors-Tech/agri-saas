"use client";

import Link from "next/link";
import { useMemo } from "react";
import { usePermissions } from "../hooks/usePermissions";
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
  const { isReadOnly } = usePermissions();
  const actionLabel = isReadOnly ? t("common.view") : t("common.edit");

  const columns = useMemo(
    () => [
      {
        key: "name",
        label: t("farms.table.farm"),
        render: (farm: Farm) => (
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
        render: (farm: Farm) => farm.crops.length,
        hideOnMobile: true,
      },
      {
        key: "status",
        label: t("farms.table.status"),
        render: (farm: Farm) => (
          <span className={`status-pill ${farm.status === "Healthy" ? "healthy" : "attention"}`}>{farm.status}</span>
        ),
      },
      {
        key: "details",
        label: t("farms.table.details"),
        render: (farm: Farm) => (
          <Button variant="table" href={`/farms/${farm.id}`}>
            {actionLabel}
          </Button>
        ),
      },
    ],
    [actionLabel, t],
  );

  return (
    <DataList
      rows={farms}
      rowKey={(farm) => farm.id}
      emptyMessage={t("farms.empty")}
      columns={columns}
    />
  );
}
