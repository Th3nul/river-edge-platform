"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { WorkspaceHeader } from "./workspace-header";

const key = "river-edge.admin.sidebar";
const desktop = "(min-width: 64rem)";

function subscribe(update: () => void) {
  const media = matchMedia(desktop);
  media.addEventListener("change", update);
  window.addEventListener(key, update);
  window.addEventListener("storage", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener(key, update);
    window.removeEventListener("storage", update);
  };
}

function preference() {
  if (!matchMedia(desktop).matches) return "tablet";
  try {
    return localStorage.getItem(key) === "compact" ? "compact" : "expanded";
  } catch {
    return "expanded";
  }
}

function keepDrawerFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, a[href]");
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (event.target === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, preference, () => "expanded");
  const [tabletCompact, setTabletCompact] = useState(true);
  const [fallback, setFallback] = useState<boolean>();
  const compact = mode === "tablet" ? tabletCompact : fallback ?? mode === "compact";
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const wide = matchMedia("(min-width: 48rem)");
    const resize = () => {
      if (drawer.current?.open && wide.matches) drawer.current.close();
    };
    // Rapid viewport changes can coalesce the media query events.
    wide.addEventListener("change", resize);
    window.addEventListener("resize", resize);
    return () => {
      wide.removeEventListener("change", resize);
      window.removeEventListener("resize", resize);
    };
  }, []);

  function setCompact(value: boolean) {
    if (mode === "tablet") {
      setTabletCompact(value);
      return;
    }
    try {
      localStorage.setItem(key, value ? "compact" : "expanded");
      // Storage events normally reach only other tabs.
      window.dispatchEvent(new Event(key));
      setFallback(undefined);
    } catch {
      setFallback(value);
    }
  }

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:not-sr-only focus:bg-surface focus:p-3">
        Skip to content
      </a>
      <aside
        id="sidebar"
        className={`sticky top-0 hidden h-dvh shrink-0 transition-[width] duration-panel ease-panel md:block ${compact ? "w-rail" : "w-panel"}`}
      >
        <Sidebar compact={compact} expand={() => setCompact(false)} />
      </aside>
      <dialog
        id="navigation"
        aria-label="Workspace navigation"
        className="drawer"
        ref={drawer}
        onKeyDown={keepDrawerFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <Sidebar close={() => drawer.current?.close()} />
      </dialog>
      <div className="min-w-0 flex-1">
        <WorkspaceHeader
          compact={compact}
          toggle={() => setCompact(!compact)}
          showDrawer={() => drawer.current?.showModal()}
        />
        <main id="main" tabIndex={-1} className="frame py-7 outline-none sm:py-10">{children}</main>
      </div>
    </div>
  );
}
