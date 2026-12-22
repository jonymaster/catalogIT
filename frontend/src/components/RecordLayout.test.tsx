import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MobileEditActions } from "./MobileEditActions";
import { RecordTabs } from "./RecordTabs";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("scrolls the tab strip only as far as needed to reveal the current tab", () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  const tabs = (active: string) => (
    <RecordTabs active={active} className="gap-1">
      {["Overview", "Attachments"].map((name) => (
        <button key={name} aria-current={active === name ? "page" : undefined}>{name}</button>
      ))}
    </RecordTabs>
  );
  const { rerender } = render(tabs("Overview"));
  const strip = screen.getByRole("navigation");
  Object.defineProperties(strip, { scrollWidth: { value: 400 }, clientWidth: { value: 280 } });
  strip.getBoundingClientRect = () => new DOMRect(16, 100, 280, 44);
  screen.getByText("Attachments").getBoundingClientRect = () => new DOMRect(246, 100, 100, 44);
  rerender(tabs("Attachments"));
  expect(strip.scrollLeft).toBe(50);
  screen.getByText("Overview").getBoundingClientRect = () => new DOMRect(-34, 100, 100, 44);
  rerender(tabs("Overview"));
  expect(strip.scrollLeft).toBe(0);
});

it("prevents repeat saves and cancellation during a pending edit", () => {
  const actions = { onSave: vi.fn(), onCancel: vi.fn() };
  const { rerender } = render(<MobileEditActions {...actions} saving={false} />);
  fireEvent.click(screen.getByText("Save changes"));
  expect(actions.onSave).toHaveBeenCalledOnce();
  rerender(<MobileEditActions {...actions} saving />);
  expect(screen.getByText("Saving…")).toBeDisabled();
  expect(screen.getByText("Cancel")).toBeDisabled();
  rerender(<MobileEditActions {...actions} saving={false} error="Required field missing" />);
  expect(screen.getByRole("alert")).toHaveTextContent("Required field missing");
  fireEvent.click(screen.getByText("Cancel"));
  expect(actions.onCancel).toHaveBeenCalledOnce();
});
