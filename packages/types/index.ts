/** Exact decimal text at the transport boundary. Validate scale and syntax at consumption. */
export type DecimalString = string;

export interface ApiStatus {
  readonly service: "river-edge-api";
  readonly apiVersion: "v1";
  readonly timestamp: string;
  readonly requestId: string;
}

/** Client classifications, independent of Spring's eventual wire format. */
export type ApiFailure =
  | { kind: "network" | "timeout" | "cancelled" | "invalid-request" | "credentials" }
  | { kind: "http" | "invalid-response" | "redirect"; status: number }
  | { kind: "validation"; status: 400 | 422; issueCount: number };
