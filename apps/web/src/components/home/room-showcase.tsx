"use client";

import Image from "next/image";
import { useState } from "react";
import type { RoomCategory } from "@/config/property";

type RoomShowcaseProps = {
  rooms: readonly RoomCategory[];
  bookingUrl?: string;
};

function Arrow({ reverse = false }: { reverse?: boolean }) {
  return (
    <svg
      width="30"
      height="24"
      viewBox="0 0 30 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: reverse ? "rotate(180deg)" : undefined }}
    >
      <path d="M2 12h25M19 4l8 8-8 8" />
    </svg>
  );
}

export function RoomShowcase({
  rooms,
  bookingUrl,
}: RoomShowcaseProps) {
  const [index, setIndex] = useState(0);

  if (!rooms.length) return null;

  const currentIndex = index % rooms.length;
  const room = rooms[currentIndex];

  if (!room) return null;

  function move(direction: number) {
    setIndex((previous) =>
      (previous + direction + rooms.length) % rooms.length
    );
  }

  return (
    <section
      id="rooms"
      className="property-rooms"
      aria-labelledby="rooms-heading"
      aria-roledescription="carousel"
    >
      <div className="property-shell">
        <div className="property-rooms-header">
          <div>
            <p className="property-kicker">Accommodation</p>

            <h2 id="rooms-heading" className="property-heading">
              Our rooms
            </h2>
          </div>

          {rooms.length > 1 && (
            <div className="property-room-controls">
              <span className="property-count" aria-hidden="true">
                {String(currentIndex + 1).padStart(2, "0")}
                {" / "}
                {String(rooms.length).padStart(2, "0")}
              </span>

              <button
                type="button"
                aria-label="Previous room"
                onClick={() => move(-1)}
              >
                <Arrow reverse />
              </button>

              <button
                type="button"
                aria-label="Next room"
                onClick={() => move(1)}
              >
                <Arrow />
              </button>
            </div>
          )}
        </div>

        <div className="property-room-grid">
          {room.image && (
            <div className="property-room-photo">
              <Image
                key={room.id}
                src={room.image.src}
                alt={room.image.alt}
                fill
                sizes="(max-width: 760px) 92vw, (max-width: 1400px) 55vw, 760px"
              />
            </div>
          )}

          <div
            className="property-room-copy"
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="property-room-number">
              Room category {currentIndex + 1} of {rooms.length}
            </p>

            <h3>{room.name}</h3>

            <p className="property-room-description">
              {room.description}
            </p>

            <dl className="property-room-specs">
              <div>
                <dt>Guests</dt>
                <dd>Up to {room.capacity}</dd>
              </div>

              <div>
                <dt>Bed</dt>
                <dd>{room.bedDescription}</dd>
              </div>

              <div>
                <dt>Rooms</dt>
                <dd>{room.roomCount}</dd>
              </div>
            </dl>

            <ul className="property-room-features">
              {room.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>

            {bookingUrl && (
              <a
                className="re-booking-button"
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on Booking.com
                <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
