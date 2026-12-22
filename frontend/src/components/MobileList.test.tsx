import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MobileCards, MobileListControls } from "./MobileList";

function ListFixture() {
  const [table, setTable] = useState(false);
  const [filters, setFilters] = useState<Record<string, string | string[]>>({});
  const [sort, setSort] = useState<{ key: string | null; direction: "asc" | "desc" | null }>({
    key: null, direction: null,
  });
  return (
    <MobileListControls
      fields={[
        { key: "name", label: "Name", filterType: "text" },
        { key: "type", label: "Type", filterType: "select", getFilterOptions: () => ["Laptop", "Phone"] },
      ]}
      rows={[]}
      table={table}
      setTable={setTable}
      filters={filters}
      setFilters={setFilters}
      sort={sort}
      setSort={setSort}
    />
  );
}

describe("Mobile lists", () => {
  it("keeps multiple filter values and sort direction when switching to the table", () => {
    render(<ListFixture />);
    fireEvent.click(screen.getByText(/Filters & sort/));
    const field = screen.getByLabelText("Filter by");
    fireEvent.change(field, { target: { value: "name" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Team" } });
    fireEvent.change(field, { target: { value: "type" } });
    fireEvent.click(screen.getByLabelText("Laptop"));
    fireEvent.click(screen.getByLabelText("Phone"));
    fireEvent.change(screen.getByLabelText("Sort by"), { target: { value: "type" } });
    fireEvent.click(screen.getByText(/Ascending/));
    fireEvent.click(screen.getByRole("tab", { name: "Table" }));
    expect(screen.getByRole("tab", { name: "Table" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Descending/)).toBeInTheDocument();
    expect(screen.getByText(/Filters & sort \(2\)/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Laptop, Phone/));
    expect(screen.getByLabelText("Laptop")).not.toBeChecked();
    expect(screen.getByText(/Name · Team/)).toBeInTheDocument();
  });

  it("shows an empty state when no cards match", () => {
    render(<MobileCards rows={[]} render={() => null} />);
    expect(screen.getByText("No records found")).toBeInTheDocument();
  });
});
