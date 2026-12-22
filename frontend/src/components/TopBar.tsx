import { useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCommandPalette } from "../context/command-palette-context";
import client from "../api/client";
import { Bars3Icon, SunIcon, MoonIcon, BellIcon } from "./Icons";
import { CommandPalette } from "./CommandPalette";
import { CommandPaletteTrigger } from "./CommandPaletteTrigger";

export function TopBar({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { pathname } = useLocation();
  const { preferences, setPreferences } = useAuth();
  const { open, closePalette } = useCommandPalette();

  /** Dashboard has its own prominent search; hide the duplicate strip here. */
  const showToolbarSearch = pathname !== "/";

  const theme = preferences?.theme ?? "light";

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    // Optimistic local flip so the UI responds immediately.
    if (next === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    client
      .patch("/api/me/preferences", {
        locale: preferences?.locale ?? null,
        timezone: preferences?.timezone ?? null,
        theme: next,
      })
      .then((r) => setPreferences(r.data))
      .catch(() => {
        // Revert on failure.
        if (theme === "dark") document.documentElement.classList.add("dark");
        else document.documentElement.classList.remove("dark");
      });
  };

  return (
    <>
      <div
        className="sticky top-0 z-50 flex items-center gap-2.5 border-b border-border px-2 pb-1 pt-[calc(0.25rem+env(safe-area-inset-top))] md:px-5 md:py-2.5"
        style={{
          background: "color-mix(in oklab, var(--bg) 82%, transparent)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          minHeight: 52,
        }}
      >
        {onOpenMenu && (
          <button
            type="button"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            onClick={onOpenMenu}
            className="flex size-11 items-center justify-center rounded-md hover:bg-surface-2"
          >
            <Bars3Icon />
          </button>
        )}
        {showToolbarSearch && <CommandPaletteTrigger variant="toolbar" />}
        <div className="flex-1" />
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="inline-flex size-11 md:size-8 items-center justify-center rounded-md text-fg-2 hover:bg-surface-2"
        >
          {theme === "dark" ? (
            <SunIcon className="h-4 w-4" />
          ) : (
            <MoonIcon className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          title="Notifications"
          className="inline-flex size-11 md:size-8 items-center justify-center rounded-md text-fg-2 hover:bg-surface-2"
        >
          <BellIcon className="h-4 w-4" />
        </button>
      </div>
      <CommandPalette open={open} onClose={closePalette} />
    </>
  );
}
