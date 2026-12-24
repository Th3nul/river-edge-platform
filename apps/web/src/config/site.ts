import { propertyContent } from "./property-content";
import type { Metadata } from "next";
import { publicEnv } from "./public-env";

type SiteConfig = {
  name: string;
  navigation: readonly { label: string; href: `/${string}` }[];
  contact: { email?: string; phone?: string; address?: string };
  social: { instagram?: string; facebook?: string };
  bookingUrl?: string;
  url?: string;
  indexable: boolean;
  metadata: Metadata;
  homeMetadata: Metadata;
};

const name = "River Edge Bungalow";
const description = "Welcome to the official website of River Edge Bungalow.";
const { siteUrl: url } = publicEnv;
const indexable =
  Boolean(url) &&
  process.env.NODE_ENV === "production" &&
  process.env.SITE_ENV === "production" &&
  process.env.ALLOW_INDEXING === "true";

const navigation: SiteConfig["navigation"] = [
  { label: "Home", href: "/" },
  { label: "The bungalow", href: "/#about" },
  { label: "Rooms", href: "/#rooms" },
  ...(propertyContent.amenities.length
    ? [{ label: "Amenities", href: "/#amenities" } as const]
    : []),
  ...(propertyContent.gallery.length
    ? [{ label: "Gallery", href: "/#gallery" } as const]
    : []),
  { label: "Location", href: "/#location" },
  { label: "Plan your stay", href: "/#stay" },
];

export function telephoneTarget(value?: string) {
  const number = value?.trim().replace(/[\s()-]/g, "");
  return number && /^\+?[0-9]{7,15}$/.test(number) ? number : undefined;
}

export const site: SiteConfig = {
  name,
  navigation,
  contact: {},
  social: {},
  bookingUrl: publicEnv.bookingUrl,
  url,
  indexable,
  metadata: {
    title: { default: name, template: `%s | ${name}` },
    description,
    metadataBase: url ? new URL(url) : undefined,
    robots: indexable ? undefined : { index: false, follow: false },
  },
  homeMetadata: {
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", siteName: name, title: name, description, url },
    twitter: { card: "summary", title: name, description },
  },
};
