import { Buffer } from "node:buffer";

/**
 * Normalize a provider-generated TOTP SVG for image rendering.
 * Enrollment material must never be logged or persisted.
 * Only call this with the trusted identity provider response.
 */
export function enrollmentImage(source: string): string {
  const invalid = () => new Error("Enrollment image unavailable");

  if (typeof source !== "string" || source.length > 2_000_000) {
    throw invalid();
  }

  const input = source.trim();
  const separator = input.indexOf(",");

  if (separator < 0) throw invalid();

  const header = input.slice(0, separator).toLowerCase();
  const payload = input.slice(separator + 1);

  let svg: string;

  try {
    if (header === "data:image/svg+xml;base64") {
      svg = Buffer.from(payload, "base64").toString("utf8");
    } else if (
      header === "data:image/svg+xml" ||
      header === "data:image/svg+xml;utf-8" ||
      header === "data:image/svg+xml;charset=utf-8"
    ) {
      svg = payload.trimStart().startsWith("<")
        ? payload
        : decodeURIComponent(payload);
    } else {
      throw invalid();
    }
  } catch {
    throw invalid();
  }

  svg = svg.trim();

  if (
    !/<svg(?:\s|>)/i.test(svg) ||
    !/<\/svg>\s*$/i.test(svg) ||
    /<!DOCTYPE|<!ENTITY|<script\b|<foreignObject\b/i.test(svg) ||
    /\son[a-z]+\s*=|\s(?:xlink:)?href\s*=/i.test(svg)
  ) {
    throw invalid();
  }

  return "data:image/svg+xml;base64," +
    Buffer.from(svg, "utf8").toString("base64");
}
