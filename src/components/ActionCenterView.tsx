import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, RefreshCw, Search } from 'lucide-react';
import type {
  ActionAuditEntry,
  DataSourceType,
  IssueStatus,
  RiskAssessment,
  RiskTier,
  WaterIssueReport,
  WaterWard,
} from '../types/water';
import {
  CATEGORY_LABELS,
  DATA_QUALITY_LABELS,
  RISK_TIER_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
  computeCityMetrics,
  computeFilteredStatusCounts,
  filterAndPartitionReports,
  generateReportsCsv,
} from '../lib/analytics';
import {
  downloadTextFile,
  formatShortTimestamp,
  getDataQualityTextColor,
  getRiskTextColor,
  getSourceTextColor,
  getStatusTextColor,
} from './format';

interface ActionCenterViewProps {
  wards: WaterWard[];
  reports: WaterIssueReport[];
  riskMap: Map<string, RiskAssessment>;
  auditLogs: ActionAuditEntry[];
  isOffline: boolean;
  onUpdateStatus: (reportId: string, nextStatus: IssueStatus, note?: string, assignedCrew?: string) => void;
  onSelectReport: (report: WaterIssueReport) => void;
  onSyncPending: () => Promise<void>;
}

const STATUS_FILTERS: Array<'all' | IssueStatus> = ['all', 'reported', 'verified', 'in_progress', 'resolved'];

export function ActionCenterView({
  wards,
  reports,
  riskMap,
  auditLogs,
  isOffline,
  onUpdateStatus,
  onSelectReport,
  onSyncPending,
}: ActionCenterViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all');
  const [tierFilter, setTierFilter] = useState<'all' | RiskTier>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | DataSourceType>('all');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const wardMap = useMemo(() => new Map(wards.map((w) => [w.id, w])), [wards]);
  const metrics = useMemo(() => computeCityMetrics(reports, riskMap), [reports, riskMap]);

  const filteredStatusCounts = useMemo(
    () =>
      computeFilteredStatusCounts(reports, riskMap, wards, {
        tierFilter,
        sourceFilter,
        wardFilter,
        searchQuery,
      }),
    [reports, riskMap, wards, tierFilter, sourceFilter, wardFilter, searchQuery]
  );

  const partitioned = useMemo(
    () =>
      filterAndPartitionReports(reports, riskMap, wards, {
        statusFilter,
        tierFilter,
        sourceFilter,
        wardFilter,
        searchQuery,
      }),
    [reports, riskMap, wards, statusFilter, tierFilter, sourceFilter, wardFilter, searchQuery]
  );

  const handleExportCsv = () => {
    const csv = generateReportsCsv(partitioned.allFiltered, wards, riskMap);
    downloadTextFile('urbanflow-priority-queue.csv', csv, 'text/csv;charset=utf-8;');
  };

  const handleExportJson = () => {
    const payload = partitioned.allFiltered.map((r) => {
      const risk = riskMap.get(r.id);
      const isSimulated = r.source === 'simulated_drill';
      const normalizedSyncState = r.syncState === 'pending_sync' ? 'pending_sync' : 'local_saved';
      const storageState = r.syncState === 'pending_sync' ? 'local_queue' : 'local_saved';
      return {
        ...r,
        syncState: normalizedSyncState,
        storageState,
        ward: wardMap.get(r.wardId)?.name ?? r.wardId,
        provenanceLabel: SOURCE_LABELS[r.source],
        workflowStatusLabel: STATUS_LABELS[r.status],
        isSimulated,
        queuePartition:
          r.status === 'resolved' ? 'resolved' : isSimulated ? 'simulated' : 'operational',
        assessment: risk,
      };
    });
    downloadTextFile('urbanflow-priority-queue.json', JSON.stringify(payload, null, 2), 'application/json');
  };

  const renderQueueRow = (report: WaterIssueReport, rankNumber: number | null) => {
    const risk = riskMap.get(report.id);
    const ward = wardMap.get(report.wardId);
    const isExpanded = expandedId === report.id;
    const isSimulated = report.source === 'simulated_drill';

    return (
      <li key={report.id} className="px-5 py-4 transition-colors hover:bg-[#141D29]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <div className="w-12 shrink-0 text-right">
              <p
                className={`font-mono text-2xl font-semibold tabular-nums leading-none ${
                  risk ? getRiskTextColor(risk.tier) : 'text-slate-300'
                }`}
              >
                {risk?.score ?? '—'}
              </p>
              <p className="mt-1 text-[10px] font-medium text-slate-400">
                {risk ? RISK_TIER_LABELS[risk.tier] : ''}
              </p>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                {rankNumber !== null && (
                  <span className="font-mono tabular-nums text-slate-500">#{rankNumber}</span>
                )}
                <span className="font-mono tabular-nums">{report.id}</span>
                <span aria-hidden="true">·</span>
                <span>{ward ? `Ward ${ward.code} (${ward.name})` : report.wardId}</span>
                <span aria-hidden="true">·</span>
                <span>{CATEGORY_LABELS[report.category]}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${getSourceTextColor(report.source)}`}>
                  Source: {isSimulated ? 'Simulated' : SOURCE_LABELS[report.source]}
                </span>
                <span aria-hidden="true">·</span>
                <span className={getStatusTextColor(report.status)}>
                  Status: {STATUS_LABELS[report.status]}
                </span>
                {report.syncState === 'pending_sync' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-400">Local queue (no server sync)</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => onSelectReport(report)}
                className="mt-1 text-left text-sm font-semibold text-slate-100 hover:text-sky-300"
              >
                {report.title}
              </button>
              {risk && (
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  <span className={`font-medium ${isSimulated ? 'text-amber-300' : 'text-sky-400'}`}>
                    {isSimulated ? 'Plan Review: ' : 'Recommendation: '}
                  </span>
                  {risk.recommendedAction}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
            <div className="mr-1 text-right text-[11px]">
              <p
                className={`font-mono font-medium tabular-nums ${
                  risk ? getDataQualityTextColor(risk.dataQuality.level) : 'text-slate-400'
                }`}
              >
                {risk ? `${risk.dataQuality.score}% quality` : ''}
              </p>
              <p className="text-slate-500">
                {risk ? (isSimulated ? `Drill target ${risk.targetSlaHours}h` : `SLA ${risk.targetSlaHours}h`) : ''}
              </p>
            </div>

            <select
              value={report.status}
              onChange={(e) => onUpdateStatus(report.id, e.target.value as IssueStatus)}
              aria-label={`Change status for ${report.title}`}
              className={`rounded-lg border border-[#223044] bg-[#0B1117] px-2.5 py-1.5 text-xs font-medium focus:border-sky-500 focus:outline-none ${getStatusTextColor(
                report.status
              )}`}
            >
              <option value="reported">Reported</option>
              <option value="verified">Verified</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>

            <button
              type="button"
              onClick={() => setExpandedId(isExpanded ? null : report.id)}
              aria-expanded={isExpanded}
              aria-label={`Explain risk score for ${report.title}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#223044] px-2.5 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:bg-[#1B2636]"
            >
              <span>Why?</span>
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Expanded Exact Risk Score Explanation */}
        {isExpanded && risk && (
          <div className="mt-4 space-y-4 border-t border-[#1E2B3C] pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-[#0B1117] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-300">Exact Score Calculation</span>
              <span className="font-mono font-semibold tabular-nums text-sky-300">
                {risk.formulaSummary}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-slate-200">Contributing Factors</p>
                <div className="mt-2 space-y-2.5">
                  {risk.factors.map((f) => (
                    <div key={f.label} className="text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          {f.label}
                          {f.isFallback && (
                            <span className="ml-1.5 text-[10px] text-amber-400">
                              (fallback used)
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-slate-200">
                          +{f.points} / {f.maxPoints}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{f.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-200">
                  Provenance & Data Quality · {DATA_QUALITY_LABELS[risk.dataQuality.level]} (
                  {risk.dataQuality.score}%)
                </p>
                <p className="mt-1.5 text-xs text-slate-300">{risk.dataQuality.provenanceSummary}</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-400">
                  {risk.rationale.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
                {risk.dataQuality.missingFields.length > 0 && (
                  <p className="mt-2.5 text-[11px] leading-relaxed text-amber-400">
                    Missing / unreliable evidence: {risk.dataQuality.missingFields.join(', ')}.
                  </p>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-500">{risk.modelDisclaimer}</p>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <section className="rounded-xl border border-[#223044] bg-[#111822] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search queue or action..."
                aria-label="Search action center queue"
                className="w-52 rounded-lg border border-[#223044] bg-[#0B1117] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              aria-label="Filter queue by ward"
              className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All Wards</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as 'all' | RiskTier)}
              aria-label="Filter queue by risk tier"
              className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All Risk Tiers</option>
              {(['critical', 'high', 'moderate', 'low'] as RiskTier[]).map((t) => (
                <option key={t} value={t}>
                  {RISK_TIER_LABELS[t]}
                </option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'all' | DataSourceType)}
              aria-label="Filter queue by data source"
              className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All Sources</option>
              <option value="field_observation">Observed</option>
              <option value="citizen_report">Citizen Report</option>
              <option value="simulated_drill">Simulated</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.pendingSyncCount > 0 && (
              <button
                type="button"
                disabled={isOffline}
                onClick={onSyncPending}
                title="Clears the local-queue flag in browser storage only — no server sync exists."
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 whitespace-nowrap transition-colors hover:bg-amber-500/20 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Mark Locally Saved ({metrics.pendingSyncCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-[#16202E]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV ({partitioned.allFiltered.length})</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:bg-[#16202E]"
            >
              JSON
            </button>
          </div>
        </div>

        {/* Status segmented tabs reflecting selected source/ward/tier/search filters */}
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2B3C] pt-3"
        >
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter queue by status">
            {STATUS_FILTERS.map((st) => {
              const count = filteredStatusCounts[st];
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-[#1D2A3C] text-slate-100'
                      : 'text-slate-400 hover:bg-[#16202E] hover:text-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All' : STATUS_LABELS[st]}{' '}
                  <span className="ml-1 font-mono tabular-nums text-slate-500">{count}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">
            Showing {partitioned.operational.length} operational · {partitioned.simulated.length}{' '}
            simulated · {partitioned.resolved.length} resolved
          </p>
        </div>
      </section>

      {/* Live/Reported Operational Priority Queue (strictly excludes simulated drills & resolved) */}
      {statusFilter !== 'resolved' && sourceFilter !== 'simulated_drill' && (
        <section
          aria-label="Live/Reported operational priority queue"
          className="overflow-hidden rounded-xl border border-[#223044] bg-[#111822]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#223044] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Live/Reported Operational Priority Queue ({partitioned.operational.length})
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Observed &amp; Citizen Report entries only · Simulated drills isolated below
              </p>
            </div>
            <span className="text-xs text-slate-400">
              Sorted strictly by risk score descending
            </span>
          </div>

          {partitioned.operational.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              No operational incidents match the selected filters.
            </div>
          ) : (
            <ul className="divide-y divide-[#1E2B3C]" data-testid="operational-priority-list">
              {partitioned.operational.map((report, index) => renderQueueRow(report, index + 1))}
            </ul>
          )}
        </section>
      )}

      {/* Simulated Drill Queue (strictly separated from operational dispatch) */}
      {statusFilter !== 'resolved' &&
        sourceFilter !== 'field_observation' &&
        sourceFilter !== 'citizen_report' && (
          <section
            aria-label="Simulated drill queue"
            className="overflow-hidden rounded-xl border border-amber-500/30 bg-[#111822]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 bg-[#14171D] px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-amber-200">
                  Simulated Drill Queue ({partitioned.simulated.length})
                </h2>
                <p className="mt-0.5 text-[11px] text-amber-400/90">
                  Synthetic scenarios for emergency response plan review only — no physical crew dispatch
                </p>
              </div>
              <span className="text-xs text-slate-400">
                Sorted strictly by risk score descending
              </span>
            </div>

            {partitioned.simulated.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-400">
                No simulated drill scenarios match the selected filters.
              </div>
            ) : (
              <ul className="divide-y divide-[#1E2B3C]" data-testid="simulated-drill-list">
                {partitioned.simulated.map((report, index) => renderQueueRow(report, index + 1))}
              </ul>
            )}
          </section>
        )}

      {/* Separated Resolved Incidents Section */}
      {(statusFilter === 'resolved' || partitioned.resolved.length > 0) && (
        <section
          aria-label="Resolved incidents archive"
          className="overflow-hidden rounded-xl border border-[#223044] bg-[#111822]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#223044] bg-[#0D141D] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-200">
              Resolved Incidents ({partitioned.resolved.length})
            </h2>
            <span className="text-xs text-slate-400">
              Excluded from active priority ranking · Residual watch scores only
            </span>
          </div>

          {partitioned.resolved.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              No resolved incidents match the selected filters.
            </div>
          ) : (
            <ul className="divide-y divide-[#1E2B3C]" data-testid="resolved-archive-list">
              {partitioned.resolved.map((report) => renderQueueRow(report, null))}
            </ul>
          )}
        </section>
      )}

      {/* Action Audit Log */}
      {auditLogs.length > 0 && (
        <section className="rounded-xl border border-[#223044] bg-[#111822] p-5">
          <h2 className="text-sm font-semibold text-slate-100">Recent Status Audit Trail</h2>
          <ul className="mt-3 divide-y divide-[#1E2B3C] text-xs">
            {auditLogs.slice(0, 8).map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="text-slate-300">
                  <span className="font-mono text-slate-400">{entry.reportId}</span>
                  <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                  <span>
                    {STATUS_LABELS[entry.previousStatus]} →{' '}
                    <span className="font-medium text-sky-300">{STATUS_LABELS[entry.nextStatus]}</span>
                  </span>
                  {entry.note && <span className="ml-2 text-slate-400">— {entry.note}</span>}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {formatShortTimestamp(entry.timestamp)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
