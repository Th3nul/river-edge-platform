import { BrandMark } from "@/components/layout/brand-mark";
import { propertyContent, usingSampleContent } from "@/config/property-content";
import { site, telephoneTarget } from "@/config/site";
import { PhotoGallery } from "./photo-gallery";
import "./stay.css";

const content = propertyContent;
const gallery = content.gallery;

function getDirections(value?: string) {
  if (!value) return undefined;

  const url = URL.parse(value);

  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password
  ) {
    return undefined;
  }

  return url.href;
}

const directions = getDirections(content.directionsUrl);
const address = content.address || site.contact.address;

const validPhone = telephoneTarget(site.contact.phone);

export function StayInformation() {
  return (
    <>
      <PhotoGallery
        photos={gallery}
        preview={usingSampleContent}
      />

      <section
        id="location"
        className="stay-location"
        aria-labelledby="location-heading"
      >
        <div className="property-shell stay-location-grid">
          <div>
            <p className="property-kicker">Location</p>

            <h2
              id="location-heading"
              className="property-heading"
            >
              Find us.
            </h2>
          </div>

          <div className="stay-location-copy">
            <p className="stay-place-name">{site.name}</p>

            <p>{address || "Sri Lanka"}</p>

            {directions && (
              <a
                className="stay-text-action"
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
              >
                Get directions
                <span aria-hidden="true">&#8599;</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      </section>

      <section
        id="stay"
        className="stay-plan"
        aria-labelledby="stay-heading"
      >
        <div className="property-shell stay-plan-inner">
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            aria-hidden="true"
            className="stay-star"
          >
            <path
              fill="currentColor"
              d="M16 0C17.4 12.2 19.8 14.6 32 16C19.8 17.4 17.4 19.8 16 32C14.6 19.8 12.2 17.4 0 16C12.2 14.6 14.6 12.2 16 0Z"
            />
          </svg>

          <p className="property-kicker">Reservations</p>

          <h2 id="stay-heading" className="property-heading">
            Plan your stay.
          </h2>

          <p className="stay-plan-description">
            Choose from seven rooms in five categories. Reserve on
            Booking.com or call us directly.
          </p>

          {(content.checkIn || content.checkOut) && (
            <dl className="stay-times">
              {content.checkIn && (
                <div>
                  <dt>Check-in</dt>
                  <dd>{content.checkIn}</dd>
                </div>
              )}

              {content.checkOut && (
                <div>
                  <dt>Check-out</dt>
                  <dd>{content.checkOut}</dd>
                </div>
              )}
            </dl>
          )}

          {usingSampleContent &&
            (content.checkIn || content.checkOut) && (
              <p className="stay-preview-note">
                Sample check-in and check-out times.
              </p>
            )}

          <div className="stay-actions">
            {site.bookingUrl && (
              <a
                href={site.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="stay-primary-action"
              >
                View on Booking.com
                <span aria-hidden="true">&#8599;</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}

            {validPhone && (
              <a
                href={`tel:${validPhone}`}
                className="stay-text-action"
              >
                Call us
              </a>
            )}

            {!site.bookingUrl && !validPhone && (
              <a href="#rooms" className="stay-primary-action">
                Explore rooms
                <span aria-hidden="true">&#8593;</span>
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function StayFooter() {
  return (
    <footer className="stay-footer">
      <div className="property-shell">
        <div className="stay-footer-main">
          <div>
            <a className="stay-footer-brand" href="#top">
              <BrandMark />
              <span>{site.name}</span>
            </a>

            <p>Sri Lanka</p>
          </div>

          <nav aria-label="Footer">
            {site.navigation.filter(({ href }) => href !== "/").map(({ href, label }) => (
              <a key={href} href={href.slice(1)}>{label}</a>
            ))}
          </nav>
        </div>

        <div className="stay-footer-bottom">
          <p>&copy; {site.name}</p>

          <a href="#top">
            Back to top
            <span aria-hidden="true">&#8593;</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
