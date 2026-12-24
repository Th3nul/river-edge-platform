import Image from "next/image";
import { site } from "@/config/site";

export function Hero() {
  return (
    <section className="re-hero" aria-labelledby="hero-heading">
      <div className="re-hero-media" aria-hidden="true">
        <Image
          src="/images/hero/river-dusk.png"
          alt=""
          fill
          preload
          sizes="100vw"
          className="re-hero-image"
        />
      </div>

      <div className="re-hero-shade" aria-hidden="true" />

      <div className="re-hero-content">
        <svg
          className="re-star"
          aria-hidden="true"
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="currentColor"
        >
          <path d="M18 0c1.9 14.4 3.6 16.1 18 18-14.4 1.9-16.1 3.6-18 18C16.1 21.6 14.4 19.9 0 18 14.4 16.1 16.1 14.4 18 0Z" />
        </svg>

        <p className="re-country">Sri Lanka</p>

        <h1 id="hero-heading" className="re-hero-title">
          As the river{" "}
          <span className="re-title-ending">rests</span>
        </h1>

        <div className="re-hero-actions">
          {site.bookingUrl && (
            <a
              href={site.bookingUrl}
              className="re-booking-button"
              target="_blank"
              rel="noopener noreferrer"
            >
              View on Booking.com
              <span aria-hidden="true">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}

          <a
            href="#rooms"
            className={
              site.bookingUrl ? "re-explore-link" : "re-booking-button"
            }
          >
            Explore rooms
            {!site.bookingUrl && <span aria-hidden="true">↓</span>}
          </a>
        </div>
      </div>

      <a
        className="re-scroll-indicator"
        href="#about"
        aria-label="Discover River Edge Bungalow"
      >
        <svg
          aria-hidden="true"
          width="22"
          height="32"
          viewBox="0 0 22 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 2v26M4 21l7 7 7-7" />
        </svg>
      </a>
    </section>
  );
}
