import {BrandKit, CarouselProject, StylePreset} from '../types/scene';

const DB_NAME = 'raster_editorial_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, {keyPath: 'key'});
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

export interface SaveStatus {
  ok: boolean;
  error?: string;
  quotaExceeded?: boolean;
}

export async function saveProjectToStorage(project: CarouselProject): Promise<SaveStatus> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_PROJECTS, STORE_META], 'readwrite');
      tx.objectStore(STORE_PROJECTS).put({...project, updatedAt: Date.now()});
      tx.objectStore(STORE_META).put({key: 'lastActiveProjectId', value: project.id});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Transaction error'));
    });
    return {ok: true};
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isQuota = msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('storage');
    return {
      ok: false,
      quotaExceeded: isQuota,
      error: isQuota
        ? 'Browser storage quota exceeded. Export your project as JSON backup to prevent data loss.'
        : `Autosave failed: ${msg}`,
    };
  }
}

export async function listStoredProjects(): Promise<CarouselProject[]> {
  try {
    const db = await openDB();
    return await new Promise<CarouselProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => {
        const items = (req.result as CarouselProject[]) || [];
        items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function loadLastActiveProject(): Promise<CarouselProject | null> {
  try {
    const db = await openDB();
    const lastId = await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('lastActiveProjectId');
      req.onsuccess = () => resolve(req.result?.value || null);
      req.onerror = () => resolve(null);
    });

    const all = await listStoredProjects();
    if (lastId) {
      const found = all.find((p) => p.id === lastId);
      if (found) return found;
    }
    return all[0] || null;
  } catch {
    return null;
  }
}

export async function deleteProjectFromStorage(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function saveBrandKit(kit: BrandKit): Promise<SaveStatus> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({key: 'savedBrandKit', value: kit});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return {ok: true};
  } catch (err) {
    return {ok: false, error: err instanceof Error ? err.message : 'Failed to save brand kit.'};
  }
}

export async function loadBrandKit(): Promise<BrandKit | null> {
  try {
    const db = await openDB();
    return await new Promise<BrandKit | null>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('savedBrandKit');
      req.onsuccess = () => resolve(req.result?.value || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveCustomStyles(styles: StylePreset[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({key: 'savedCustomStyles', value: styles});
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadCustomStyles(): Promise<StylePreset[]> {
  try {
    const db = await openDB();
    return await new Promise<StylePreset[]>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('savedCustomStyles');
      req.onsuccess = () => resolve(Array.isArray(req.result?.value) ? req.result.value : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}
