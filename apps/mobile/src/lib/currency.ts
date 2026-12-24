import type { DecimalString } from "@river-edge/types";

// Preserve decimal strings from the API. Never silently round a posted amount.
export function formatLkr(amount: DecimalString) {
  if (!/^-?(0|[1-9]\d*)(\.\d{1,2})?$/.test(amount)) throw new RangeError("Invalid LKR amount");
  const [whole, cents = ""] = amount.replace(/^-/, "").split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const sign = amount.startsWith("-") && /[1-9]/.test(amount) ? "-" : "";
  return sign + "LKR " + grouped + "." + cents.padEnd(2, "0");
}
