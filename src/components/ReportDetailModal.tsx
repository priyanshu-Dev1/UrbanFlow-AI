import { useState, useEffect } from 'react';
import { X, Trash2, MapPin, Droplets, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { IssueStatus, RiskAssessment, WaterIssueReport, WaterWard } from '../types/water';
import {
  CATEGORY_LABELS,
  DATA_QUALITY_LABELS,
  RISK_TIER_LABELS,
  SOURCE_DESCRIPTIONS,
  SOURCE_LABELS,
  STATUS_LABELS,
} from '../lib/analytics';
import {
  formatShortTimestamp,
  getDataQualityTextColor,
  getRiskTextColor,
  getSourceTextColor,
} from './format';

interface ReportDetailModalProps {
  report: WaterIssueReport | null;
  ward: WaterWard | undefined;
  assessment: RiskAssessment | null;
  onClose: () => void;
  onUpdateStatus: (
    reportId: string,
    nextStatus: IssueStatus,
    note?: string,
    assignedCrew?: string
  ) => Promise<void> | void;
  onDelete: (reportId: string) => Promise<boolean> | void;
  onViewOnMap: (report: WaterIssueReport) => void;
}

const STATUS_OPTIONS: IssueStatus[] = ['reported', 'verified', 'in_progress', 'resolved'];

export function ReportDetailModal({
  report,
  ward,
  assessment,
  onClose,
  onUpdateStatus,
  onDelete,
  onViewOnMap,
}: ReportDetailModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<IssueStatus>('reported');
  const [crewInput, setCrewInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (report) {
      setSelectedStatus(report.status);
      setCrewInput(report.assignedCrew ?? '');
      setNoteInput('');
      setImgFailed(false);
      setConfirmingDelete(false);
    }
  }, [report]);

  useEffect(() => {
    if (!report) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmingDelete) setConfirmingDelete(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [report, confirmingDelete, onClose]);

  if (!report || !assessment) return null;

  const isSimulated = report.source === 'simulated_drill';

  const handleSaveStatus = async () => {
    await onUpdateStatus(
      report.id,
      selectedStatus,
      noteInput.trim() || undefined,
      isSimulated ? undefined : crewInput.trim() || undefined
    );
    onClose();
  };

  const handleConfirmDelete = async () => {
    const result = await onDelete(report.id);
    if (result !== false) {
      setConfirmingDelete(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#223044] bg-[#0F1620] text-[#F1F5F9]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#223044] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className="font-mono tabular-nums text-slate-300">{report.id}</span>
              <span aria-hidden="true">·</span>
              <span>{ward ? `Ward ${ward.code} — ${ward.name}` : report.wardId}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${getSourceTextColor(report.source)}`}>
                {SOURCE_LABELS[report.source]}
              </span>
            </div>
            <h2 id="detail-modal-title" className="mt-1.5 text-lg font-semibold leading-snug text-slate-100">
              {report.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#223044] text-slate-400 transition-colors hover:bg-[#182230] hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Risk score summary row */}
          <div className="grid grid-cols-3 gap-4 border-b border-[#223044] pb-5">
            <div>
              <p className="text-xs text-slate-400">Risk Score</p>
              <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${getRiskTextColor(assessment.tier)}`}>
                {assessment.score}
                <span className="text-sm font-normal text-slate-500">/100</span>
              </p>
              <p className={`mt-0.5 text-xs font-medium ${getRiskTextColor(assessment.tier)}`}>
                {RISK_TIER_LABELS[assessment.tier]} Priority
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Data Quality</p>
              <p
                className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${getDataQualityTextColor(
                  assessment.dataQuality.level
                )}`}
              >
                {assessment.dataQuality.score}%
              </p>
              <p className={`mt-0.5 text-xs font-medium ${getDataQualityTextColor(assessment.dataQuality.level)}`}>
                {DATA_QUALITY_LABELS[assessment.dataQuality.level]}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">{isSimulated ? 'Drill Target' : 'Target SLA'}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
                {assessment.targetSlaHours}h
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {report.syncState === 'pending_sync'
                  ? 'Local queue (no server sync)'
                  : 'Browser-local only'}
              </p>
            </div>
          </div>

          {/* Photo evidence or clean placeholder */}
          <div className="border-b border-[#223044] py-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-300">Visual Evidence</h3>
            {report.photoDataUrl && !imgFailed ? (
              <figure className="mt-2.5 overflow-hidden rounded-lg border border-[#223044] bg-[#0B1117]">
                <img
                  src={report.photoDataUrl}
                  alt={report.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="aspect-[4/3] w-full object-cover"
                />
                {report.photoCaption && (
                  <figcaption className="border-t border-[#223044] px-3 py-2 text-xs text-slate-400">
                    {report.photoCaption}
                  </figcaption>
                )}
              </figure>
            ) : (
              <div className="mt-2.5 flex items-center gap-3 rounded-lg border border-dashed border-[#2A3B52] bg-[#0B1117] px-4 py-4 text-xs text-slate-400">
                <Droplets className="h-4 w-4 shrink-0 text-slate-500" />
                <span>No photo attached — data confidence reflects missing visual evidence.</span>
              </div>
            )}
          </div>

          {/* Description & metadata */}
          <div className="border-b border-[#223044] py-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-300">Report Details</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{report.description}</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Category</dt>
                <dd className="mt-0.5 text-slate-200">{CATEGORY_LABELS[report.category]}</dd>
              </div>
              <div>
                <dt className="text-slate-500">
                  {isSimulated ? 'Simulated Water Depth' : report.source === 'citizen_report' ? 'Reported Water Depth' : 'Observed Water Depth'}
                </dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                  {report.waterDepthCm !== null ? `${report.waterDepthCm} cm` : 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Rainfall at Report</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                  {report.rainfallAtReportMmHr !== null ? `${report.rainfallAtReportMmHr} mm/hr` : 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Drain Blockage Estimate</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                  {report.drainBlockedPct !== null ? `${report.drainBlockedPct}%` : 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Coordinates</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                  {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Logged At</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-200">
                  {formatShortTimestamp(report.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Source Provenance</dt>
                <dd className={`mt-0.5 font-medium ${getSourceTextColor(report.source)}`}>
                  {SOURCE_LABELS[report.source]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Workflow Status</dt>
                <dd className="mt-0.5 text-slate-200">{STATUS_LABELS[report.status]}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Provenance Note</dt>
                <dd className="mt-0.5 text-slate-300">{SOURCE_DESCRIPTIONS[report.source]}</dd>
              </div>
            </dl>
          </div>

          {/* Explainable Risk Factors */}
          <div className="border-b border-[#223044] py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-slate-300">
                Explainable Risk Score Breakdown
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-sky-300">
                {assessment.formulaSummary}
              </span>
            </div>
            <div className="mt-3 space-y-3">
              {assessment.factors.map((factor) => {
                const pct = Math.min(100, Math.round((factor.points / factor.maxPoints) * 100));
                return (
                  <div key={factor.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        {factor.label}
                        {factor.isFallback && (
                          <span className="ml-1.5 text-[10px] font-normal text-amber-400">
                            (fallback used)
                          </span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-slate-300">
                        +{factor.points} / {factor.maxPoints}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2838]">
                      <div
                        className="h-full rounded-full bg-sky-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{factor.detail}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-lg bg-[#141E2B] px-4 py-3">
              <p className={`text-xs font-semibold ${isSimulated ? 'text-amber-300' : 'text-sky-300'}`}>
                {isSimulated ? 'Emergency Response Plan Review (Simulated Drill)' : 'Recommended Action'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{assessment.recommendedAction}</p>
              <ul className="mt-2.5 space-y-1 text-[11px] text-slate-400">
                {assessment.rationale.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
              <p className="mt-2.5 border-t border-[#223044] pt-2 text-[10px] text-slate-500">
                {assessment.modelDisclaimer}
              </p>
            </div>
          </div>

          {/* Data quality checklist */}
          <div className="border-b border-[#223044] py-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-300">Data Quality Audit</h3>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[11px] text-emerald-400">Verified Signals</p>
                {assessment.dataQuality.verifiedSignals.length > 0 ? (
                  <ul className="mt-1 space-y-1 text-xs text-slate-300">
                    {assessment.dataQuality.verifiedSignals.map((item) => (
                      <li key={item} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">None verified</p>
                )}
              </div>
              <div>
                <p className="text-[11px] text-amber-400">Missing or Limited</p>
                {assessment.dataQuality.missingFields.length > 0 ? (
                  <ul className="mt-1 space-y-1 text-xs text-slate-300">
                    {assessment.dataQuality.missingFields.map((item) => (
                      <li key={item} className="flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-400">All evidence fields present.</p>
                )}
              </div>
            </div>
          </div>

          {/* Workflow Status Update */}
          <div className="py-5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-300">Update Action Status</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedStatus === status
                      ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                      : 'border-[#223044] bg-[#131C28] text-slate-300 hover:bg-[#1A2535]'
                  }`}
                >
                  {STATUS_LABELS[status]}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {isSimulated ? (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-[11px] leading-relaxed text-amber-300">
                  Physical crew assignment disabled — simulated drills are restricted to reviewing and improving emergency response plans.
                </div>
              ) : (
                <label className="block text-xs text-slate-400">
                  Assigned Crew
                  <input
                    type="text"
                    value={crewInput}
                    onChange={(e) => setCrewInput(e.target.value)}
                    placeholder="e.g. Pump Crew B-4"
                    className="mt-1 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </label>
              )}
              <label className="block text-xs text-slate-400">
                {isSimulated ? 'Debrief / Plan Note (optional)' : 'Update Note (optional)'}
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={isSimulated ? 'Plan improvement note' : 'Reason or field action taken'}
                  className="mt-1 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#223044] bg-[#0B1117] px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onViewOnMap(report);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#223044] px-3 py-2 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-[#16202E]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Locate on Map</span>
            </button>
            {confirmingDelete ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5">
                <span className="text-xs font-medium text-red-200">Delete {report.id}?</span>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="rounded px-2 py-1 text-xs text-slate-300 hover:bg-[#16202E]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  aria-label={`Confirm delete report ${report.id}`}
                  className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500"
                >
                  Confirm Delete
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`Delete report ${report.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-400 whitespace-nowrap transition-colors hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#16202E]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveStatus}
              className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-500"
            >
              Save Status
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
