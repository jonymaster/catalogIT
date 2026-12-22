import { useEffect, useRef } from "react";
import { useIsDesktop } from "../hooks/useIsDesktop";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { CommandPaletteProvider } from "../context/CommandPaletteContext";
import { SidebarProvider } from "../context/SidebarContext";
import { useSidebar } from "../context/sidebar-context";
import { useCommandPalette } from "../context/command-palette-context";

function ShellInner() {
  const { collapsed } = useSidebar();
  const isDesktop = useIsDesktop();
  const drawer = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  const { open: paletteOpen } = useCommandPalette();

  useEffect(() => {
    drawer.current?.close();
  }, [location, paletteOpen]);

  return (
    <div className="min-h-dvh md:min-h-screen bg-bg text-fg">
      {isDesktop ? (
        <Sidebar />
      ) : (
        <dialog
          ref={drawer}
          aria-label="Navigation"
          className="mobile-navigation fixed inset-0 m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none bg-surface p-0 text-fg backdrop:bg-black/40"
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
        >
          <Sidebar onDismiss={() => drawer.current?.close()} />
        </dialog>
      )}
      <div
        className="min-h-dvh md:min-h-screen flex flex-col"
        style={isDesktop ? {
          marginLeft: collapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-expanded)",
          transition: "margin-left 220ms cubic-bezier(.2,.8,.2,1)",
        } : undefined}
      >
        <TopBar onOpenMenu={isDesktop ? undefined : () => drawer.current?.showModal()} />
        <main className="flex-1 overflow-auto px-4 pt-6 pb-[calc(3rem+env(safe-area-inset-bottom))] md:px-7 md:pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function Shell() {
  return (
    <SidebarProvider>
      <CommandPaletteProvider>
        <ShellInner />
      </CommandPaletteProvider>
    </SidebarProvider>
  );
}
