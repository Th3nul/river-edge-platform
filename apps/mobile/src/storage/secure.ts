const slots = ["session", "refresh"] as const;
type Slot = typeof slots[number];

export interface SecureDriver {
  available(): Promise<boolean>;
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export class SecureStorageError extends Error {
  constructor(code: "unavailable" | "failure" | "invalid-key") {
    super(code);
    this.name = "SecureStorageError";
  }
}

export function sessionVault(driver: SecureDriver, scope: string) {
  if (typeof scope !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(scope)) {
    throw new SecureStorageError("invalid-key");
  }

  async function available() {
    try { return await driver.available(); }
    catch { throw new SecureStorageError("failure"); }
  }

  // Keep cleanup behind any writes already submitted to this vault.
  let tail = Promise.resolve();
  function access<T>(slot: Slot, action: (key: string) => Promise<T>) {
    const result = tail.then(() => perform(slot, action));
    tail = result.then(() => undefined, () => undefined);
    return result;
  }

  async function perform<T>(slot: Slot, action: (key: string) => Promise<T>) {
    if (!slots.includes(slot)) throw new SecureStorageError("invalid-key");
    if (!await available()) throw new SecureStorageError("unavailable");
    try { return await action("riveredge.v1." + scope + "." + slot); }
    catch { throw new SecureStorageError("failure"); }
  }

  const remove = (slot: Slot) => access(slot, key => driver.remove(key));
  return {
    available, remove,
    read: (slot: Slot) => access(slot, key => driver.read(key)),
    write: (slot: Slot, value: string) => access(slot, key => driver.write(key, value)),
    async clear() {
      const results = await Promise.allSettled(slots.map(remove));
      if (results.some(result => result.status === "rejected")) throw new SecureStorageError("failure");
    },
  };
}
