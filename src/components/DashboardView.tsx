import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  ComposedChart,
} from 'recharts';
import { MeasuredChartBox } from './MeasuredChartBox';
import { ArrowRight, Search } from 'lucide-react';
import type {
  DataSourceType,
  NavSection,
  RiskAssessment,
  WaterIssueReport,
  WaterWard,
} from '../types/water';
import {
  BASELINE_SIMULATION,
  CATEGORY_LABELS,
  RISK_TIER_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
  computeCityMetrics,
  runCitySimulation,
  sortReportsByRiskDescending,
} from '../lib/analytics';
import { SEED_RAINFALL_TREND } from '../lib/seedData';
import {
  formatShortTimestamp,
  getDataQualityTextColor,
  getRiskTextColor,
  getSourceTextColor,
  getStatusTextColor,
} from './format';

interface DashboardViewProps {
  wards: WaterWard[];
  reports: WaterIssueReport[];
  riskMap: Map<string, RiskAssessment>;
  onSelectReport: (report: WaterIssueReport) => void;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  wards,
  reports,
  riskMap,
  onSelectReport,
  onNavigate,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | DataSourceType>('all');

  const wardMap = useMemo(() => new Map(wards.map((w) => [w.id, w])), [wards]);

  const metrics = useMemo(() => computeCityMetrics(reports, riskMap), [reports, riskMap]);

  const wardChartData = useMemo(() => {
    const sim = runCitySimulation(wards, reports, BASELINE_SIMULATION);
    return sim.wardResults.map((w) => ({
      ward: w.wardCode,
      name: w.wardName,
      risk: w.baselineRisk,
      activeReports: w.activeReportCount,
    }));
  }, [wards, reports]);

  const topPriorityReports = useMemo(() => {
    return sortReportsByRiskDescending(
      reports.filter((r) => r.status !== 'resolved' && r.source !== 'simulated_drill'),
      riskMap
    ).slice(0, 4);
  }, [reports, riskMap]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (sourceFilter !== 'all' && r.source !== sourceFilter) return false;
      if (!q) return true;
      const ward = wardMap.get(r.wardId);
      return (
        r.title.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        CATEGORY_LABELS[r.category].toLowerCase().includes(q) ||
        (ward?.name.toLowerCase().includes(q) ?? false) ||
        (ward?.code.toLowerCase().includes(q) ?? false)
      );
    });
  }, [reports, searchQuery, sourceFilter, wardMap]);

  return (
    <div className="space-y-8">
      {/* KPI Overview Row (flat hairline-divided strip, single elevation) */}
      <section aria-label="City summary metrics">
        <div className="grid grid-cols-2 divide-y divide-[#223044] overflow-hidden rounded-xl border border-[#223044] bg-[#111822] sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-400">Total Reports</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-100">
              {metrics.total}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {metrics.quality.observedCount} obs · {metrics.quality.citizenCount} citizen · {metrics.quality.simulatedCount} sim
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-400">Operational Active</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-amber-400">
              {metrics.operationalActiveCount}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {metrics.pendingSyncCount > 0
                ? `${metrics.pendingSyncCount} in local queue · ${metrics.simulatedActiveCount} sim`
                : `${metrics.simulatedActiveCount} simulated ${metrics.simulatedActiveCount === 1 ? 'drill' : 'drills'} separate`}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-400">High / Critical Risk</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-red-400">
              {metrics.criticalOrHighOperationalActive}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Operational 55+ · {metrics.criticalOrHighSimulatedActive} sim
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-400">Resolved Cases</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-emerald-400">
              {metrics.resolvedCount}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {metrics.operationalTotalCount > 0
                ? `${Math.round((metrics.operationalResolvedCount / metrics.operationalTotalCount) * 100)}% operational cleared`
                : '0%'}
            </p>
          </div>
          <div className="col-span-2 p-5 sm:col-span-1">
            <p className="text-xs font-medium text-slate-400">Data Quality Index</p>
            <p
              data-testid="dashboard-op-quality"
              className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${getDataQualityTextColor(metrics.quality.operationalLevel)}`}
            >
              {metrics.quality.operationalAvgScore}%
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Operational only · {metrics.quality.operationalMissingDepthCount} missing depth
              {metrics.quality.simulatedCount > 0 ? ` · Drills ${metrics.quality.simulatedAvgScore}%` : ''}
            </p>
          </div>
        </div>
      </section>

      {/* Main Analytics Split: Ward Risk Bar Chart + Priority Queue */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#223044] bg-[#111822] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Ward Baseline Risk Index</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Composite score (0–100) from drainage capacity, flood history, and active reports
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 whitespace-nowrap transition-colors hover:text-sky-300"
            >
              <span>Run What-if Simulation</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <MeasuredChartBox height={256} className="mt-5 h-64 min-h-[256px]">
            <BarChart data={wardChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#1E2B3C" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="ward"
                tick={{ fill: '#94A3B8', fontSize: 12 }}
                axisLine={{ stroke: '#223044' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#94A3B8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
                contentStyle={{
                  backgroundColor: '#0F1620',
                  borderColor: '#223044',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#F1F5F9',
                }}
                formatter={(value: unknown, _name: unknown, item: { payload?: { name?: string; activeReports?: number } }) => [
                  `${value}/100 (${item?.payload?.activeReports ?? 0} active operational)`,
                  item?.payload?.name ?? 'Risk Score',
                ]}
              />
              <Bar dataKey="risk" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={42} />
            </BarChart>
          </MeasuredChartBox>
        </div>

        <div className="min-w-0 rounded-xl border border-[#223044] bg-[#111822] p-5 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Operational Priority Queue</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Active Observed &amp; Citizen Reports only · {metrics.simulatedActiveCount} simulated drills separated
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('actions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 whitespace-nowrap transition-colors hover:text-sky-300"
            >
              <span>Open Action Center</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {topPriorityReports.length === 0 ? (
            <div className="mt-8 text-center text-sm text-slate-400">
              No active operational incidents logged.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#1E2B3C]">
              {topPriorityReports.map((report) => {
                const risk = riskMap.get(report.id);
                const ward = wardMap.get(report.wardId);
                return (
                  <li key={report.id}>
                    <button
                      type="button"
                      onClick={() => onSelectReport(report)}
                      className="flex w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:bg-[#16202E]/60 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">{report.title}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {ward ? `Ward ${ward.code}` : report.wardId}
                          <span aria-hidden="true"> · </span>
                          {CATEGORY_LABELS[report.category]}
                          <span aria-hidden="true"> · </span>
                          <span className={`whitespace-nowrap ${getSourceTextColor(report.source)}`}>
                            Source: {SOURCE_LABELS[report.source]}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className={`whitespace-nowrap ${getStatusTextColor(report.status)}`}>
                            Status: {STATUS_LABELS[report.status]}
                          </span>
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={`font-mono text-base font-semibold tabular-nums ${
                            risk ? getRiskTextColor(risk.tier) : 'text-slate-300'
                          }`}
                        >
                          {risk?.score ?? '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {risk ? RISK_TIER_LABELS[risk.tier] : ''}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Secondary Trend Strip (Demo rainfall vs reports) */}
      <section className="rounded-xl border border-[#223044] bg-[#111822] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              7-Day Rainfall vs Incident Trend
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Demo trend series (separate from live IndexedDB reports) showing rainfall (mm) vs incident counts
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="text-sky-400">Rainfall (mm)</span>
            <span className="text-amber-400">Demo Observed Count</span>
          </div>
        </div>
        <MeasuredChartBox height={192} className="mt-4 h-48 min-h-[192px]">
          <ComposedChart data={SEED_RAINFALL_TREND} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#1E2B3C" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: '#94A3B8', fontSize: 12 }}
              axisLine={{ stroke: '#223044' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fill: '#94A3B8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: '#94A3B8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0F1620',
                borderColor: '#223044',
                borderRadius: 8,
                fontSize: 12,
                color: '#F1F5F9',
              }}
            />
            <Bar yAxisId="left" dataKey="rainfallMm" name="Rainfall (mm)" fill="#0284C7" radius={[4, 4, 0, 0]} maxBarSize={36} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="observedReports"
              name="Observed Reports"
              stroke="#F59E0B"
              strokeWidth={2}
              dot={{ r: 3, fill: '#F59E0B' }}
            />
          </ComposedChart>
        </MeasuredChartBox>
      </section>

      {/* Recent Reports Table */}
      <section className="overflow-hidden rounded-xl border border-[#223044] bg-[#111822]">
        <div className="flex flex-col gap-3 border-b border-[#223044] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">All Logged Incidents</h2>
            <p className="text-xs text-slate-400">
              Click any row to inspect risk scoring rationale, missing evidence, or update dispatch status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, ID, ward..."
                aria-label="Search logged incidents"
                className="w-48 rounded-lg border border-[#223044] bg-[#0B1117] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none sm:w-56"
              />
            </div>
            <div className="flex items-center rounded-lg bg-[#0B1117] p-0.5 border border-[#223044]" role="group" aria-label="Filter by source">
              {(['all', 'field_observation', 'citizen_report', 'simulated_drill'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    sourceFilter === src
                      ? 'bg-[#1D2A3C] text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {src === 'all' ? 'All' : SOURCE_LABELS[src]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#223044] bg-[#0D141D] text-slate-400">
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">Incident & Ward</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Source Provenance</th>
                <th className="px-4 py-3 font-medium">Workflow Status</th>
                <th className="px-4 py-3 text-right font-medium">Risk</th>
                <th className="px-4 py-3 text-right font-medium">Quality</th>
                <th className="px-5 py-3 text-right font-medium">Logged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2B3C]">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-400">
                    No incidents match your current search or source filter.
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => {
                  const ward = wardMap.get(report.wardId);
                  const risk = riskMap.get(report.id);
                  return (
                    <tr
                      key={report.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`View details for ${report.id}: ${report.title}`}
                      onClick={() => onSelectReport(report)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectReport(report);
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-[#16202E] focus:bg-[#16202E] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sky-500"
                    >
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-400">{report.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-100">{report.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {ward ? `Ward ${ward.code} · ${ward.name}` : report.wardId}
                          {report.syncState === 'pending_sync' && (
                            <span className="text-amber-400"> · Local queue</span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{CATEGORY_LABELS[report.category]}</td>
                      <td className={`px-4 py-3 font-medium ${getSourceTextColor(report.source)}`}>
                        {SOURCE_LABELS[report.source]}
                      </td>
                      <td className={`px-4 py-3 font-medium ${getStatusTextColor(report.status)}`}>
                        {STATUS_LABELS[report.status]}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                          risk ? getRiskTextColor(risk.tier) : 'text-slate-300'
                        }`}
                      >
                        {risk ? `${risk.score} · ${RISK_TIER_LABELS[risk.tier]}` : '—'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono tabular-nums ${
                          risk ? getDataQualityTextColor(risk.dataQuality.level) : 'text-slate-400'
                        }`}
                      >
                        {risk ? `${risk.dataQuality.score}%` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {formatShortTimestamp(report.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
