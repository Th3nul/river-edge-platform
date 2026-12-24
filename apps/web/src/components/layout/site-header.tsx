import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { site, telephoneTarget } from "@/config/site";

export function SiteHeader() {
  const phone = telephoneTarget(site.contact.phone);
  const primary = site.navigation.filter(
    ({ href }) => href !== "/" && href !== "/#amenities" && href !== "/#stay",
  );

  return (
    <header className="re-header">
      <div className="re-header-inner">
        <Link href="/" className="re-brand" aria-label={`${site.name} home`}>
          <BrandMark />
          <span>{site.name}</span>
        </Link>

        <nav className="re-desktop-navigation" aria-label="Main">
          {primary.map(({ href, label }) => (
            <Link key={href} href={href}>{label}</Link>
          ))}

          {phone && (
            <a className="re-call-link" href={`tel:${phone}`}>
              Call us
            </a>
          )}
        </nav>

        <MobileMenu
          links={site.navigation}
          name={site.name}
          {...(phone ? { phone } : {})}
          {...(site.bookingUrl ? { bookingUrl: site.bookingUrl } : {})}
        />
      </div>
    </header>
  );
}
