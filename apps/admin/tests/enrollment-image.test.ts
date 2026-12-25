// @vitest-environment node
import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { enrollmentImage } from "@/features/access/enrollment-image";

const sample = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="3" height="3" /></svg>';

describe("Authenticator enrollment image", () => {
  it("normalizes provider SVG with trailing control characters", () => {
    const result = enrollmentImage(
      "data:image/svg+xml;utf-8," + sample + "\r\n",
    );

    expect(result).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(result).not.toMatch(/\s/);

    const decoded = Buffer.from(
      result.slice(result.indexOf(",") + 1),
      "base64",
    ).toString("utf8");

    expect(decoded).toBe(sample);
  });

  it("accepts encoded SVG image data", () => {
    expect(
      enrollmentImage(
        "data:image/svg+xml," + encodeURIComponent(sample),
      ),
    ).toMatch(/^data:image\/svg\+xml;base64,/);
  });

  it("accepts existing Base64 SVG data", () => {
    const encoded = Buffer.from(sample).toString("base64");

    expect(
      enrollmentImage("data:image/svg+xml;base64," + encoded),
    ).toBe("data:image/svg+xml;base64," + encoded);
  });

  it("rejects invalid and unexpected image content", () => {
    expect(() => enrollmentImage("invalid")).toThrow();
    expect(() => enrollmentImage("data:text/html,test")).toThrow();
    expect(() => enrollmentImage("data:image/svg+xml,broken")).toThrow();
  });

  it("rejects executable SVG markup", () => {
    expect(() =>
      enrollmentImage(
        "data:image/svg+xml,<svg><script>example</script></svg>",
      ),
    ).toThrow();
  });

  it("rejects oversized images", () => {
    expect(() => enrollmentImage("x".repeat(2_000_001))).toThrow();
  });

  it("does not disclose rejected payloads in errors", () => {
    expect(() =>
      enrollmentImage("data:text/html,private-fixture"),
    ).toThrow("Enrollment image unavailable");
  });
});
