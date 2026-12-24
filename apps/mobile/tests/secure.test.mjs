import assert from "node:assert/strict";
import test from "node:test";
import { sessionVault, SecureStorageError } from "../src/storage/secure.ts";

function memory() {
  const map = new Map();
  return {
    available: async () => true,
    read: async key => map.get(key) ?? null,
    write: async (key, value) => { map.set(key, value); },
    remove: async key => { map.delete(key); },
  };
}

test("secure values round trip and deletion returns to missing", async () => {
  const vault = sessionVault(memory(), "test");
  assert.equal(await vault.available(), true);
  assert.equal(await vault.read("session"), null);
  await vault.write("session", "fixture");
  assert.equal(await vault.read("session"), "fixture");
  await vault.remove("session");
  assert.equal(await vault.read("session"), null);
});

test("cleanup targets only the selected namespace and allowed slots", async () => {
  const driver = memory();
  const a = sessionVault(driver, "a");
  const b = sessionVault(driver, "b");
  await a.write("session", "one");
  await a.write("refresh", "two");
  await b.write("session", "other");
  await a.clear();
  assert.equal(await a.read("session"), null);
  assert.equal(await a.read("refresh"), null);
  assert.equal(await b.read("session"), "other");
  await assert.rejects(a.write("password", "invalid"), /invalid-key/);
  assert.throws(() => sessionVault(driver, "a.session"), /invalid-key/);
});

test("unavailable storage refuses writes without fallback", async () => {
  const driver = memory();
  driver.available = async () => false;
  const vault = sessionVault(driver, "test");
  assert.equal(await vault.available(), false);
  await assert.rejects(vault.write("session", "fixture"), /unavailable/);
  driver.available = async () => true;
  assert.equal(await vault.read("session"), null);
});

test("driver failures discard values and cleanup attempts both keys", async () => {
  const driver = memory();
  let attempts = 0;
  driver.remove = async () => { attempts++; throw new Error("private"); };
  driver.write = async (_, value) => { throw new Error(value); };
  const vault = sessionVault(driver, "test");
  await assert.rejects(vault.write("refresh", "private"), error =>
    error instanceof SecureStorageError && error.message === "failure" && !error.cause);
  await assert.rejects(vault.clear(), /failure/);
  assert.equal(attempts, 2);
  driver.available = async () => { throw new Error("private"); };
  await assert.rejects(vault.available(), /failure/);
});

test("cleanup cannot be overtaken by a write already in progress", async () => {
  const driver = memory();
  const gate = Promise.withResolvers();
  const started = Promise.withResolvers();
  const write = driver.write;
  driver.write = async (key, value) => {
    started.resolve();
    await gate.promise;
    await write(key, value);
  };
  const vault = sessionVault(driver, "scope");
  const pending = vault.write("session", "fixture");
  await started.promise;
  const cleanup = vault.clear();
  await new Promise(resolve => setImmediate(resolve));
  gate.resolve();
  await Promise.all([pending, cleanup]);
  assert.equal(await vault.read("session"), null);
  assert.throws(() => sessionVault(driver, undefined), /invalid-key/);
});
