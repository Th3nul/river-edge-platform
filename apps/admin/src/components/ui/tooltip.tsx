"use client";

import { useEffect, useState, type ReactNode, type SyntheticEvent } from "react";

// Keep the trigger's accessible name independent of its visual label.
export function Tooltip({ label, children }: { label?: string; children: ReactNode }) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  function show(event: SyntheticEvent<HTMLElement>) {
    if (!label) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition({
      top: Math.max(20, Math.min(innerHeight - 20, rect.top + rect.height / 2)),
      left: rect.right,
    });
  }

  function hide() {
    setPosition(null);
  }

  useEffect(() => {
    if (!position) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") hide();
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [position]);

  return (
    <div
      onMouseEnter={show}
      onMouseLeave={(event) => {
        if (!event.currentTarget.matches(":focus-within")) hide();
      }}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {label && position && (
        <span role="tooltip" style={position} className="fixed z-50 -translate-y-1/2 pl-5">
          <span className="block whitespace-nowrap rounded-control bg-foreground px-3 py-2 text-xs text-white">
            {label}
          </span>
        </span>
      )}
    </div>
  );
}
