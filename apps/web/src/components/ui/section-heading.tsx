import type { ComponentPropsWithoutRef } from "react";

interface SectionHeadingProps extends ComponentPropsWithoutRef<"h2"> {
  as?: "h1" | "h2" | "h3";
}

export function SectionHeading({
  as: Heading = "h2",
  className = "",
  ...props
}: SectionHeadingProps) {
  return <Heading className={`max-w-reading ${className}`} {...props} />;
}
