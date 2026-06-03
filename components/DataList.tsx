import type { ReactNode } from "react";

export type DataListColumn<T> = {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
  hideOnMobile?: boolean;
};

type DataListProps<T extends Record<string, unknown>> = {
  columns: DataListColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
};

function getCellValue<T extends Record<string, unknown>>(row: T, column: DataListColumn<T>) {
  if (column.render) {
    return column.render(row);
  }
  return String(row[column.key as keyof T] ?? "");
}

export function DataList<T extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  emptyMessage = "No records yet.",
}: DataListProps<T>) {
  if (rows.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={String(column.key)} className={column.hideOnMobile ? "hide-mobile" : undefined}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={String(column.key)} className={column.hideOnMobile ? "hide-mobile" : undefined}>
                    {getCellValue(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="data-card-list" aria-hidden="false">
        {rows.map((row) => (
          <article className="data-card" key={rowKey(row)}>
            {columns.map((column) => (
              <div className="data-card-row" key={String(column.key)}>
                <span className="data-card-label">{column.label}</span>
                <span className="data-card-value">{getCellValue(row, column)}</span>
              </div>
            ))}
          </article>
        ))}
      </div>
    </>
  );
}
