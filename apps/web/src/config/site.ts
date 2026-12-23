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

export const site: SiteConfig = {
  name,
  navigation: [{ label: "Home", href: "/" }],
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
