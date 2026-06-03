"use client";

import { PageHeader } from "../../components/PageHeader";
import { DataList } from "../../components/DataList";
import { ReadOnlyBanner } from "../../components/ReadOnlyBanner";

const inventory = [
  { name: "NPK 15-15-15 Fertilizer", type: "Fertilizer", quantity: "5,000 kg", reorder: "1,000 kg", location: "Kaduna Warehouse", alert: "Low stock" },
  { name: "Maize Seeds (SAMMAZ 52)", type: "Seed", quantity: "200 kg", reorder: "50 kg", location: "Cold Storage", alert: "OK" },
  { name: "Paraquat Herbicide", type: "Herbicide", quantity: "25 liters", reorder: "10 liters", location: "Agrochemical Store", alert: "Expires Jun 2026" },
  { name: "Diesel (AGO)", type: "Fuel", quantity: "2,000 liters", reorder: "500 liters", location: "Farm Tank", alert: "OK" },
];

export default function InventoryPage() {
  return (
    <div className="page">
      <PageHeader
        title="Inventory & resources"
        description="Track fertilizer, seed, agrochemical, and fuel stock across Nigerian farm sites with reorder alerts."
      />

      <ReadOnlyBanner />

      <section className="section">
        <DataList
          rows={inventory}
          rowKey={(item) => item.name}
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
      </section>
    </div>
  );
}
