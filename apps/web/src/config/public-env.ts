type PublicEnv = {
  readonly siteUrl?: string;
  readonly bookingUrl?: string;
};

function publicUrl(key: string, value: string | undefined) {
  const input = value?.trim();
  if (!input) return undefined;

  const url = URL.parse(input);
  if (!url || url.protocol !== "https:" || url.username || url.password ||
      (key === "NEXT_PUBLIC_SITE_URL" && !/^https:\/\/[^\s\\/@?#]+\/?$/i.test(input))) {
    throw new Error(`${key} must be an HTTPS URL without credentials`);
  }
  return url.href;
}

const siteUrl = publicUrl("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL);
if (siteUrl) {
  const { origin, hostname } = new URL(siteUrl);
  const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  if (
    siteUrl !== origin + "/" ||
    !domain.test(hostname) ||
    /\.(localhost|local|internal|invalid|test|example)$/.test(hostname)
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be a public HTTPS origin");
  }
}

const bookingUrl = publicUrl("NEXT_PUBLIC_BOOKING_URL", process.env.NEXT_PUBLIC_BOOKING_URL);
if (bookingUrl) {
  const { hostname } = new URL(bookingUrl);
  if (hostname !== "booking.com" && !hostname.endsWith(".booking.com")) {
    throw new Error("NEXT_PUBLIC_BOOKING_URL must point to Booking.com");
  }
}

export const publicEnv: PublicEnv = {
  siteUrl,
  bookingUrl,
};
