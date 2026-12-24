const drafts = ["reservation-draft", "expense-draft", "payment-draft", "attachment-reference"] as const;
export type DraftKind = typeof drafts[number];

export type ServerAction = "confirm-reservation" | "allocate-room" | "number-invoice" |
  "complete-checkout" | "post-payment" | "post-refund" | "correct-finances" | "confirm-availability";

export function allowsDraft(kind: string): kind is DraftKind {
  return drafts.some(draft => kind === draft);
}

export function requiresConfirmation(action: DraftKind | ServerAction) {
  return !allowsDraft(action);
}

type Signals = {
  online: boolean;
  backend: "unknown" | "unavailable" | "reachable";
  authorized: boolean;
  conflict: boolean;
};

export function connectivity(signals: Signals) {
  if (signals.online !== true) return "offline";
  if (signals.backend === "unavailable") return "backend-unavailable";
  if (signals.backend !== "reachable") return "network-available";
  if (signals.authorized !== true) return "authentication-required";
  return signals.conflict === false ? "ready" : "conflict";
}
