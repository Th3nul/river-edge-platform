import { allowsDraft, type DraftKind } from "./policy.ts";

type State = "draft" | "pending" | "processing" | "succeeded" | "failed" | "conflict" | "cancelled";
type Failure = "interrupted" | "transient" | "rejected" | "conflict";
export interface Operation {
  readonly account: string;
  readonly id: string;
  readonly draftId: string;
  readonly kind: DraftKind;
  readonly token: string;
  readonly created: number;
  updated: number;
  state: State;
  retries: number;
  nextRetry: number | null;
  failure: Failure | null;
  readonly baseVersion: number | null;
  version: number | null;
  revision: number;
}

export interface Repository {
  insert(row: Operation): Promise<void>;
  read(account: string, id: string): Promise<Operation | null>;
  change(account: string, id: string, apply: (row: Operation) => Operation): Promise<Operation>;
  processing(account: string): Promise<Operation[]>;
}

export type Reply = {
  token: string;
  revision: number;
} & (
  | { status: "accepted" | "conflict"; version: number }
  | { status: "transient" | "rejected" }
);

const limit = 4;
const opaque = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error("Invalid queue request");
}

function versionValid(version: number) {
  return Number.isSafeInteger(version) && version >= 0;
}

type Dependencies = { now(): number; uuid(): string; random(): number };

export function operationQueue(repo: Repository, account: string, deps: Dependencies) {
  check(typeof account === "string" && opaque.test(account));
  function change(id: string, transition: (row: Operation, now: number) => Partial<Operation>) {
    return repo.change(account, id, row => {
      check(row.account === account && row.id === id && allowsDraft(row.kind));
      const now = Math.max(row.updated, deps.now());
      return { ...row, ...transition(row, now), updated: now, revision: row.revision + 1 };
    });
  }

  function failed(row: Operation, now: number, failure: Failure): Partial<Operation> {
    const retryable = failure !== "rejected" && row.retries < limit;
    if (!retryable) return { state: "failed", failure, nextRetry: null };
    const jitter = deps.random();
    check(jitter >= 0 && jitter < 1);
    const delay = Math.floor(2000 * 2 ** row.retries * (1 + jitter / 2));
    return { state: "failed", failure, nextRetry: now + delay };
  }

  return {
    async create(kind: DraftKind, draftId: string, version: number | null = null) {
      check(allowsDraft(kind) && opaque.test(draftId) && (version === null || versionValid(version)));
      const id = deps.uuid();
      const token = deps.uuid();
      check(opaque.test(id) && opaque.test(token) && token !== id);
      const now = deps.now();
      await repo.insert({ id, token, draftId, kind, account, created: now, updated: now,
        state: "draft", retries: 0, failure: null, nextRetry: null, baseVersion: version, version, revision: 0 });
      return id;
    },
    get: (id: string) => repo.read(account, id),
    enqueue(id: string) {
      return change(id, row => {
        check(row.state === "draft");
        return { state: "pending" };
      });
    },
    claim(id: string) {
      return change(id, row => {
        check(row.state === "pending");
        return { state: "processing" };
      });
    },
    // Only a future authenticated transport may supply a verified response.
    respond(id: string, response: Reply) {
      // Snapshot the transport result before waiting for the SQLite transaction.
      const reply = { ...response };
      return change(id, (row, now) => {
        check(row.state === "processing" && reply.token === row.token && reply.revision === row.revision);
        if (reply.status === "transient" || reply.status === "rejected") return failed(row, now, reply.status);
        check((reply.status === "accepted" || reply.status === "conflict") && versionValid(reply.version));
        if (reply.status === "conflict") return { state: "conflict", failure: "conflict", version: reply.version };
        check(row.baseVersion === null || reply.version >= row.baseVersion);
        return { state: "succeeded", version: reply.version };
      });
    },
    retry(id: string) {
      return change(id, (row, now) => {
        check(row.state === "failed" && (row.failure === "transient" || row.failure === "interrupted"));
        check(row.nextRetry !== null && now >= row.nextRetry && row.retries < limit);
        return { state: "pending", retries: row.retries + 1, nextRetry: null, failure: null };
      });
    },
    cancel(id: string) {
      return change(id, row => {
        check(row.state === "draft" || row.state === "pending" || row.state === "failed" || row.state === "conflict");
        return { state: "cancelled", nextRetry: null };
      });
    },
    // Run only at cold start with no live worker. Never replay on recovery.
    async recover() {
      for (const prior of await repo.processing(account)) {
        await change(prior.id, (row, now) => {
          check(row.state === "processing" && row.revision === prior.revision);
          return failed(row, now, "interrupted");
        });
      }
    },
  };
}
