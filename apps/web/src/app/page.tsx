import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { site } from "@/config/site";

export const metadata = site.homeMetadata;

export default function Home() {
  return (
    <main className="flex-1">
      <Section aria-labelledby="brand">
        <SectionHeading as="h1" id="brand">
          {site.name}
        </SectionHeading>
      </Section>
    </main>
  );
}
