import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync } from "expo-sqlite";
import { operationQueue } from "../offline/queue";
import { sessionVault } from "./secure";
import { openLocalStore } from "./sqlite";

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export function openVault(scope: string) {
  return sessionVault({
    available: SecureStore.isAvailableAsync,
    read: key => SecureStore.getItemAsync(key, options),
    write: (key, value) => SecureStore.setItemAsync(key, value, options),
    remove: key => SecureStore.deleteItemAsync(key, options),
  }, scope);
}

// Deliberately lazy. No storage is opened during disconnected startup.
export async function openWorkspaceQueue(account: string, dependencies: Parameters<typeof operationQueue>[2]) {
  const store = await openLocalStore(() => openDatabaseAsync("workspace.db", { useNewConnection: true }));
  try {
    return { queue: operationQueue(store, account, dependencies), close: store.close };
  } catch (error) {
    await store.close();
    throw error;
  }
}
