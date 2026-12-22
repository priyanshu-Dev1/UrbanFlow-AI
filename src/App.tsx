import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Map as MapIcon,
  PlusCircle,
  BarChart3,
  CheckSquare,
  Menu,
  X,
  RotateCcw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  ActionAuditEntry,
  IssueStatus,
  NavSection,
  SavedScenario,
  WaterIssueReport,
} from './types/water';
import { applyStatusTransition, computeRiskMap } from './lib/analytics';
import {
  type StorageBackend,
  appendAuditEntry,
  hydrateDatabase,
  removeReport,
  removeScenario,
  resetDemoData,
  saveReport,
  saveScenario,
} from './lib/db';
import { SEED_WARDS } from './lib/seedData';
import { DashboardView } from './components/DashboardView';
import { CityRiskMap } from './components/CityRiskMap';
import { IssueReportForm } from './components/IssueReportForm';
import { AnalyticsView } from './components/AnalyticsView';
import { ActionCenterView } from './components/ActionCenterView';
import { ReportDetailModal } from './components/ReportDetailModal';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Command Dashboard', icon: LayoutDashboard },
  { id: 'map', label: 'City Risk Map', icon: MapIcon },
  { id: 'report', label: 'Report Issue', icon: PlusCircle },
  { id: 'analytics', label: 'Analytics & Sim', icon: BarChart3 },
  { id: 'actions', label: 'Action Center', icon: CheckSquare },
];

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Command Dashboard',
    subtitle: 'Representative demo dataset across Mumbai monsoon wards · Rule-based analytics',
  },
  map: {
    title: 'City Risk Map',
    subtitle: 'Interactive OpenStreetMap overlay distinguishing observed records, citizen reports, and simulated drills',
  },
  report: {
    title: 'Issue Reporting',
    subtitle: 'Browser-local submission stored on this device only (no server sync or Service Worker)',
  },
  analytics: {
    title: 'Analytics Engine',
    subtitle: 'What-if rainfall and drainage simulations compared against baseline ward conditions',
  },
  actions: {
    title: 'Action Center',
    subtitle: 'Separate Live/Reported Operational Priority Queue and Simulated Drill Queue with explainable scoring',
  },
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [reports, setReports] = useState<WaterIssueReport[]>([]);
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [auditLogs, setAuditLogs] = useState<ActionAuditEntry[]>([]);
  const [storageBackend, setStorageBackend] = useState<StorageBackend>('indexeddb');
  const [storageError, setStorageError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOffline] = useState(false);
  const isOffline = !browserOnline || simulateOffline;

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [focusedMapReportId, setFocusedMapReportId] = useState<string | null>(null);
  const [reportInitialCoords, setReportInitialCoords] = useState<[number, number] | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3800);
  }, []);

  const reportStorageFailure = useCallback(
    (err: unknown, fallbackLabel: string) => {
      const detail = err instanceof Error ? err.message : fallbackLabel;
      setStorageError(detail);
      showToast(detail);
    },
    [showToast]
  );

  // Hydrate from browser-local storage on load
  useEffect(() => {
    let active = true;
    hydrateDatabase()
      .then((result) => {
        if (!active) return;
        setReports(result.reports);
        setScenarios(result.scenarios);
        setAuditLogs(result.auditLogs);
        setStorageBackend(result.storageBackend);
        setStorageError(result.storageError);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setStorageError(
          err instanceof Error ? err.message : 'Failed to initialize browser storage.'
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Track real online/offline connectivity
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Close reset confirmation dialog with Escape
  useEffect(() => {
    if (!showResetConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowResetConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showResetConfirm]);

  const wardMap = useMemo(() => new Map(SEED_WARDS.map((w) => [w.id, w])), []);

  const riskMap = useMemo(() => computeRiskMap(reports, SEED_WARDS), [reports]);

  const pendingSyncCount = useMemo(
    () => reports.filter((r) => r.syncState === 'pending_sync').length,
    [reports]
  );

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? null,
    [reports, selectedReportId]
  );

  const navigateTo = useCallback((section: NavSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  }, []);

  const existingReportIds = useMemo(() => reports.map((r) => r.id), [reports]);

  const handleSubmitReport = useCallback(
    async (report: WaterIssueReport): Promise<boolean> => {
      try {
        await saveReport(report);
        setReports((prev) => [report, ...prev]);
        setReportInitialCoords(null);
        setFocusedMapReportId(report.id);
        setActiveSection('actions');
        showToast(
          report.syncState === 'pending_sync'
            ? `Report ${report.id} saved to local queue (no server upload).`
            : `Report ${report.id} saved to browser-local storage.`
        );
        return true;
      } catch (err) {
        reportStorageFailure(err, 'Could not save report to browser storage.');
        return false;
      }
    },
    [reportStorageFailure, showToast]
  );

  const handleUpdateStatus = useCallback(
    async (reportId: string, nextStatus: IssueStatus, note?: string, assignedCrew?: string) => {
      const { updatedReports, updatedReport, auditEntry } = applyStatusTransition(
        reports,
        reportId,
        nextStatus,
        new Date().toISOString(),
        note,
        assignedCrew
      );
      if (!updatedReport) return;

      try {
        await saveReport(updatedReport);
        setReports(updatedReports);

        if (auditEntry) {
          await appendAuditEntry(auditEntry);
          setAuditLogs((prev) => [auditEntry, ...prev]);
        }

        showToast(`${reportId} updated to ${nextStatus.replace('_', ' ')} (saved locally).`);
      } catch (err) {
        reportStorageFailure(err, `Could not update status for ${reportId}.`);
      }
    },
    [reportStorageFailure, reports, showToast]
  );

  const handleDeleteReport = useCallback(
    async (reportId: string): Promise<boolean> => {
      try {
        await removeReport(reportId);
        setReports((prev) => prev.filter((r) => r.id !== reportId));
        setAuditLogs((prev) => prev.filter((a) => a.reportId !== reportId));
        showToast(`Deleted report ${reportId} from browser storage.`);
        return true;
      } catch (err) {
        reportStorageFailure(err, `Could not delete report ${reportId}.`);
        return false;
      }
    },
    [reportStorageFailure, showToast]
  );

  const handleMarkQueueSavedLocally = useCallback(async () => {
    const pending = reports.filter((r) => r.syncState === 'pending_sync');
    if (pending.length === 0) return;

    try {
      const updatedMap = new Map<string, WaterIssueReport>();
      for (const r of pending) {
        const updated: WaterIssueReport = {
          ...r,
          syncState: 'local_saved',
          updatedAt: new Date().toISOString(),
        };
        await saveReport(updated);
        updatedMap.set(r.id, updated);
      }
      setReports((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
      showToast(
        `Marked ${pending.length} report${pending.length === 1 ? '' : 's'} as locally saved (no server sync).`
      );
    } catch (err) {
      reportStorageFailure(err, 'Could not update local queue flags.');
    }
  }, [reportStorageFailure, reports, showToast]);

  const handleSaveScenario = useCallback(
    async (scenario: SavedScenario): Promise<boolean> => {
      try {
        await saveScenario(scenario);
        setScenarios((prev) => [scenario, ...prev]);
        showToast(`Saved scenario "${scenario.name}" locally.`);
        return true;
      } catch (err) {
        reportStorageFailure(err, 'Could not save scenario.');
        return false;
      }
    },
    [reportStorageFailure, showToast]
  );

  const handleDeleteScenario = useCallback(
    async (scenarioId: string): Promise<boolean> => {
      try {
        await removeScenario(scenarioId);
        setScenarios((prev) => prev.filter((s) => s.id !== scenarioId));
        showToast('Removed saved scenario from browser storage.');
        return true;
      } catch (err) {
        reportStorageFailure(err, 'Could not delete scenario.');
        return false;
      }
    },
    [reportStorageFailure, showToast]
  );

  const handleConfirmReset = useCallback(async () => {
    try {
      const fresh = await resetDemoData();
      setReports(fresh.reports);
      setScenarios(fresh.scenarios);
      setAuditLogs(fresh.auditLogs);
      setStorageBackend(fresh.storageBackend);
      setStorageError(fresh.storageError);
      setShowResetConfirm(false);
      showToast('Demo dataset restored in browser-local storage.');
    } catch (err) {
      reportStorageFailure(err, 'Could not reset demo dataset.');
    }
  }, [reportStorageFailure, showToast]);

  const handleViewOnMap = useCallback((report: WaterIssueReport) => {
    setFocusedMapReportId(report.id);
    setActiveSection('map');
  }, []);

  const handleCreateReportAt = useCallback((lat: number, lng: number) => {
    setReportInitialCoords([lat, lng]);
    setActiveSection('report');
  }, []);

  const currentMeta = SECTION_META[activeSection];

  return (
    <div className="flex min-h-screen bg-[#0B1117] text-[#F1F5F9]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-sky-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-[#223044] bg-[#0D141D] lg:flex">
        <div className="border-b border-[#223044] px-5 py-5">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-left focus:outline-none"
          >
            <span className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap">
              UrbanFlow AI
            </span>
          </button>
          <p className="mt-1 text-[11px] text-slate-400">Smart Urban Water Intelligence</p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#162232] text-sky-300'
                    : 'text-slate-400 hover:bg-[#131D2A] hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#223044] p-4 text-xs">
          <div className="space-y-1">
            <p className="font-medium text-slate-300">Browser-Local Storage</p>
            <p className="text-[11px] text-slate-400">
              {storageBackend === 'indexeddb'
                ? 'IndexedDB (this device only)'
                : storageBackend === 'localstorage'
                ? 'LocalStorage fallback (this device)'
                : 'In-memory only (not persisted)'}
              {pendingSyncCount > 0 ? ` · ${pendingSyncCount} local queue` : ''}
            </p>
            <p className="text-[10px] text-slate-500">No backend server sync configured</p>
          </div>

          <button
            type="button"
            onClick={() => setSimulateOffline((v) => !v)}
            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-medium transition-colors ${
              simulateOffline
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-[#223044] bg-[#0B1117] text-slate-300 hover:bg-[#16202E]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {isOffline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5 text-emerald-400" />}
              <span>{simulateOffline ? 'Queue Sim: On' : 'Simulate Disconnect'}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-slate-400 transition-colors hover:bg-[#16202E] hover:text-slate-200"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Demo Dataset</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileNavOpen(false)} />
          <div className="relative flex h-full w-72 flex-col border-r border-[#223044] bg-[#0D141D]">
            <div className="flex items-center justify-between border-b border-[#223044] px-5 py-4">
              <span className="font-display text-base font-bold text-slate-100">UrbanFlow AI</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#16202E] hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-[#162232] text-sky-300' : 'text-slate-300 hover:bg-[#131D2A]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="space-y-2 border-t border-[#223044] p-4">
              <button
                type="button"
                onClick={() => setSimulateOffline((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-xs text-slate-200"
              >
                {isOffline ? <WifiOff className="h-3.5 w-3.5 text-amber-400" /> : <Wifi className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{simulateOffline ? 'Exit Queue Simulation' : 'Simulate Disconnect'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setShowResetConfirm(true);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo Dataset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb/Title — Single Primary Action */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#223044] bg-[#0B1117]/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#223044] text-slate-300 hover:bg-[#16202E] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
                {currentMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isOffline && (
              <span className="hidden items-center gap-1.5 text-xs font-medium text-amber-400 sm:inline-flex whitespace-nowrap">
                <WifiOff className="h-3.5 w-3.5" />
                <span>Disconnected (Local Queue)</span>
              </span>
            )}
            {activeSection !== 'report' && (
              <button
                type="button"
                onClick={() => {
                  setReportInitialCoords(null);
                  navigateTo('report');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-500 sm:px-4"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Report<span className="hidden sm:inline"> Issue</span></span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8"
        >
          {storageError && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
            >
              <span>
                <strong>Storage notice:</strong> {storageError}
              </span>
              <button
                type="button"
                onClick={() => setStorageError(null)}
                className="rounded-md border border-amber-500/30 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-500/20"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-28 rounded-xl border border-[#223044] bg-[#111822]" />
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="h-72 rounded-xl border border-[#223044] bg-[#111822] lg:col-span-7" />
                <div className="h-72 rounded-xl border border-[#223044] bg-[#111822] lg:col-span-5" />
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  wards={SEED_WARDS}
                  reports={reports}
                  riskMap={riskMap}
                  onSelectReport={(r) => setSelectedReportId(r.id)}
                  onNavigate={navigateTo}
                />
              )}

              {activeSection === 'map' && (
                <CityRiskMap
                  wards={SEED_WARDS}
                  reports={reports}
                  riskMap={riskMap}
                  focusedReportId={focusedMapReportId}
                  onSelectReport={(r) => setSelectedReportId(r.id)}
                  onCreateReportAt={handleCreateReportAt}
                />
              )}

              {activeSection === 'report' && (
                <IssueReportForm
                  wards={SEED_WARDS}
                  existingReportIds={existingReportIds}
                  initialCoords={reportInitialCoords}
                  isOffline={isOffline}
                  onSubmitReport={handleSubmitReport}
                  onCancel={() => navigateTo('dashboard')}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsView
                  wards={SEED_WARDS}
                  reports={reports}
                  scenarios={scenarios}
                  onSaveScenario={handleSaveScenario}
                  onDeleteScenario={handleDeleteScenario}
                />
              )}

              {activeSection === 'actions' && (
                <ActionCenterView
                  wards={SEED_WARDS}
                  reports={reports}
                  riskMap={riskMap}
                  auditLogs={auditLogs}
                  isOffline={isOffline}
                  onUpdateStatus={handleUpdateStatus}
                  onSelectReport={(r) => setSelectedReportId(r.id)}
                  onSyncPending={handleMarkQueueSavedLocally}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Transparency Footer */}
        <footer className="border-t border-[#1A2433] px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <span>
              UrbanFlow AI · Rule-based heuristic water risk demo (no live sensors, server sync, or Service Worker offline caching).
            </span>
            <span>All data is browser-local and illustrative.</span>
          </div>
        </footer>
      </div>

      {/* Report Detail Drawer */}
      <ReportDetailModal
        report={selectedReport}
        ward={selectedReport ? wardMap.get(selectedReport.wardId) : undefined}
        assessment={selectedReport ? riskMap.get(selectedReport.id) ?? null : null}
        onClose={() => setSelectedReportId(null)}
        onUpdateStatus={handleUpdateStatus}
        onDelete={handleDeleteReport}
        onViewOnMap={handleViewOnMap}
      />

      {/* Reset Demo Data Confirmation Dialog */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#223044] bg-[#111822] p-6">
            <h2 id="reset-dialog-title" className="text-base font-semibold text-slate-100">
              Reset Demo Dataset?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              This will replace any reports, status updates, and saved simulation scenarios in browser-local storage (
              {storageBackend === 'indexeddb'
                ? 'IndexedDB'
                : storageBackend === 'localstorage'
                ? 'LocalStorage'
                : 'in-memory'}
              ) with the initial UrbanFlow AI demo dataset.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-[#16202E]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#2C3E57] bg-[#142030] px-4 py-2.5 text-xs font-medium text-slate-100 shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
