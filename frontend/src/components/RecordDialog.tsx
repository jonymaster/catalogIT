import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useIsDesktop } from "../hooks/useIsDesktop";

interface Props {
  titleId: string;
  onDismiss: () => void;
  busy: boolean;
  className: string;
  children: ReactNode;
}

export function RecordDialog({ titleId, onDismiss, busy, className, children }: Props) {
  const desktop = useIsDesktop();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    // Software keyboards can shrink the visual viewport without changing dvh.
    const viewport = window.visualViewport;
    function resize() {
      if (!dialog || !viewport) return;
      dialog.style.top = `${viewport.offsetTop}px`;
      dialog.style.height = `${viewport.height}px`;
    }
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      dialog.close();
    };
  }, [desktop]);

  if (desktop) {
    return (
      <div className={className} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {children}
      </div>
    );
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="record-dialog fixed inset-x-0 top-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-3 text-fg backdrop:bg-black/50 open:flex"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      {children}
    </dialog>
  );
}
