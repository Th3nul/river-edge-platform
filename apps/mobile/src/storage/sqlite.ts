import type { Operation, Repository } from "../offline/queue.ts";
import { allowsDraft } from "../offline/policy.ts";

type Parameter = string | number | null;
interface Connection {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: Parameter[]): Promise<{ changes: number }>;
  getFirstAsync<T>(sql: string, ...params: Parameter[]): Promise<T | null>;
  getAllAsync<T>(sql: string, ...params: Parameter[]): Promise<T[]>;
}
interface Database {
  withExclusiveTransactionAsync(task: (tx: Connection) => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

// Append only. SQL here is static and never contains user input.
const migrations = [
  `CREATE TABLE drafts (
    account TEXT NOT NULL, draftId TEXT NOT NULL, kind TEXT NOT NULL, baseVersion INTEGER,
    created INTEGER NOT NULL, PRIMARY KEY(account, draftId)
  );
  CREATE TABLE operations (
    id TEXT PRIMARY KEY NOT NULL, account TEXT NOT NULL, draftId TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL, updated INTEGER NOT NULL, state TEXT NOT NULL,
    retries INTEGER NOT NULL, nextRetry INTEGER, failure TEXT, version INTEGER,
    revision INTEGER NOT NULL, UNIQUE(account, draftId)
  );`,
  `CREATE INDEX processing_by_account ON operations(account, state);
  CREATE TABLE sync_metadata (
    account TEXT PRIMARY KEY NOT NULL, lastAcknowledged INTEGER NOT NULL
  );`,
];

async function migrate(tx: Connection) {
  const row = await tx.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  if (!row || row.user_version < 0 || row.user_version > migrations.length) throw new Error("Unsupported schema");
  for (let i = row.user_version; i < migrations.length; i++) {
    await tx.execAsync(migrations[i]);
    await tx.execAsync("PRAGMA user_version = " + (i + 1));
  }
}

const select = "SELECT o.*, d.kind, d.created, d.baseVersion FROM operations o JOIN drafts d USING(account,draftId) WHERE o.account = ?";
const one = (tx: Connection, account: string, id: string) =>
  tx.getFirstAsync<Operation>(select + " AND o.id = ?", account, id);

export interface LocalStore extends Repository {
  close(): Promise<void>;
}

export async function openLocalStore(open: () => Promise<Database>): Promise<LocalStore> {
  let db: Database;
  try { db = await open(); }
  catch { throw new Error("Local database unavailable"); }
  let closed = false;
  let tail = Promise.resolve();

  // Serialize this handle's work, including close. Expo supplies an isolated connection per transaction.
  function transaction<T>(work: (tx: Connection) => Promise<T>): Promise<T> {
    if (closed) return Promise.reject(new Error("Local database closed"));
    const result = tail.then(async () => {
      let value!: T;
      try {
        await db.withExclusiveTransactionAsync(async tx => { value = await work(tx); });
      } catch {
        throw new Error("Local transaction rejected");
      }
      return value;
    });
    tail = result.then(() => undefined, () => undefined);
    return result;
  }
  function close() {
    if (!closed) {
      closed = true;
      tail = tail.then(() => db.closeAsync()).catch(() => { throw new Error("Local close failed"); });
    }
    return tail;
  }

  try { await transaction(migrate); }
  catch (error) { await close(); throw error; }

  return {
    close,
    read: (account, id) => transaction(tx => one(tx, account, id)),
    processing: account => transaction(tx =>
      tx.getAllAsync<Operation>(select + " AND o.state = ?", account, "processing")),
    insert: row => transaction(async tx => {
      if (!allowsDraft(row.kind) || row.state !== "draft") throw new Error("Invalid draft");
      await tx.runAsync("INSERT INTO drafts(account,draftId,kind,created,baseVersion) VALUES(?,?,?,?,?)",
        row.account, row.draftId, row.kind, row.created, row.baseVersion);
      await tx.runAsync(`INSERT INTO operations
        (id,account,draftId,token,updated,state,retries,nextRetry,failure,version,revision)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`, row.id, row.account, row.draftId, row.token, row.updated,
        row.state, row.retries, row.nextRetry, row.failure, row.version, row.revision);
    }),
    change: (account, id, apply) => transaction(async tx => {
      const before = await one(tx, account, id);
      if (!before) throw new Error("Unknown operation");
      const after = apply({ ...before });
      const result = await tx.runAsync(`UPDATE operations SET updated=?, state=?, retries=?,
        nextRetry=?, failure=?, version=?, revision=? WHERE account=? AND id=? AND revision=?`,
        after.updated, after.state, after.retries, after.nextRetry, after.failure,
        after.version, after.revision, account, id, before.revision);
      if (result.changes !== 1) throw new Error("Stale operation");
      if (after.state === "succeeded") {
        await tx.runAsync(`INSERT INTO sync_metadata(account,lastAcknowledged) VALUES(?,?)
          ON CONFLICT(account) DO UPDATE SET lastAcknowledged=max(lastAcknowledged,excluded.lastAcknowledged)`, account, after.updated);
      }
      return after;
    }),
  };
}
