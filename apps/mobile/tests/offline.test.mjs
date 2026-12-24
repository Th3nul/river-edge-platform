import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { openLocalStore } from "../src/storage/sqlite.ts";
import { operationQueue } from "../src/offline/queue.ts";
import { connectivity, requiresConfirmation } from "../src/offline/policy.ts";

function database(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const tx = {
    execAsync: async sql => db.exec(sql),
    runAsync: async (sql, ...args) => db.prepare(sql).run(...args),
    getFirstAsync: async (sql, ...args) => db.prepare(sql).get(...args) ?? null,
    getAllAsync: async (sql, ...args) => db.prepare(sql).all(...args),
  };
  const open = async () => ({
    closeAsync: async () => {}, // Keep this in-memory database alive across repository opens.
    async withExclusiveTransactionAsync(work) {
      db.exec("BEGIN IMMEDIATE");
      try { await work(tx); db.exec("COMMIT"); }
      catch (error) { db.exec("ROLLBACK"); throw error; }
    },
  });
  return { db, open };
}

const key = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
async function fixture(t) {
  const { db, open } = database(t);
  const store = await openLocalStore(open);
  let time = 1000;
  let serial = 100;
  const deps = { now: () => time, uuid: () => key(++serial), random: () => 0.5 };
  const queue = operationQueue(store, key(1), deps);
  const id = await queue.create("reservation-draft", key(2), 3);
  async function processing() {
    await queue.enqueue(id);
    return queue.claim(id);
  }
  return { db, open, store, deps, queue, id, processing, advance: value => { time = value; } };
}

test("SQLite applies ordered migrations once and preserves drafts after reopen", async t => {
  const { db, open, store, queue, id } = await fixture(t);
  assert.equal(db.prepare("PRAGMA user_version").get().user_version, 2);
  assert.equal(db.prepare("PRAGMA index_info(processing_by_account)").all()[1].name, "state");
  await store.close();
  await assert.rejects(queue.get(id), /closed/);
  const reopened = await openLocalStore(open);
  assert.equal((await reopened.read(key(1), id)).state, "draft");
  await reopened.close();
});

test("SQLite rolls back failed migrations and rejects newer schemas", async t => {
  const { db, open } = database(t);
  db.exec("CREATE TABLE sync_metadata(test INTEGER)");
  await assert.rejects(openLocalStore(open), /transaction rejected/);
  assert.equal(db.prepare("PRAGMA user_version").get().user_version, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='drafts'").get().n, 0);
  db.exec("PRAGMA user_version=99");
  await assert.rejects(openLocalStore(open), /transaction rejected/);
});

test("duplicate draft and token are rejected without leaving orphan rows", async t => {
  const { queue, store, db, deps } = await fixture(t);
  await assert.rejects(queue.create("reservation-draft", key(2)));
  const ids = [key(250), key(102)];
  const other = operationQueue(store, key(1), { ...deps, uuid: () => ids.shift() });
  await assert.rejects(other.create("expense-draft", key(5)));
  assert.equal(db.prepare("SELECT count(*) AS n FROM drafts").get().n, 1);
});

test("claim is exclusive and success requires a matching response", async t => {
  const { queue, id, db } = await fixture(t);
  await assert.rejects(queue.claim(id));
  await queue.enqueue(id);
  const results = await Promise.allSettled([queue.claim(id), queue.claim(id)]);
  assert.deepEqual(results.map(result => result.status), ["fulfilled", "rejected"]);
  const row = results[0].value;
  await assert.rejects(queue.respond(id, { ...row, token: key(8), status: "accepted", version: 4 }));
  assert.equal((await queue.get(id)).state, "processing");
  const success = await queue.respond(id, { ...row, status: "accepted", version: 4 });
  assert.equal(success.state, "succeeded");
  assert.equal(success.version, 4);
  assert.equal(db.prepare("SELECT lastAcknowledged FROM sync_metadata").get().lastAcknowledged, 1000);
  await assert.rejects(queue.cancel(id));
});

test("bounded exponential retry respects jitter, due time and the original token", async t => {
  const { queue, id, processing, advance } = await fixture(t);
  const first = await processing();
  let row = first;
  for (const delay of [2500, 5000, 10000, 20000]) {
    const failed = await queue.respond(id, { ...row, status: "transient" });
    assert.equal(failed.nextRetry, row.updated + delay);
    await assert.rejects(queue.retry(id));
    advance(failed.nextRetry);
    await queue.retry(id);
    row = await queue.claim(id);
    assert.equal(row.token, first.token);
  }
  const exhausted = await queue.respond(id, { ...row, status: "transient" });
  assert.equal(exhausted.retries, 4);
  assert.equal(exhausted.nextRetry, null);
  await assert.rejects(queue.retry(id));
});

test("interrupted processing requires explicit retry and ignores stale replies", async t => {
  const { queue, id, processing, advance } = await fixture(t);
  const old = await processing();
  await queue.recover();
  const failed = await queue.get(id);
  assert.equal(failed.failure, "interrupted");
  advance(failed.nextRetry);
  await queue.retry(id);
  await queue.claim(id);
  await assert.rejects(queue.respond(id, { ...old, status: "accepted", version: 4 }));
  assert.equal((await queue.get(id)).state, "processing");
});

test("conflicts block replay and require explicit disposition", async t => {
  const { queue, id, processing } = await fixture(t);
  const row = await processing();
  await assert.rejects(queue.cancel(id));
  const conflict = await queue.respond(id, { ...row, status: "conflict", version: 5 });
  assert.equal(conflict.state, "conflict");
  assert.equal(conflict.version, 5);
  assert.equal((await queue.get(id)).baseVersion, 3);
  await assert.rejects(queue.retry(id));
  assert.equal((await queue.cancel(id)).state, "cancelled");
  await assert.rejects(queue.enqueue(id));
});

test("rejected requests never become retryable", async t => {
  const { queue, id, processing } = await fixture(t);
  const failed = await queue.respond(id, { ...await processing(), status: "rejected" });
  assert.equal(failed.nextRetry, null);
  await assert.rejects(queue.retry(id));
});

test("account scope excludes foreign reads, writes and recovery", async t => {
  const { queue, id, store, deps, processing } = await fixture(t);
  await processing();
  const other = operationQueue(store, key(3), deps);
  assert.equal(await other.get(id), null);
  await assert.rejects(other.cancel(id));
  await other.recover();
  assert.equal((await queue.get(id)).state, "processing");
  const own = await other.create("payment-draft", key(2));
  assert.equal(await queue.get(own), null);
});

test("confirmation, posting, refunds, checkout and allocation fail closed", async t => {
  const { queue } = await fixture(t);
  for (const action of ["confirm-reservation", "allocate-room", "number-invoice", "complete-checkout",
    "post-payment", "post-refund", "correct-finances", "confirm-availability", "unknown"]) {
    assert.equal(requiresConfirmation(action), true);
    await assert.rejects(queue.create(action, key(9)), /Invalid queue request/);
  }
  for (const kind of ["reservation-draft", "expense-draft", "payment-draft", "attachment-reference"]) {
    assert.equal(requiresConfirmation(kind), false);
  }
});

test("network access alone never confers sync readiness", () => {
  const signals = { online: true, backend: "unknown", authorized: false, conflict: false };
  assert.equal(connectivity({ ...signals, online: false }), "offline");
  assert.equal(connectivity(signals), "network-available");
  assert.equal(connectivity({ ...signals, backend: "unavailable" }), "backend-unavailable");
  signals.backend = "reachable";
  assert.equal(connectivity(signals), "authentication-required");
  signals.authorized = true;
  assert.equal(connectivity(signals), "ready");
  assert.equal(connectivity({ ...signals, conflict: true }), "conflict");
});

test("acknowledgement and queue state commit atomically", async t => {
  const { db, queue, id, processing } = await fixture(t);
  const row = await processing();
  db.exec("CREATE TRIGGER reject_ack BEFORE INSERT ON sync_metadata BEGIN SELECT RAISE(ABORT, 'fixture'); END");
  await assert.rejects(queue.respond(id, { ...row, status: "accepted", version: 4 }), /transaction rejected/);
  assert.equal((await queue.get(id)).state, "processing");
  assert.equal(db.prepare("SELECT count(*) AS n FROM sync_metadata").get().n, 0);
});

test("a stale server version cannot commit and a rejected reply stays rejected", async t => {
  const { queue, processing, id } = await fixture(t);
  const row = await processing();
  await assert.rejects(queue.respond(id, { ...row, status: "accepted", version: 2 }));
  assert.equal((await queue.get(id)).revision, row.revision);
  const response = { ...row, status: "rejected", version: 4 };
  const pending = queue.respond(id, response);
  response.status = "accepted";
  assert.equal((await pending).failure, "rejected");
  await assert.rejects(queue.respond(id, response));
  assert.equal((await queue.get(id)).state, "failed");
});

test("clock rollback cannot move an account acknowledgement backwards", async t => {
  const { queue, advance, processing, id, db } = await fixture(t);
  const first = await processing();
  await queue.respond(id, { ...first, status: "accepted", version: 4 });
  advance(500);
  const second = await queue.create("expense-draft", key(7));
  await queue.enqueue(second);
  const row = await queue.claim(second);
  await queue.respond(second, { ...row, status: "accepted", version: 1 });
  assert.equal(db.prepare("SELECT lastAcknowledged FROM sync_metadata").get().lastAcknowledged, 1000);
});

test("missing or malformed authorization evidence never enables synchronization", () => {
  const signals = { online: true, backend: "reachable", authorized: true, conflict: false };
  for (const invalid of [{ backend: undefined }, { authorized: "false" }, { online: 1 }, { conflict: null }]) {
    assert.notEqual(connectivity({ ...signals, ...invalid }), "ready");
  }
});

test("database close drains accepted writes and prevents new ones", async t => {
  const { queue, store, db, id } = await fixture(t);
  const pending = queue.enqueue(id);
  const closing = store.close();
  await assert.rejects(queue.claim(id), /closed/);
  await Promise.all([pending, closing, store.close()]);
  assert.equal(db.prepare("SELECT state FROM operations").get().state, "pending");
  await assert.rejects(openLocalStore(() => { throw new Error("private"); }), {
    message: "Local database unavailable",
  });
});
