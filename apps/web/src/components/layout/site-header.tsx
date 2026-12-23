import { Container } from "@/components/ui/container";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="border-b border-border py-3">
      <Container>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-4">
            {site.navigation.map(({ href, label }) => (
              <li key={href}>
                <TextLink href={href} className="inline-flex min-h-target items-center">
                  {label}
                </TextLink>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </header>
  );
}
