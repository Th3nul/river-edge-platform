import Image from "next/image";
import { site } from "@/config/site";
import { propertyContent, usingSampleContent } from "@/config/property-content";
import { Amenities } from "./amenities";
import { RoomShowcase } from "./room-showcase";
import "./property.css";

export function RoomIntroduction() {
  const image = usingSampleContent
    ? {
        src: "/images/preview/bungalow.jpg",
        alt: "Illustrative tropical veranda overlooking a garden",
      }
    : propertyContent.introductionImage;

  const rooms = propertyContent.rooms.map((room) =>
    usingSampleContent
      ? {
          ...room,
          image: {
            src: `/images/preview/${room.id}.jpg`,
            alt: `Illustrative interior of the ${room.name}`,
          },
        }
      : room
  );

  return (
    <>
      <section
        id="about"
        className="property-about"
        aria-labelledby="about-heading"
      >
        <div
          className={
            image
              ? "property-shell property-about-grid"
              : "property-shell property-about-single"
          }
        >
          {image && (
            <div className="property-about-photo">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(max-width: 760px) 92vw, (max-width: 1400px) 50vw, 670px"
              />
            </div>
          )}

          <div className="property-about-copy">
            <p className="property-kicker">The bungalow</p>

            <h2 id="about-heading" className="property-heading">
              {propertyContent.introduction}
            </h2>

            <p className="property-description">
              {propertyContent.description}
            </p>

            <a href="#rooms" className="re-inline-link">
              Explore rooms <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </section>

      {rooms.length > 0 ? (
        <RoomShowcase
          rooms={rooms}
          {...(site.bookingUrl ? { bookingUrl: site.bookingUrl } : {})}
        />
      ) : (
        <section
          id="rooms"
          className="property-rooms"
          aria-labelledby="rooms-heading"
        >
          <div className="property-shell">
            <p className="property-kicker">Accommodation</p>

            <h2 id="rooms-heading" className="property-heading">
              Seven rooms, five categories
            </h2>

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
          </div>
        </section>
      )}

      <Amenities amenities={propertyContent.amenities} />
    </>
  );
}
