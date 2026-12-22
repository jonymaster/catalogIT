import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BarChart } from "./BarChart";
import { StackedBar } from "./StackedBar";

it("keeps zero spend years selectable from their mobile labels", () => {
  const select = vi.fn();
  render(<BarChart data={[{ label: "2026", value: 0 }]} onBarClick={select} />);
  fireEvent.click(screen.getByRole("button", { name: "2026 $0" }));
  expect(select).toHaveBeenCalledWith(0);
});

it("drills into a small category independently of selecting its fiscal year", () => {
  const year = vi.fn();
  const category = vi.fn();
  render(
    <StackedBar
      yearData={[{
        year: 2026,
        cats: [
          { id: "a", name: "Software", value: 9999, color: "blue" },
          { id: "b", name: "Hardware", value: 1, color: "red" },
        ],
      }]}
      onYearClick={year}
      onCategoryClick={category}
      selectedYear={2026}
      selectedCategoryId="b"
    />,
  );
  fireEvent.click(screen.getByText("Categories · 2026"));
  const item = screen.getByRole("button", { name: "Hardware $1" });
  expect(item).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(item);
  expect(category).toHaveBeenCalledWith(2026, "b");
  expect(year).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "2026 $10,000" }));
  expect(year).toHaveBeenCalledWith(2026);
});
