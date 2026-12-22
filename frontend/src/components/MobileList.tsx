import { useState, type ReactNode } from "react";
import { SegmentedControl } from "./ui/SegmentedControl";

type Filters = Record<string, string | string[]>;
type Sort = { key: string | null; direction: "asc" | "desc" | null };

interface Field<T> {
  key: string;
  label: string;
  filterType: "text" | "select";
  getFilterOptions?: (rows: T[]) => string[];
}

interface Props<T> {
  fields: Field<T>[];
  rows: T[];
  filters: Filters;
  setFilters: (filters: Filters) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  table: boolean;
  setTable: (value: boolean) => void;
}

const input = "min-h-11 w-full rounded-md border border-border bg-surface px-2 text-base text-fg";

export function MobileListControls<T>({
  fields, rows, filters, setFilters, sort, setSort, table, setTable,
}: Props<T>) {
  const [filterKey, setFilterKey] = useState("");
  const field = fields.find((f) => f.key === filterKey);
  const active = fields.filter(({ key }) => {
    const value = filters[key];
    return typeof value === "string" ? value.trim() : value?.length;
  });
  const value = field && filters[field.key];
  const selected = Array.isArray(value) ? value : [];

  return (
    <div className="w-full text-sm">
      <div className="relative [&_button]:min-h-10">
        <details className="group">
          <summary className="flex w-fit min-h-11 cursor-pointer items-center gap-1 font-medium text-accent">
            Filters &amp; sort{active.length > 0 && ` (${active.length})`}
            <span aria-hidden className="group-open:rotate-180">⌄</span>
          </summary>
          <div className="mt-2 space-y-3 rounded-lg border border-border bg-surface p-3">
            <label className="block">Sort by
              <select className={input} value={sort.key ?? ""} onChange={(event) => {
                const key = event.target.value;
                setSort({ key: key || null, direction: key ? "asc" : null });
              }}>
                <option value="">Default order</option>
                {fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
            </label>
            {sort.key && (
              <button type="button" className="text-accent" onClick={() =>
                setSort({ ...sort, direction: sort.direction === "asc" ? "desc" : "asc" })
              }>
                {sort.direction === "asc" ? "↑ Ascending" : "↓ Descending"}
              </button>
            )}
            <select aria-label="Filter by" className={input} value={field?.key ?? ""}
              onChange={(event) => setFilterKey(event.target.value)}>
              <option value="">Filter by…</option>
              {fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
            {field && (field.filterType === "text" ? (
              <input className={input} aria-label={field.label} placeholder={field.label}
                value={typeof value === "string" ? value : ""}
                onChange={(event) => setFilters({ ...filters, [field.key]: event.target.value })} />
            ) : (
              <div className="max-h-52 overflow-auto">
                {field.getFilterOptions?.(rows).map((option) => (
                  <label key={option} className="flex min-h-11 items-center gap-2 [overflow-wrap:anywhere]">
                    <input type="checkbox" className="size-5 shrink-0" checked={selected.includes(option)}
                      onChange={(event) => setFilters({ ...filters, [field.key]: event.target.checked
                        ? [...selected, option] : selected.filter((item) => item !== option) })} />
                    {option}
                  </label>
                ))}
              </div>
            ))}
            {active.map((f) => (
              <button type="button" key={f.key} className="block text-left text-accent [overflow-wrap:anywhere]"
                onClick={() => setFilters({ ...filters, [f.key]: f.filterType === "text" ? "" : [] })}>
                × {f.label} · {[filters[f.key]].flat().join(", ")}
              </button>
            ))}
          </div>
        </details>
        <div className="absolute right-0 top-0">
          <SegmentedControl value={table ? "table" : "cards"}
          options={[{ value: "cards", label: "Cards" }, { value: "table", label: "Table" }]}
          onChange={(mode) => setTable(mode === "table")} />
        </div>
      </div>
    </div>
  );
}

export function MobileCards<T extends { id: string }>({
  rows, render,
}: { rows: T[]; render: (row: T) => ReactNode }) {
  if (!rows.length) return <p className="py-10 text-center text-sm text-fg-3">No records found</p>;
  return (
    <ul className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <li key={row.id} className="min-w-0 [overflow-wrap:anywhere]">{render(row)}</li>
      ))}
    </ul>
  );
}
