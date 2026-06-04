"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "../../components/PageHeader";
import { DataList } from "../../components/DataList";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";

type InventoryRow = {
  name: string;
  type: string;
  quantity: string;
  reorder: string;
  location: string;
  alert: string;
};

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/inventory")
      .then((res) => res.json())
      .then((data: { inventory?: InventoryRow[] }) => setInventory(data.inventory ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="Inventory & resources"
        description="Track fertilizer, seed, agrochemical, and fuel stock with reorder alerts."
      />

      <ReadOnlyBanner />

      <section className="section">
        {loading ? (
          <p className="form-hint">Loading inventory…</p>
        ) : (
          <DataList
            rows={inventory}
            rowKey={(item) => item.name}
            emptyMessage="No inventory items yet. Add stock records from your farm operations."
            columns={[
              { key: "name", label: "Item" },
              { key: "type", label: "Type", hideOnMobile: true },
              { key: "quantity", label: "On hand" },
              { key: "reorder", label: "Reorder at", hideOnMobile: true },
              { key: "location", label: "Location", hideOnMobile: true },
              {
                key: "alert",
                label: "Alert",
                render: (item) => (
                  <span className={`status-pill ${item.alert === "OK" ? "healthy" : "attention"}`}>{item.alert}</span>
                ),
              },
            ]}
          />
        )}
      </section>
    </div>
  );
}
