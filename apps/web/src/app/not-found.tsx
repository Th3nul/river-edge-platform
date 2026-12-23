import type { Metadata } from "next";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex-1">
      <Section aria-labelledby="missing-page">
        <p className="mb-4 font-semibold text-secondary">{site.name}</p>
        <SectionHeading as="h1" id="missing-page">
          Page not found
        </SectionHeading>
        <p className="mt-6">The page you requested could not be found.</p>
        <TextLink href="/" className="mt-4 inline-flex min-h-target items-center">
          Return home
        </TextLink>
      </Section>
    </main>
  );
}
