import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
  ComposedChart,
  Line,
} from 'recharts';
import { MeasuredChartBox } from './MeasuredChartBox';
import { RotateCcw, Save, Trash2 } from 'lucide-react';
import type {
  SavedScenario,
  SimulationParams,
  TideLevel,
  WaterIssueReport,
  WaterWard,
} from '../types/water';
import {
  BASELINE_SIMULATION,
  CATEGORY_LABELS,
  RISK_TIER_LABELS,
  computeCityDataQuality,
  generateScenarioId,
  runCitySimulation,
} from '../lib/analytics';
import { SEED_RAINFALL_TREND } from '../lib/seedData';
import { formatDelta, formatShortTimestamp, getDataQualityTextColor, getRiskTextColor } from './format';

interface AnalyticsViewProps {
  wards: WaterWard[];
  reports: WaterIssueReport[];
  scenarios: SavedScenario[];
  onSaveScenario: (scenario: SavedScenario) => Promise<boolean>;
  onDeleteScenario: (scenarioId: string) => Promise<boolean>;
}

export function AnalyticsView({
  wards,
  reports,
  scenarios,
  onSaveScenario,
  onDeleteScenario,
}: AnalyticsViewProps) {
  const [params, setParams] = useState<SimulationParams>(BASELINE_SIMULATION);
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioError, setScenarioError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const simulation = useMemo(
    () => runCitySimulation(wards, reports, params),
    [wards, reports, params]
  );

  const dataQuality = useMemo(() => computeCityDataQuality(reports), [reports]);

  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const key of Object.keys(CATEGORY_LABELS)) counts.set(key, 0);
    for (const r of reports) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
      category: label.replace(' Blockage', '').replace(' Overflow', ''),
      fullName: label,
      count: counts.get(key) ?? 0,
    }));
  }, [reports]);

  const simulationChartData = useMemo(() => {
    return simulation.wardResults.map((w) => ({
      ward: w.wardCode,
      name: w.wardName,
      Baseline: w.baselineRisk,
      Simulated: w.simulatedRisk,
      delta: w.delta,
    }));
  }, [simulation]);

  const handleSave = async () => {
    const trimmed = scenarioName.trim();
    if (trimmed.length < 3) {
      setScenarioError('Enter a scenario name (at least 3 characters).');
      return;
    }
    setScenarioError(null);
    const saved: SavedScenario = {
      id: generateScenarioId(scenarios.map((s) => s.id)),
      name: trimmed,
      createdAt: new Date().toISOString(),
      params: { ...params },
      cityBaselineAvg: simulation.cityBaselineAvg,
      citySimulatedAvg: simulation.citySimulatedAvg,
      highRiskWardCount: simulation.highRiskWardCount,
    };
    const ok = await onSaveScenario(saved);
    if (ok) setScenarioName('');
  };

  const handleConfirmDeleteScenario = async (scenarioId: string) => {
    const ok = await onDeleteScenario(scenarioId);
    if (ok) setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-8">
      {/* What-if Simulation Studio */}
      <section className="overflow-hidden rounded-xl border border-[#223044] bg-[#111822]">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#223044] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              What-If Rainfall & Drainage Simulation
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Model outputs are deterministic rule-based projections — labeled separately from observed field reports.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setParams(BASELINE_SIMULATION)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:bg-[#16202E]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Baseline</span>
          </button>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-5 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-rainfall" className="font-medium text-slate-200">
                  Rainfall Intensity
                </label>
                <span className="font-mono font-semibold tabular-nums text-sky-400">
                  {params.rainfallMmHr} mm/hr
                </span>
              </div>
              <input
                id="sim-rainfall"
                type="range"
                min={0}
                max={180}
                step={5}
                value={params.rainfallMmHr}
                onChange={(e) => setParams((p) => ({ ...p, rainfallMmHr: Number(e.target.value) }))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#223044] accent-sky-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>Dry (0)</span>
                <span>Heavy (90)</span>
                <span>Cloudburst (180)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-drainage" className="font-medium text-slate-200">
                  Drainage Network Efficiency
                </label>
                <span className="font-mono font-semibold tabular-nums text-sky-400">
                  {params.drainageEfficiencyPct}%
                </span>
              </div>
              <input
                id="sim-drainage"
                type="range"
                min={20}
                max={100}
                step={5}
                value={params.drainageEfficiencyPct}
                onChange={(e) => setParams((p) => ({ ...p, drainageEfficiencyPct: Number(e.target.value) }))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#223044] accent-sky-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>Choked (20%)</span>
                <span>Nominal (75%)</span>
                <span>Upgraded (100%)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sim-desilt" className="font-medium text-slate-200">
                  Pre-Monsoon Desilting Coverage
                </label>
                <span className="font-mono font-semibold tabular-nums text-sky-400">
                  {params.desiltingCoveragePct}%
                </span>
              </div>
              <input
                id="sim-desilt"
                type="range"
                min={0}
                max={100}
                step={5}
                value={params.desiltingCoveragePct}
                onChange={(e) => setParams((p) => ({ ...p, desiltingCoveragePct: Number(e.target.value) }))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#223044] accent-sky-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>None (0%)</span>
                <span>Half (50%)</span>
                <span>Full (100%)</span>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-200">Coastal Outfall Tide Level</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-[#223044] bg-[#0B1117] p-1">
                {(['low', 'moderate', 'high'] as TideLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setParams((p) => ({ ...p, tideLevel: level }))}
                    className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors ${
                      params.tideLevel === level
                        ? 'bg-[#1D2A3C] text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Save Scenario */}
            <div className="border-t border-[#223044] pt-4">
              <label htmlFor="scenario-name" className="block text-xs font-medium text-slate-300">
                Save Scenario Snapshot
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="scenario-name"
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="e.g. Heavy Rain + Low Desilting"
                  className="min-w-0 flex-1 rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-500"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
              {scenarioError && <p className="mt-1 text-[11px] text-red-400">{scenarioError}</p>}
            </div>
          </div>

          {/* Results Column */}
          <div className="flex min-w-0 flex-col lg:col-span-8">
            <div className="grid grid-cols-2 gap-4 border-b border-[#223044] pb-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-slate-400">Baseline City Avg</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-200">
                  {simulation.cityBaselineAvg}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Simulated City Avg</p>
                <p
                  data-testid="sim-city-avg"
                  className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                    simulation.citySimulatedAvg >= 75
                      ? 'text-red-400'
                      : simulation.citySimulatedAvg >= 55
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {simulation.citySimulatedAvg}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Projected Delta</p>
                <p
                  className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                    simulation.cityDelta > 0
                      ? 'text-red-400'
                      : simulation.cityDelta < 0
                      ? 'text-emerald-400'
                      : 'text-slate-300'
                  }`}
                >
                  {formatDelta(simulation.cityDelta)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">High/Critical Wards</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-400">
                  {simulation.highRiskWardCount}
                  <span className="text-xs font-normal text-slate-500">/{wards.length}</span>
                </p>
              </div>
            </div>

            <MeasuredChartBox height={288} className="mt-4 h-72 min-h-[288px]">
              <BarChart data={simulationChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                  contentStyle={{
                    backgroundColor: '#0F1620',
                    borderColor: '#223044',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F1F5F9',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94A3B8' }} />
                <Bar dataKey="Baseline" fill="#475569" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Simulated" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </MeasuredChartBox>
          </div>
        </div>

        {/* Ward Impact Table */}
        <div className="border-t border-[#223044] overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#223044] bg-[#0D141D] text-slate-400">
                <th className="px-6 py-2.5 font-medium">Ward</th>
                <th className="px-4 py-2.5 text-right font-medium">Baseline</th>
                <th className="px-4 py-2.5 text-right font-medium">Simulated</th>
                <th className="px-4 py-2.5 text-right font-medium">Delta</th>
                <th className="px-4 py-2.5 text-right font-medium">Eff. Drainage</th>
                <th className="px-6 py-2.5 font-medium">Primary Risk Driver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2B3C]">
              {simulation.wardResults.map((w) => (
                <tr key={w.wardId} className="hover:bg-[#16202E]/60">
                  <td className="px-6 py-2.5">
                    <span className="font-mono text-slate-400">{w.wardCode}</span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
                    <span className="font-medium text-slate-100">{w.wardName}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {w.baselineRisk}
                  </td>
                  <td className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${getRiskTextColor(w.simulatedTier)}`}>
                    {w.simulatedRisk} · {RISK_TIER_LABELS[w.simulatedTier]}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                      w.delta > 0 ? 'text-red-400' : w.delta < 0 ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {formatDelta(w.delta)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {w.effectiveDrainagePct}%
                  </td>
                  <td className="px-6 py-2.5 text-slate-400">{w.primaryDriver}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Saved Scenarios */}
      <section className="rounded-xl border border-[#223044] bg-[#111822] p-5">
        <h2 className="text-base font-semibold text-slate-100">Saved Simulation Scenarios</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Stored in browser-local storage only (no server sync) · Averages recomputed live against current operational reports
        </p>
        {scenarios.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">No saved scenarios yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#1E2B3C]">
            {scenarios.map((s) => {
              const live = runCitySimulation(wards, reports, s.params);
              const isConfirming = confirmDeleteId === s.id;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => setParams(s.params)}
                    className="min-w-0 flex-1 text-left transition-colors hover:text-sky-300"
                  >
                    <p className="text-sm font-medium text-slate-100">{s.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                      Rain {s.params.rainfallMmHr} mm/hr · Drain {s.params.drainageEfficiencyPct}% · Desilt {s.params.desiltingCoveragePct}% · Tide {s.params.tideLevel} · Baseline {live.cityBaselineAvg} → Avg {live.citySimulatedAvg} ({formatDelta(live.cityDelta)}) · {formatShortTimestamp(s.createdAt)}
                    </p>
                  </button>
                  {isConfirming ? (
                    <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1">
                      <span className="text-[11px] font-medium text-red-200">Delete?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded px-2 py-1 text-[11px] text-slate-300 hover:bg-[#16202E]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDeleteScenario(s.id)}
                        aria-label={`Confirm delete scenario ${s.name}`}
                        className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-500"
                      >
                        Confirm
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(s.id)}
                      aria-label={`Delete scenario ${s.name}`}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Secondary Analytics Grid */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-xl border border-[#223044] bg-[#111822] p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-100">Reports by Issue Category</h2>
          <p className="mt-0.5 text-xs text-slate-400">Distribution of all logged incidents in local store</p>
          <MeasuredChartBox height={240} className="mt-4 h-60 min-h-[240px]">
            <BarChart data={categoryChartData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
              <CartesianGrid stroke="#1E2B3C" strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="category"
                width={90}
                tick={{ fill: '#CBD5E1', fontSize: 11 }}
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
              <Bar dataKey="count" fill="#38BDF8" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </MeasuredChartBox>
        </div>

        <div className="min-w-0 rounded-xl border border-[#223044] bg-[#111822] p-5 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-100">
            Demo 7-Day Trend: Observed vs Simulated Projection
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Static illustrative series (separate from local IndexedDB reports) showing rainfall alongside observed and projected incidents
          </p>
          <MeasuredChartBox height={240} className="mt-4 h-60 min-h-[240px]">
            <ComposedChart data={SEED_RAINFALL_TREND} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#1E2B3C" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={{ stroke: '#223044' }} tickLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F1620',
                  borderColor: '#223044',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#F1F5F9',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="observedReports" name="Observed" fill="#22C55E" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Line
                type="monotone"
                dataKey="simulatedProjection"
                name="Simulated Model"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </MeasuredChartBox>
        </div>
      </section>

      {/* Data Quality Audit Summary */}
      <section className="rounded-xl border border-[#223044] bg-[#111822] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#223044] pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Dataset Transparency & Quality Audit</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Operational Data Quality Index excludes synthetic drills (drills avg{' '}
              <span className="font-mono tabular-nums text-amber-300">
                {dataQuality.simulatedAvgScore}%
              </span>
              , capped ≤60%)
            </p>
          </div>
          <span
            data-testid="analytics-op-quality"
            className={`font-mono text-xl font-semibold tabular-nums ${getDataQualityTextColor(dataQuality.operationalLevel)}`}
          >
            {dataQuality.operationalAvgScore}% Operational Avg Confidence
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div>
            <p className="text-xs text-slate-400">Observed Records</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
              {dataQuality.observedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Citizen Reports</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-300">
              {dataQuality.citizenCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Simulated Drills</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-300">
              {dataQuality.simulatedCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Op. Missing Depth</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-200">
              {dataQuality.operationalMissingDepthCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Op. Missing Photo</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-200">
              {dataQuality.operationalMissingPhotoCount}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
