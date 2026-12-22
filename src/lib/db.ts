import type { ActionAuditEntry, SavedScenario, WaterIssueReport } from '../types/water';
import { SEED_REPORTS, SEED_SCENARIOS } from './seedData';

const DB_NAME = 'urbanflow_ai_db';
const DB_VERSION = 1;
const STORE_REPORTS = 'reports';
const STORE_SCENARIOS = 'scenarios';
const STORE_AUDIT = 'audit_logs';

// Fallback localStorage keys when IndexedDB is unavailable or fails
const LS_REPORTS_KEY = 'urbanflow_reports_v1';
const LS_SCENARIOS_KEY = 'urbanflow_scenarios_v1';
const LS_AUDIT_KEY = 'urbanflow_audit_v1';

export type StorageBackend = 'indexeddb' | 'localstorage' | 'memory';

let activeBackend: StorageBackend = 'indexeddb';
let cachedDb: IDBDatabase | null = null;

// Ephemeral in-memory fallback only if both IndexedDB and localStorage are unavailable/blocked
let memoryReports: WaterIssueReport[] = [...SEED_REPORTS];
let memoryScenarios: SavedScenario[] = [...SEED_SCENARIOS];
let memoryAudit: ActionAuditEntry[] = [];

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function hasLocalStorage(): boolean {
  return typeof globalThis !== 'undefined' && typeof globalThis.localStorage !== 'undefined';
}

function formatStorageError(err: unknown, context: string): string {
  if (err && typeof err === 'object') {
    const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message) : '';
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return `${context}: browser storage quota exceeded. Remove large photos or old reports to free space.`;
    }
    if (name === 'SecurityError') {
      return `${context}: browser storage access is blocked in this context (private mode or policy).`;
    }
    if (message) {
      return `${context}: ${message}`;
    }
  }
  return `${context}: unexpected browser storage error.`;
}

function closeCachedDatabase(): void {
  if (cachedDb) {
    try {
      cachedDb.close();
    } catch {
      // Ignore close errors on already-closed handles
    }
    cachedDb = null;
  }
}

export function resetDbConnectionForTests(): void {
  closeCachedDatabase();
  activeBackend = hasIndexedDB() ? 'indexeddb' : 'localstorage';
  memoryReports = [...SEED_REPORTS];
  memoryScenarios = [...SEED_SCENARIOS];
  memoryAudit = [];
}

function openDatabase(): Promise<IDBDatabase> {
  if (cachedDb) {
    return Promise.resolve(cachedDb);
  }
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(new Error(formatStorageError(err, 'IndexedDB unavailable')));
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        const store = db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('wardId', 'wardId', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SCENARIOS)) {
        db.createObjectStore(STORE_SCENARIOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIT)) {
        const auditStore = db.createObjectStore(STORE_AUDIT, { keyPath: 'id' });
        auditStore.createIndex('reportId', 'reportId', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        closeCachedDatabase();
      };
      db.onclose = () => {
        cachedDb = null;
      };
      cachedDb = db;
      resolve(db);
    };
    request.onerror = () => {
      reject(new Error(formatStorageError(request.error, 'Failed to open IndexedDB')));
    };
    request.onblocked = () => {
      reject(new Error('IndexedDB open blocked by another tab. Close other UrbanFlow tabs and retry.'));
    };
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(new Error(formatStorageError(req.error, `Read ${storeName} failed`)));
  });
}

function putItemInStore<T>(db: IDBDatabase, storeName: string, item: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error(formatStorageError(tx.error, `Save to ${storeName} failed`)));
    tx.onabort = () => reject(new Error(formatStorageError(tx.error, `Save to ${storeName} aborted`)));
  });
}

function deleteItemFromStore(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error(formatStorageError(tx.error, `Delete from ${storeName} failed`)));
    tx.onabort = () => reject(new Error(formatStorageError(tx.error, `Delete from ${storeName} aborted`)));
  });
}

function deleteReportAndAuditLogs(db: IDBDatabase, reportId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_REPORTS, STORE_AUDIT], 'readwrite');
    tx.objectStore(STORE_REPORTS).delete(reportId);

    const auditStore = tx.objectStore(STORE_AUDIT);
    const index = auditStore.index('reportId');
    const cursorReq = index.openKeyCursor(IDBKeyRange.only(reportId));
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (cursor) {
        auditStore.delete(cursor.primaryKey);
        cursor.continue();
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error(formatStorageError(tx.error, 'Delete report failed')));
    tx.onabort = () => reject(new Error(formatStorageError(tx.error, 'Delete report aborted')));
  });
}

function clearAndSeedStore<T>(db: IDBDatabase, storeName: string, items: T[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new Error(formatStorageError(tx.error, `Reset ${storeName} failed`)));
    tx.onabort = () => reject(new Error(formatStorageError(tx.error, `Reset ${storeName} aborted`)));
  });
}

function safeReadLocalArray<T>(
  key: string,
  fallback: T[]
): { items: T[]; existed: boolean; error: string | null } {
  if (!hasLocalStorage()) {
    return {
      items: [...fallback],
      existed: false,
      error: 'localStorage is unavailable in this browser context.',
    };
  }
  try {
    const raw = globalThis.localStorage.getItem(key);
    if (raw === null) {
      return { items: [...fallback], existed: false, error: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        items: [...fallback],
        existed: true,
        error: `Stored data for "${key}" was invalid and reset to defaults.`,
      };
    }
    return { items: parsed as T[], existed: true, error: null };
  } catch (err) {
    return {
      items: [...fallback],
      existed: false,
      error: formatStorageError(err, `Could not read "${key}" from localStorage`),
    };
  }
}

function safeWriteLocalArray<T>(key: string, items: T[]): void {
  if (!hasLocalStorage()) {
    throw new Error('localStorage is unavailable in this browser context.');
  }
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    throw new Error(formatStorageError(err, `Failed saving "${key}" to localStorage`));
  }
}

function sortHydratedData(
  reports: WaterIssueReport[],
  scenarios: SavedScenario[],
  auditLogs: ActionAuditEntry[]
): void {
  for (let i = 0; i < reports.length; i += 1) {
    if (reports[i].syncState === 'synced') {
      reports[i] = { ...reports[i], syncState: 'local_saved' };
    }
  }
  reports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  scenarios.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export interface HydrationResult {
  reports: WaterIssueReport[];
  scenarios: SavedScenario[];
  auditLogs: ActionAuditEntry[];
  storageBackend: StorageBackend;
  storageError: string | null;
}

function hydrateFromLocalStorage(priorError: string | null): HydrationResult {
  const warnings: string[] = [];
  if (priorError) warnings.push(priorError);

  if (!hasLocalStorage()) {
    activeBackend = 'memory';
    warnings.push('Using temporary in-memory storage; changes will be lost on reload.');
    return {
      reports: [...memoryReports],
      scenarios: [...memoryScenarios],
      auditLogs: [...memoryAudit],
      storageBackend: 'memory',
      storageError: warnings.join(' '),
    };
  }

  const reportsRes = safeReadLocalArray<WaterIssueReport>(LS_REPORTS_KEY, SEED_REPORTS);
  const scenariosRes = safeReadLocalArray<SavedScenario>(LS_SCENARIOS_KEY, SEED_SCENARIOS);
  const auditRes = safeReadLocalArray<ActionAuditEntry>(LS_AUDIT_KEY, []);

  if (reportsRes.error) warnings.push(reportsRes.error);
  if (scenariosRes.error) warnings.push(scenariosRes.error);
  if (auditRes.error) warnings.push(auditRes.error);

  const reports = reportsRes.items;
  const scenarios = scenariosRes.items;
  const auditLogs = auditRes.items;

  try {
    if (!reportsRes.existed) safeWriteLocalArray(LS_REPORTS_KEY, reports);
    if (!scenariosRes.existed) safeWriteLocalArray(LS_SCENARIOS_KEY, scenarios);
    activeBackend = 'localstorage';
  } catch (err) {
    warnings.push(err instanceof Error ? err.message : 'Unable to persist to localStorage.');
    activeBackend = 'memory';
    memoryReports = [...reports];
    memoryScenarios = [...scenarios];
    memoryAudit = [...auditLogs];
  }

  sortHydratedData(reports, scenarios, auditLogs);
  return {
    reports,
    scenarios,
    auditLogs,
    storageBackend: activeBackend,
    storageError: warnings.length > 0 ? warnings.join(' ') : null,
  };
}

export async function hydrateDatabase(): Promise<HydrationResult> {
  if (!hasIndexedDB()) {
    return hydrateFromLocalStorage(null);
  }

  try {
    const db = await openDatabase();
    let reports = await readAllFromStore<WaterIssueReport>(db, STORE_REPORTS);
    let scenarios = await readAllFromStore<SavedScenario>(db, STORE_SCENARIOS);
    const auditLogs = await readAllFromStore<ActionAuditEntry>(db, STORE_AUDIT);

    if (reports.length === 0) {
      await clearAndSeedStore(db, STORE_REPORTS, SEED_REPORTS);
      reports = [...SEED_REPORTS];
    }
    if (scenarios.length === 0) {
      await clearAndSeedStore(db, STORE_SCENARIOS, SEED_SCENARIOS);
      scenarios = [...SEED_SCENARIOS];
    }

    activeBackend = 'indexeddb';
    sortHydratedData(reports, scenarios, auditLogs);
    return { reports, scenarios, auditLogs, storageBackend: 'indexeddb', storageError: null };
  } catch (err) {
    closeCachedDatabase();
    const message = formatStorageError(
      err,
      'IndexedDB unavailable — switched to localStorage fallback'
    );
    return hydrateFromLocalStorage(message);
  }
}

export async function saveReport(report: WaterIssueReport): Promise<void> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await putItemInStore(db, STORE_REPORTS, report);
    return;
  }

  if (activeBackend === 'memory') {
    const idx = memoryReports.findIndex((r) => r.id === report.id);
    if (idx >= 0) memoryReports[idx] = report;
    else memoryReports.unshift(report);
    return;
  }

  const read = safeReadLocalArray<WaterIssueReport>(LS_REPORTS_KEY, []);
  if (read.error) {
    throw new Error(read.error);
  }
  const current = read.items;
  const idx = current.findIndex((r) => r.id === report.id);
  if (idx >= 0) current[idx] = report;
  else current.unshift(report);
  safeWriteLocalArray(LS_REPORTS_KEY, current);
}

export async function removeReport(reportId: string): Promise<void> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await deleteReportAndAuditLogs(db, reportId);
    return;
  }

  if (activeBackend === 'memory') {
    memoryReports = memoryReports.filter((r) => r.id !== reportId);
    memoryAudit = memoryAudit.filter((a) => a.reportId !== reportId);
    return;
  }

  const reportsRead = safeReadLocalArray<WaterIssueReport>(LS_REPORTS_KEY, []);
  if (reportsRead.error) {
    throw new Error(reportsRead.error);
  }
  safeWriteLocalArray(
    LS_REPORTS_KEY,
    reportsRead.items.filter((r) => r.id !== reportId)
  );

  // Clean up orphaned audit entries referencing the deleted report
  const auditRead = safeReadLocalArray<ActionAuditEntry>(LS_AUDIT_KEY, []);
  if (!auditRead.error) {
    safeWriteLocalArray(
      LS_AUDIT_KEY,
      auditRead.items.filter((a) => a.reportId !== reportId)
    );
  }
}

export async function saveScenario(scenario: SavedScenario): Promise<void> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await putItemInStore(db, STORE_SCENARIOS, scenario);
    return;
  }

  if (activeBackend === 'memory') {
    const idx = memoryScenarios.findIndex((s) => s.id === scenario.id);
    if (idx >= 0) memoryScenarios[idx] = scenario;
    else memoryScenarios.unshift(scenario);
    return;
  }

  const read = safeReadLocalArray<SavedScenario>(LS_SCENARIOS_KEY, []);
  if (read.error) {
    throw new Error(read.error);
  }
  const current = read.items;
  const idx = current.findIndex((s) => s.id === scenario.id);
  if (idx >= 0) current[idx] = scenario;
  else current.unshift(scenario);
  safeWriteLocalArray(LS_SCENARIOS_KEY, current);
}

export async function removeScenario(scenarioId: string): Promise<void> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await deleteItemFromStore(db, STORE_SCENARIOS, scenarioId);
    return;
  }

  if (activeBackend === 'memory') {
    memoryScenarios = memoryScenarios.filter((s) => s.id !== scenarioId);
    return;
  }

  const read = safeReadLocalArray<SavedScenario>(LS_SCENARIOS_KEY, []);
  if (read.error) {
    throw new Error(read.error);
  }
  safeWriteLocalArray(
    LS_SCENARIOS_KEY,
    read.items.filter((s) => s.id !== scenarioId)
  );
}

export async function appendAuditEntry(entry: ActionAuditEntry): Promise<void> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await putItemInStore(db, STORE_AUDIT, entry);
    return;
  }

  if (activeBackend === 'memory') {
    memoryAudit.unshift(entry);
    memoryAudit = memoryAudit.slice(0, 100);
    return;
  }

  const read = safeReadLocalArray<ActionAuditEntry>(LS_AUDIT_KEY, []);
  if (read.error) {
    throw new Error(read.error);
  }
  const current = read.items;
  current.unshift(entry);
  safeWriteLocalArray(LS_AUDIT_KEY, current.slice(0, 100));
}

export async function resetDemoData(): Promise<HydrationResult> {
  if (activeBackend === 'indexeddb' && hasIndexedDB()) {
    const db = await openDatabase();
    await clearAndSeedStore(db, STORE_REPORTS, SEED_REPORTS);
    await clearAndSeedStore(db, STORE_SCENARIOS, SEED_SCENARIOS);
    await clearAndSeedStore(db, STORE_AUDIT, []);
    return {
      reports: [...SEED_REPORTS],
      scenarios: [...SEED_SCENARIOS],
      auditLogs: [],
      storageBackend: 'indexeddb',
      storageError: null,
    };
  }

  if (activeBackend === 'memory') {
    memoryReports = [...SEED_REPORTS];
    memoryScenarios = [...SEED_SCENARIOS];
    memoryAudit = [];
    return {
      reports: [...SEED_REPORTS],
      scenarios: [...SEED_SCENARIOS],
      auditLogs: [],
      storageBackend: 'memory',
      storageError: 'Using temporary in-memory storage; changes will be lost on reload.',
    };
  }

  safeWriteLocalArray(LS_REPORTS_KEY, SEED_REPORTS);
  safeWriteLocalArray(LS_SCENARIOS_KEY, SEED_SCENARIOS);
  safeWriteLocalArray(LS_AUDIT_KEY, []);
  return {
    reports: [...SEED_REPORTS],
    scenarios: [...SEED_SCENARIOS],
    auditLogs: [],
    storageBackend: 'localstorage',
    storageError: null,
  };
}
