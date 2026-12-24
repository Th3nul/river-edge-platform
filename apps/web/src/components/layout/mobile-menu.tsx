"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

type MobileMenuProps = {
  links: readonly { readonly href: string; readonly label: string }[];
  name: string;
  phone?: string;
  bookingUrl?: string;
};

export function MobileMenu({ links, name, phone, bookingUrl }: MobileMenuProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function closeMenu() {
    menu.current?.close();
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 900px)");

    function handleViewportChange() {
      if (desktop.matches && menu.current?.open) {
        menu.current.close();
      }
    }

    desktop.addEventListener("change", handleViewportChange);

    return () => {
      desktop.removeEventListener("change", handleViewportChange);
    };
  }, []);

  return (
    <div className="re-mobile-navigation">
      <button
        ref={trigger}
        type="button"
        className="re-menu-trigger"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-controls="mobile-navigation"
        onClick={() => menu.current?.showModal()}
      >
        <svg
          aria-hidden="true"
          width="28"
          height="24"
          viewBox="0 0 28 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M2 5h24M2 12h24M2 19h24" />
        </svg>
      </button>

      <dialog
        ref={menu}
        id="mobile-navigation"
        className="re-mobile-dialog"
        aria-label="Navigation"
        onClose={() => {
          if (trigger.current?.getClientRects().length) {
            trigger.current.focus({ preventScroll: true });
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeMenu();
          }
        }}
      >
        <div className="re-mobile-panel">
          <div className="re-mobile-top">
            <span>{name}</span>

            <button
              type="button"
              className="re-menu-trigger"
              aria-label="Close navigation"
              onClick={closeMenu}
            >
              <svg
                aria-hidden="true"
                width="26"
                height="26"
                viewBox="0 0 26 26"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M5 5l16 16M21 5 5 21" />
              </svg>
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="re-mobile-links">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} onClick={closeMenu}>
                {label}
              </Link>
            ))}

            {bookingUrl && (
              <a href={bookingUrl} onClick={closeMenu}>
                View on Booking.com
              </a>
            )}

            {phone && (
              <a href={`tel:${phone}`} onClick={closeMenu}>
                Call us
              </a>
            )}
          </nav>

          <p className="re-mobile-country">Sri Lanka</p>
        </div>
      </dialog>
    </div>
  );
}
