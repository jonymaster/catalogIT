import { useLayoutEffect, useRef, type ReactNode } from "react";

export function RecordTabs({ active, children, className }: {
  active: string;
  children: ReactNode;
  className: string;
}) {
  const nav = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const strip = nav.current;
    if (!strip) return;
    function revealTab() {
      if (!strip || strip.scrollWidth <= strip.clientWidth) return;
      const current = strip.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) return;
      const bounds = strip.getBoundingClientRect();
      const tab = current.getBoundingClientRect();
      // Only scroll the strip. Navigating between tabs should not move the page.
      if (tab.left < bounds.left) strip.scrollLeft += tab.left - bounds.left;
      if (tab.right > bounds.right) strip.scrollLeft += tab.right - bounds.right;
    }
    revealTab();
    const observer = new ResizeObserver(revealTab);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav ref={nav} aria-label="Record details" className={`record-tabs -mb-px flex ${className}`}>
      {children}
    </nav>
  );
}
