import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Layers } from 'lucide-react';
import type {
  IssueCategory,
  MapLayerFilter,
  RiskAssessment,
  WaterIssueReport,
  WaterWard,
} from '../types/water';
import {
  CATEGORY_LABELS,
  DATA_QUALITY_LABELS,
  RISK_TIER_LABELS,
  SOURCE_LABELS,
  STATUS_LABELS,
  filterMapReports,
  getWardMapCounts,
} from '../lib/analytics';
import { CITY_CENTER } from '../lib/seedData';
import {
  getDataQualityTextColor,
  getRiskHex,
  getRiskTextColor,
  getSourceTextColor,
  getStatusTextColor,
} from './format';

interface CityRiskMapProps {
  wards: WaterWard[];
  reports: WaterIssueReport[];
  riskMap: Map<string, RiskAssessment>;
  focusedReportId: string | null;
  onSelectReport: (report: WaterIssueReport) => void;
  onCreateReportAt: (lat: number, lng: number) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function CityRiskMap({
  wards,
  reports,
  riskMap,
  focusedReportId,
  onSelectReport,
  onCreateReportAt,
}: CityRiskMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const wardsLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const [layerFilter, setLayerFilter] = useState<MapLayerFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');
  const [showWardZones, setShowWardZones] = useState(true);
  const [basemapStyle, setBasemapStyle] = useState<'dark' | 'osm'>('dark');
  const [selectedId, setSelectedId] = useState<string | null>(focusedReportId);

  const wardMap = useMemo(() => new Map(wards.map((w) => [w.id, w])), [wards]);

  const filteredReports = useMemo(
    () => filterMapReports(reports, riskMap, layerFilter, categoryFilter),
    [reports, riskMap, layerFilter, categoryFilter]
  );

  const shownCounts = useMemo(() => {
    let operational = 0;
    let simulated = 0;
    for (const r of filteredReports) {
      if (r.source === 'simulated_drill') simulated += 1;
      else operational += 1;
    }
    return { operational, simulated };
  }, [filteredReports]);

  const activeReport = useMemo(() => {
    if (selectedId) {
      const found = filteredReports.find((r) => r.id === selectedId) ?? reports.find((r) => r.id === selectedId);
      if (found) return found;
    }
    return filteredReports[0] ?? null;
  }, [selectedId, filteredReports, reports]);

  useEffect(() => {
    if (focusedReportId) setSelectedId(focusedReportId);
  }, [focusedReportId]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CITY_CENTER,
      zoom: 12,
      zoomControl: true,
    });

    const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: 'osm-dark-tiles',
    }).addTo(map);

    tileLayerRef.current = tile;
    wardsLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure map measures cleanly after mount
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Swap basemap style
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: basemapStyle === 'dark' ? 'osm-dark-tiles' : '',
    }).addTo(map);
  }, [basemapStyle]);

  // Render ward zone circles
  useEffect(() => {
    const layer = wardsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showWardZones) return;

    for (const ward of wards) {
      const { activeOperationalCount, activeSimulatedCount } = getWardMapCounts(reports, ward.id);
      const strokeColor =
        ward.drainageEfficiencyPct < 55
          ? '#F59E0B'
          : ward.drainageEfficiencyPct < 68
          ? '#38BDF8'
          : '#22C55E';

      const circle = L.circle(ward.center, {
        radius: 1350,
        color: strokeColor,
        weight: 1,
        opacity: 0.45,
        fillColor: strokeColor,
        fillOpacity: 0.06,
        dashArray: '4 4',
      });
      const drillNote =
        activeSimulatedCount > 0 ? ` · Drills (separate): ${activeSimulatedCount}` : '';
      circle.bindTooltip(
        `${escapeHtml(ward.code)} · ${escapeHtml(ward.name)}<br/>Drainage eff.: ${ward.drainageEfficiencyPct}% · Active operational: ${activeOperationalCount}${drillNote}`,
        { direction: 'top', opacity: 0.92 }
      );
      circle.addTo(layer);
    }
  }, [wards, reports, showWardZones]);

  // Render incident markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const report of filteredReports) {
      const risk = riskMap.get(report.id);
      const score = risk?.score ?? 40;
      const color = risk ? getRiskHex(risk.tier) : '#38BDF8';
      const isSelected = report.id === activeReport?.id;
      const isSimulated = report.source === 'simulated_drill';

      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: isSelected ? 12 : Math.max(7, Math.round(score / 10) + 2),
        color: isSelected ? '#FFFFFF' : isSimulated ? '#FCD34D' : color,
        weight: isSelected ? 2.5 : isSimulated ? 2 : 1.5,
        dashArray: isSimulated ? '3 3' : undefined,
        fillColor: color,
        fillOpacity: report.status === 'resolved' ? 0.4 : isSimulated ? 0.45 : 0.85,
      });

      const ward = wardMap.get(report.wardId);
      marker.bindTooltip(
        `<strong>${escapeHtml(report.title)}</strong><br/>${ward ? `Ward ${escapeHtml(ward.code)}` : ''} · Risk ${score}/100 · ${escapeHtml(SOURCE_LABELS[report.source])}`,
        { direction: 'top', offset: [0, -6] }
      );

      marker.on('click', () => {
        setSelectedId(report.id);
      });

      marker.addTo(layer);
    }
  }, [filteredReports, riskMap, activeReport?.id, wardMap]);

  // Pan to focused report when selected from outside
  useEffect(() => {
    if (!focusedReportId || !mapRef.current) return;
    const target = reports.find((r) => r.id === focusedReportId);
    if (target) {
      mapRef.current.flyTo([target.latitude, target.longitude], 13.5, { duration: 0.6 });
    }
  }, [focusedReportId, reports]);

  const activeAssessment = activeReport ? riskMap.get(activeReport.id) : null;
  const activeWard = activeReport ? wardMap.get(activeReport.wardId) : undefined;

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#223044] bg-[#111822] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center rounded-lg border border-[#223044] bg-[#0B1117] p-0.5"
            role="group"
            aria-label="Map layer filter"
          >
            {(
              [
                ['all', 'All'],
                ['critical_high', 'High/Critical'],
                ['pending', 'Pending'],
                ['observed_only', 'Observed'],
                ['citizen_only', 'Citizen Report'],
                ['simulated_only', 'Simulated'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={layerFilter === key}
                onClick={() => setLayerFilter(key)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  layerFilter === key
                    ? 'bg-[#1D2A3C] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategory)}
            aria-label="Filter map by category"
            className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWardZones((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              showWardZones
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                : 'border-[#223044] bg-[#0B1117] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Ward Zones</span>
          </button>
          <button
            type="button"
            onClick={() => setBasemapStyle((s) => (s === 'dark' ? 'osm' : 'dark'))}
            className="rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:bg-[#16202E]"
          >
            {basemapStyle === 'dark' ? 'Switch to OSM Light' : 'Switch to Dark Map'}
          </button>
        </div>
      </div>

      {/* Main Map + Inspector Split */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-xl border border-[#223044] bg-[#0D1520] lg:col-span-8">
          <div
            ref={containerRef}
            data-testid="leaflet-city-map"
            className="h-[520px] w-full z-0"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#223044] bg-[#111822] px-4 py-2.5 text-[11px] text-slate-400">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-red-400">● Critical (75+)</span>
              <span className="text-amber-400">● High (55–74)</span>
              <span className="text-sky-400">● Moderate (35–54)</span>
              <span className="text-emerald-400">● Low / Resolved</span>
              <span className="text-amber-300">◌ Dashed Ring = Simulated Drill</span>
            </div>
            <span className="font-mono tabular-nums text-slate-300" data-testid="map-marker-count">
              {shownCounts.operational} operational · {shownCounts.simulated} simulated
            </span>
          </div>
        </div>

        {/* Selected Incident Inspector Panel */}
        <aside className="flex flex-col rounded-xl border border-[#223044] bg-[#111822] lg:col-span-4">
          {activeReport && activeAssessment ? (
            <div className="flex h-full flex-col p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums">{activeReport.id}</span>
                <span className={`font-medium ${getSourceTextColor(activeReport.source)}`}>
                  {activeReport.source === 'simulated_drill'
                    ? 'Simulated Drill (synthetic)'
                    : SOURCE_LABELS[activeReport.source]}
                </span>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-100">{activeReport.title}</h2>
              <p className="mt-1 text-xs text-slate-400">
                {activeWard ? `Ward ${activeWard.code} — ${activeWard.name}` : activeReport.wardId}
                <span aria-hidden="true"> · </span>
                {activeReport.addressNote}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-4 border-y border-[#223044] py-4">
                <div>
                  <p className="text-[11px] text-slate-400">Risk Score</p>
                  <p className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${getRiskTextColor(activeAssessment.tier)}`}>
                    {activeAssessment.score}
                    <span className="text-xs font-normal text-slate-500">/100</span>
                  </p>
                  <p className={`text-xs font-medium ${getRiskTextColor(activeAssessment.tier)}`}>
                    {RISK_TIER_LABELS[activeAssessment.tier]}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Data Quality</p>
                  <p
                    className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${getDataQualityTextColor(
                      activeAssessment.dataQuality.level
                    )}`}
                  >
                    {activeAssessment.dataQuality.score}%
                  </p>
                  <p className="text-xs text-slate-400">
                    {DATA_QUALITY_LABELS[activeAssessment.dataQuality.level]}
                  </p>
                </div>
              </div>

              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Category</dt>
                  <dd className="text-slate-200">{CATEGORY_LABELS[activeReport.category]}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Source Provenance</dt>
                  <dd className={`font-medium ${getSourceTextColor(activeReport.source)}`}>
                    {SOURCE_LABELS[activeReport.source]}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Workflow Status</dt>
                  <dd className={`font-medium ${getStatusTextColor(activeReport.status)}`}>
                    {STATUS_LABELS[activeReport.status]}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Water Depth</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {activeReport.waterDepthCm !== null ? `${activeReport.waterDepthCm} cm` : 'Missing'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Coordinates</dt>
                  <dd className="font-mono tabular-nums text-slate-200">
                    {activeReport.latitude.toFixed(4)}, {activeReport.longitude.toFixed(4)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg bg-[#0B1117] px-3.5 py-3 text-xs">
                <p
                  className={`font-semibold ${
                    activeReport.source === 'simulated_drill' ? 'text-amber-300' : 'text-sky-300'
                  }`}
                >
                  {activeReport.source === 'simulated_drill'
                    ? 'Plan review (Simulated Drill)'
                    : 'Why prioritized'}
                </p>
                <p className="mt-1 leading-relaxed text-slate-300">{activeAssessment.recommendedAction}</p>
              </div>

              <div className="mt-auto flex flex-col gap-2 pt-5">
                <button
                  type="button"
                  onClick={() => onSelectReport(activeReport)}
                  className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-500"
                >
                  Inspect Full Rationale & Update Status
                </button>
                <button
                  type="button"
                  onClick={() => onCreateReportAt(activeReport.latitude + 0.002, activeReport.longitude + 0.002)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#223044] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#16202E]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Log Nearby Report</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-slate-400">
              <p>No incident matches the active map filter.</p>
              <button
                type="button"
                onClick={() => {
                  setLayerFilter('all');
                  setCategoryFilter('all');
                }}
                className="mt-3 rounded-lg border border-[#223044] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#16202E]"
              >
                Reset Map Filters
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
