import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendAuditEntry,
  hydrateDatabase,
  removeReport,
  resetDbConnectionForTests,
  resetDemoData,
  saveReport,
} from './db';
import {
  applyStatusTransition,
  computeRiskMap,
  filterAndPartitionReports,
} from './analytics';
import { SEED_WARDS } from './seedData';
import type { WaterIssueReport } from '../types/water';

// Minimal in-memory Storage shim for testing db.ts fallback persistence round-trip in Node
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

test('persistence round-trip preserves newly created report, status change, and descending order on reload', async () => {
  const originalLS = (globalThis as { localStorage?: unknown }).localStorage;
  const originalWindow = (globalThis as { window?: unknown }).window;
  const mem = new MemoryStorage();

  // Force localStorage fallback path cleanly inside Node (no indexedDB global)
  (globalThis as { localStorage: unknown }).localStorage = mem;
  (globalThis as { window: unknown }).window = {};

  try {
    const initial = await hydrateDatabase();
    assert.ok(initial.reports.length >= 12);
    assert.equal(initial.storageBackend, 'localstorage');

    // Create a brand new critical operational incident and an even higher-risk simulated drill
    const newReport: WaterIssueReport = {
      id: 'UF-9901',
      title: 'Kurla critical pump outage',
      wardId: 'w-lward',
      category: 'pump_failure',
      status: 'reported',
      source: 'field_observation',
      waterDepthCm: 58,
      latitude: 19.073,
      longitude: 72.883,
      addressNote: 'Kurla Outfall Pump House',
      description: 'Total outage with water rising rapidly across arterial road.',
      photoDataUrl: 'data:image/jpeg;base64,test',
      reportedBy: 'Test Patrol',
      createdAt: '2026-07-20T09:00:00.000Z',
      updatedAt: '2026-07-20T09:00:00.000Z',
      rainfallAtReportMmHr: 120,
      drainBlockedPct: 95,
      syncState: 'pending_sync',
    };
    const newDrill: WaterIssueReport = {
      ...newReport,
      id: 'UF-9902-SIM',
      title: 'Simulated cloudburst pump outage drill',
      source: 'simulated_drill',
      syncState: 'local_saved',
    };
    await saveReport(newReport);
    await saveReport(newDrill);

    // Simulate reload
    const afterCreate = await hydrateDatabase();
    assert.equal(afterCreate.reports.length, initial.reports.length + 2);
    const createdFound = afterCreate.reports.find((r) => r.id === 'UF-9901');
    assert.ok(createdFound);
    assert.equal(createdFound.syncState, 'pending_sync');

    // Confirm operational queue places UF-9901 at top and keeps UF-9902-SIM isolated
    const riskMap = computeRiskMap(afterCreate.reports, SEED_WARDS);
    const partitioned = filterAndPartitionReports(afterCreate.reports, riskMap, SEED_WARDS, {
      statusFilter: 'all',
      tierFilter: 'all',
      sourceFilter: 'all',
      wardFilter: 'all',
      searchQuery: '',
    });
    assert.equal(partitioned.operational[0].id, 'UF-9901');
    assert.ok(!partitioned.operational.some((r) => r.id === 'UF-9902-SIM'));
    assert.equal(partitioned.simulated[0].id, 'UF-9902-SIM');

    // Transition UF-9901 to resolved and persist audit entry
    const { updatedReport, auditEntry } = applyStatusTransition(
      afterCreate.reports,
      'UF-9901',
      'resolved',
      '2026-07-20T10:00:00.000Z',
      'Generator restored'
    );
    assert.ok(updatedReport && auditEntry);
    await saveReport(updatedReport);
    await appendAuditEntry(auditEntry);

    // Simulate second reload
    const afterResolve = await hydrateDatabase();
    assert.equal(afterResolve.reports.find((r) => r.id === 'UF-9901')?.status, 'resolved');
    assert.equal(afterResolve.auditLogs.length, 1);
    assert.equal(afterResolve.auditLogs[0].reportId, 'UF-9901');

    // Delete reports and verify reload + orphaned audit log cleanup
    await removeReport('UF-9901');
    await removeReport('UF-9902-SIM');
    const afterDelete = await hydrateDatabase();
    assert.ok(!afterDelete.reports.some((r) => r.id === 'UF-9901'));
    assert.ok(!afterDelete.reports.some((r) => r.id === 'UF-9902-SIM'));
    assert.equal(afterDelete.auditLogs.filter((a) => a.reportId === 'UF-9901').length, 0);

    // Reset restores baseline cleanly
    const afterReset = await resetDemoData();
    assert.equal(afterReset.reports.length, initial.reports.length);
    assert.equal(afterReset.auditLogs.length, 0);
  } finally {
    resetDbConnectionForTests();
    if (originalLS === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = originalLS;
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = originalWindow;
    }
  }
});

test('db falls back to localStorage cleanly when IndexedDB open throws and surfaces error', async () => {
  const originalLS = (globalThis as { localStorage?: unknown }).localStorage;
  const originalWindow = (globalThis as { window?: unknown }).window;
  const mem = new MemoryStorage();
  let openAttempts = 0;

  (globalThis as { localStorage: unknown }).localStorage = mem;
  (globalThis as { window: unknown }).window = {
    indexedDB: {
      open: () => {
        openAttempts += 1;
        throw new Error('Blocked by browser privacy policy');
      },
    },
  };

  try {
    resetDbConnectionForTests();
    const hydrated = await hydrateDatabase();
    assert.equal(hydrated.storageBackend, 'localstorage');
    assert.ok(hydrated.storageError && hydrated.storageError.includes('localStorage fallback'));
    assert.equal(openAttempts, 1);

    // Subsequent writes MUST stay on localStorage without retrying broken IndexedDB
    const testReport: WaterIssueReport = {
      ...hydrated.reports[0],
      id: 'UF-FB-1',
      title: 'Fallback persistence report',
    };
    await saveReport(testReport);
    assert.equal(openAttempts, 1);

    const savedRaw = mem.getItem('urbanflow_reports_v1');
    assert.ok(savedRaw && savedRaw.includes('UF-FB-1'));
  } finally {
    resetDbConnectionForTests();
    if (originalLS === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = originalLS;
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = originalWindow;
    }
  }
});

test('db surfaces corrupt JSON and QuotaExceededError cleanly and falls back to memory when storage is absent', async () => {
  const originalLS = (globalThis as { localStorage?: unknown }).localStorage;
  const originalWindow = (globalThis as { window?: unknown }).window;

  // 1. Corrupt localStorage JSON
  const corrupt = new MemoryStorage();
  corrupt.setItem('urbanflow_reports_v1', '{not valid json');
  (globalThis as { localStorage: unknown }).localStorage = corrupt;
  (globalThis as { window: unknown }).window = {};

  try {
    resetDbConnectionForTests();
    const hydrated = await hydrateDatabase();
    assert.equal(hydrated.storageBackend, 'localstorage');
    assert.ok(hydrated.storageError && hydrated.storageError.includes('Could not read'));

    // 2. QuotaExceededError on saveReport
    const quotaStorage = {
      getItem: (k: string) => corrupt.getItem(k),
      setItem: () => {
        const err = new Error('Storage full');
        err.name = 'QuotaExceededError';
        throw err;
      },
      removeItem: () => {},
      clear: () => {},
    };
    (globalThis as { localStorage: unknown }).localStorage = quotaStorage;
    await assert.rejects(
      () => saveReport({ ...hydrated.reports[0], id: 'UF-QUOTA' }),
      /quota exceeded/i
    );

    // 3. No IndexedDB and no localStorage -> memory fallback with warning
    delete (globalThis as { localStorage?: unknown }).localStorage;
    resetDbConnectionForTests();
    const memHydrated = await hydrateDatabase();
    assert.equal(memHydrated.storageBackend, 'memory');
    assert.ok(memHydrated.storageError && memHydrated.storageError.includes('in-memory'));
    await saveReport({ ...memHydrated.reports[0], id: 'UF-MEM-1' });
  } finally {
    resetDbConnectionForTests();
    if (originalLS === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = originalLS;
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = originalWindow;
    }
  }
});
