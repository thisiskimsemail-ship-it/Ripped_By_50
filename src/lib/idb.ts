// A tiny key–value store on the phone (IndexedDB), used for the offline
// outbox. IndexedDB, unlike localStorage, can hold photos.

const DB_NAME = 'ripped-by-50';
const STORE = 'outbox';

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
	if (!dbPromise) {
		dbPromise = new Promise((resolve, reject) => {
			const req = indexedDB.open(DB_NAME, 1);
			req.onupgradeneeded = () => req.result.createObjectStore(STORE);
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error);
		});
	}
	return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
	return open().then(
		(db) =>
			new Promise<T>((resolve, reject) => {
				const tx = db.transaction(STORE, mode);
				const req = fn(tx.objectStore(STORE));
				tx.oncomplete = () => resolve(req.result);
				tx.onerror = () => reject(tx.error);
				tx.onabort = () => reject(tx.error);
			})
	);
}

export const idb = {
	get: <T>(key: string) => run<T | undefined>('readonly', (s) => s.get(key)),
	set: (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key)).then(() => undefined),
	delete: (key: string) => run('readwrite', (s) => s.delete(key)).then(() => undefined),
	all: async <T>(): Promise<[string, T][]> => {
		const [keys, values] = await Promise.all([
			run<IDBValidKey[]>('readonly', (s) => s.getAllKeys()),
			run<T[]>('readonly', (s) => s.getAll())
		]);
		return keys.map((k, i) => [String(k), values[i]]);
	}
};
