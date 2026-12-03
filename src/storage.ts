import { PageConfig } from '@jupyterlab/coreutils';

/**
 * The stored value for the Origin Private File System.
 */
export const OPFS = 'opfs';

/**
 * The root of the drive, as it is stored between pages.
 */
export type StoredRoot = FileSystemDirectoryHandle | typeof OPFS;

const DB_NAME = 'jupyterlab-filesystem-access';

const STORE_NAME = 'root';

/**
 * Run a request on the object store.
 * A directory handle is not JSON: only IndexedDB can store it.
 */
function request(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest
): Promise<any> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME);
    open.onupgradeneeded = () => {
      open.result.createObjectStore(STORE_NAME);
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(STORE_NAME, mode);
      const result = run(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error);
      db.close();
    };
  });
}

/**
 * Get the root that the user selected on an earlier page of this server.
 */
export function loadRoot(): Promise<StoredRoot | undefined> {
  return request('readonly', store => store.get(PageConfig.getBaseUrl()));
}

/**
 * Store the root that the user selected, or remove it.
 */
export async function saveRoot(root: StoredRoot | null): Promise<void> {
  const key = PageConfig.getBaseUrl();
  await request('readwrite', store =>
    root ? store.put(root, key) : store.delete(key)
  );
}
