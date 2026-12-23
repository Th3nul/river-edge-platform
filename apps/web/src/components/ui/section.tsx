import type { ComponentPropsWithoutRef } from "react";
import { Container } from "./container";

type SectionProps = ComponentPropsWithoutRef<"section">;

export function Section({ className = "", children, ...props }: SectionProps) {
  return (
    <section className={`py-section ${className}`} {...props}>
      <Container>{children}</Container>
    </section>
  );
}
