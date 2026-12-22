import type {
  ActionAuditEntry,
  CityMetrics,
  DataQualityLevel,
  DataQualityResult,
  DataSourceType,
  IssueCategory,
  IssueStatus,
  MapLayerFilter,
  PartitionedReports,
  QueueFilters,
  RiskAssessment,
  RiskFactorBreakdown,
  RiskTier,
  SimulationParams,
  TideLevel,
  WardSimulationResult,
  WaterIssueReport,
  WaterWard,
} from '../types/water';

export const HEURISTIC_MODEL_DISCLAIMER =
  'Rule-based heuristic score for triage prioritization only; not empirically calibrated or scientifically validated.';

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  waterlogging: 'Waterlogging',
  drainage_blockage: 'Drainage Blockage',
  sewer_overflow: 'Sewer Overflow',
  road_submersion: 'Road Submersion',
  pump_failure: 'Pump Failure',
};

export const CATEGORY_SEVERITY_WEIGHT: Record<IssueCategory, number> = {
  pump_failure: 20,
  road_submersion: 18,
  sewer_overflow: 16,
  waterlogging: 14,
  drainage_blockage: 12,
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  reported: 'Reported',
  verified: 'Verified',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

export const STATUS_DESCRIPTIONS: Record<IssueStatus, string> = {
  reported: 'Submitted and awaiting operator verification',
  verified: 'Reviewed by operator (workflow status; separate from source type)',
  in_progress: 'Response action or crew work currently underway',
  resolved: 'Issue cleared and moved out of active priority ranking',
};

export const SOURCE_LABELS: Record<DataSourceType, string> = {
  field_observation: 'Observed',
  citizen_report: 'Citizen Report',
  simulated_drill: 'Simulated',
};

export const SOURCE_DESCRIPTIONS: Record<DataSourceType, string> = {
  field_observation: 'Field observation record (illustrative demo dataset; not a live sensor feed)',
  citizen_report: 'Resident-submitted report; NOT independently verified evidence until field check',
  simulated_drill: 'Synthetic drill scenario for emergency-plan review only (no physical crew dispatch)',
};

export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  critical: 'Critical',
  high: 'High',
  moderate: 'Moderate',
  low: 'Low',
};

export const DATA_QUALITY_LABELS: Record<DataQualityLevel, string> = {
  high: 'High Completeness',
  moderate: 'Moderate Completeness',
  limited: 'Limited Evidence',
};

export const BASELINE_SIMULATION: SimulationParams = {
  rainfallMmHr: 65,
  drainageEfficiencyPct: 75,
  desiltingCoveragePct: 55,
  tideLevel: 'moderate',
};

const TIDE_PENALTY: Record<TideLevel, number> = {
  low: 0,
  moderate: 6,
  high: 15,
};

export const NUMERIC_BOUNDS = {
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
  waterDepthCm: { min: 0, max: 300 },
  rainfallMmHr: { min: 0, max: 400 },
  drainBlockedPct: { min: 0, max: 100 },
} as const;

const STRICT_DECIMAL_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

/**
 * Strictly parses a finite decimal string (rejects trailing garbage like "12abc",
 * internal whitespace, scientific notation, Infinity, and NaN).
 */
export function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || !STRICT_DECIMAL_RE.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidLatitude(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= NUMERIC_BOUNDS.latitude.min &&
    value <= NUMERIC_BOUNDS.latitude.max
  );
}

export function isValidLongitude(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= NUMERIC_BOUNDS.longitude.min &&
    value <= NUMERIC_BOUNDS.longitude.max
  );
}

export function isValidWaterDepthCm(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= NUMERIC_BOUNDS.waterDepthCm.min &&
    value <= NUMERIC_BOUNDS.waterDepthCm.max
  );
}

export function isValidRainfallMmHr(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= NUMERIC_BOUNDS.rainfallMmHr.min &&
    value <= NUMERIC_BOUNDS.rainfallMmHr.max
  );
}

export function isValidDrainBlockedPct(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= NUMERIC_BOUNDS.drainBlockedPct.min &&
    value <= NUMERIC_BOUNDS.drainBlockedPct.max
  );
}

function generateSafeHexToken(length: number): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID().replace(/-/g, '').slice(0, length).toUpperCase();
  }
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(Math.ceil(length / 2));
    cryptoObj.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, length)
      .toUpperCase();
  }
  // Last-resort fallback when Web Crypto is unavailable
  const timePart = Date.now().toString(16).toUpperCase();
  const randPart = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .padStart(8, '0')
    .toUpperCase();
  return `${timePart}${randPart}`.slice(-length).padStart(length, '0');
}

export function generateReportId(existingIds?: Iterable<string>): string {
  const used = existingIds ? new Set(existingIds) : null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `UF-${generateSafeHexToken(8)}`;
    if (!used || !used.has(candidate)) return candidate;
  }
  return `UF-${Date.now().toString(36).toUpperCase()}-${generateSafeHexToken(6)}`;
}

export function generateScenarioId(existingIds?: Iterable<string>): string {
  const used = existingIds ? new Set(existingIds) : null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `scen-${generateSafeHexToken(8).toLowerCase()}`;
    if (!used || !used.has(candidate)) return candidate;
  }
  return `scen-${Date.now().toString(36)}-${generateSafeHexToken(6).toLowerCase()}`;
}

export function generateAuditId(): string {
  return `aud-${generateSafeHexToken(12).toLowerCase()}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getRiskTier(score: number): RiskTier {
  if (score >= 75) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 35) return 'moderate';
  return 'low';
}

export function evaluateDataQuality(report: WaterIssueReport): DataQualityResult {
  let score = 0;
  const missingFields: string[] = [];
  const verifiedSignals: string[] = [];

  if (isValidLatitude(report.latitude) && isValidLongitude(report.longitude)) {
    score += 25;
    verifiedSignals.push('Coordinates provided');
  } else {
    missingFields.push('Valid GPS coordinates (-90..90, -180..180)');
  }

  if (isValidWaterDepthCm(report.waterDepthCm)) {
    score += 20;
    verifiedSignals.push('Water depth measurement');
  } else if (report.waterDepthCm !== null) {
    missingFields.push('Valid water depth (0–300 cm)');
  } else {
    missingFields.push('Water depth (cm)');
  }

  if (report.photoDataUrl) {
    score += 20;
    verifiedSignals.push('Photo attached');
  } else {
    missingFields.push('Photo evidence');
  }

  if (isValidRainfallMmHr(report.rainfallAtReportMmHr)) {
    score += 15;
    verifiedSignals.push('Rainfall reading');
  } else if (report.rainfallAtReportMmHr !== null) {
    missingFields.push('Valid rainfall intensity (0–400 mm/hr)');
  } else {
    missingFields.push('Rainfall intensity (mm/hr)');
  }

  if (isValidDrainBlockedPct(report.drainBlockedPct)) {
    score += 10;
    verifiedSignals.push('Drain blockage estimate');
  } else if (report.drainBlockedPct !== null) {
    missingFields.push('Valid drain blockage (0–100%)');
  } else {
    missingFields.push('Drain blockage (%)');
  }

  let provenanceSummary: string;
  if (report.source === 'field_observation') {
    score += 10;
    verifiedSignals.push('Field observation record (demo source)');
    provenanceSummary =
      report.status === 'verified' || report.status === 'in_progress' || report.status === 'resolved'
        ? 'Observed source with operator-reviewed workflow status.'
        : 'Observed source awaiting explicit operator status verification.';
  } else if (report.source === 'citizen_report') {
    // Citizen submissions do not receive independent-verification points.
    if (report.status === 'verified') {
      score += 5;
      verifiedSignals.push('Operator review status: Verified');
      provenanceSummary =
        'Citizen report reviewed by operator; still labelled Citizen Report to preserve source provenance.';
    } else {
      missingFields.push('Independent field verification (citizen report)');
      provenanceSummary =
        'Unverified citizen report — not independently verified evidence.';
    }
  } else {
    // Simulated drill is always visibly capped and flagged.
    score = Math.min(score, 60);
    missingFields.push('Real-world observation (simulated drill)');
    provenanceSummary =
      'Simulated drill — synthetic data for emergency-plan review only, not real-world evidence.';
  }

  const finalScore = clamp(Math.round(score), 0, 100);
  const level: DataQualityLevel =
    finalScore >= 75 ? 'high' : finalScore >= 45 ? 'moderate' : 'limited';

  return {
    score: finalScore,
    level,
    missingFields,
    verifiedSignals,
    provenanceSummary,
  };
}

export function calculateIssueRisk(
  report: WaterIssueReport,
  ward: WaterWard | undefined,
  activeReportsInWard: number
): RiskAssessment {
  const dataQuality = evaluateDataQuality(report);
  const rationale: string[] = [];

  // Resolved cases drop to a residual monitoring score and are separated from active dispatch ranking.
  if (report.status === 'resolved') {
    const hasWardHistory = Boolean(ward && Number.isFinite(ward.historicalFloodIndex));
    const resolvedScore = Math.max(8, Math.round((ward?.historicalFloodIndex ?? 30) * 0.2));
    const isSimulated = report.source === 'simulated_drill';
    return {
      score: resolvedScore,
      rawTotal: resolvedScore,
      formulaSummary: `max(8, round(${ward?.historicalFloodIndex ?? 30} × 0.20)) = ${resolvedScore} / 100 (residual ${isSimulated ? 'drill archive' : 'monitoring'} score)`,
      modelDisclaimer: HEURISTIC_MODEL_DISCLAIMER,
      tier: 'low',
      factors: [
        {
          label: 'Residual Ward Vulnerability',
          points: resolvedScore,
          maxPoints: 100,
          detail: hasWardHistory
            ? `Resolved ${isSimulated ? 'drill' : 'case'}: 20% of ward historical flood index (${ward!.historicalFloodIndex}/100), minimum 8 pts.`
            : `Resolved ${isSimulated ? 'drill' : 'case'}: ward history missing; fallback baseline (30 × 0.20, min 8) applied.`,
          isFallback: !hasWardHistory,
        },
      ],
      rationale: [
        isSimulated
          ? 'Simulated drill is marked Resolved and archived separately from operational queues.'
          : 'Issue is marked Resolved and excluded from active priority dispatch ranking.',
        dataQuality.provenanceSummary,
      ],
      recommendedAction: isSimulated
        ? 'Archive post-drill debrief notes and update emergency response playbooks with lessons learned.'
        : 'Monitor drainage inlet during next rainfall spike above 50 mm/hr.',
      targetSlaHours: 72,
      dataQuality,
    };
  }

  // Factor 1: Issue Category Hazard Weight (0-20)
  const categoryPoints = CATEGORY_SEVERITY_WEIGHT[report.category];
  rationale.push(
    `${CATEGORY_LABELS[report.category]} carries a heuristic base hazard weight of ${categoryPoints}/20.`
  );

  // Factor 2: Water Depth & Drain Blockage Severity (0-25)
  let severityPoints = 10;
  let severityDetail =
    'Water depth and drain blockage are missing; heuristic fallback of 10 pts applied (no value invented).';
  let severityFallback = false;

  if (isValidWaterDepthCm(report.waterDepthCm)) {
    const depthPts = clamp(Math.round((report.waterDepthCm / 60) * 19), 0, 19);
    if (isValidDrainBlockedPct(report.drainBlockedPct)) {
      const blockagePts = clamp(Math.round((report.drainBlockedPct / 100) * 6), 0, 6);
      severityPoints = clamp(depthPts + blockagePts, 0, 25);
      severityDetail = `Depth ${report.waterDepthCm} cm (${depthPts} pts) + drain blockage ${report.drainBlockedPct}% (${blockagePts} pts).`;
    } else {
      const fallbackBlockagePts = 2;
      severityPoints = clamp(depthPts + fallbackBlockagePts, 0, 25);
      severityFallback = true;
      severityDetail = `Depth ${report.waterDepthCm} cm (${depthPts} pts) + missing drain blockage fallback (${fallbackBlockagePts} pts; no blockage % assumed).`;
    }
    if (report.waterDepthCm >= 35) {
      rationale.push(
        `Reported water depth of ${report.waterDepthCm} cm indicates elevated vehicle stall and pedestrian hazard.`
      );
    }
  } else if (isValidDrainBlockedPct(report.drainBlockedPct)) {
    severityPoints = clamp(Math.round((report.drainBlockedPct / 100) * 18) + 4, 4, 22);
    severityFallback = true;
    severityDetail = `Water depth missing; scored from ${report.drainBlockedPct}% drain blockage (${severityPoints} pts fallback formula).`;
  } else {
    severityFallback = true;
  }

  // Factor 3: Rainfall Sensitivity (0-20)
  const hasObservedRainfall = isValidRainfallMmHr(report.rainfallAtReportMmHr);
  const rainfall: number = isValidRainfallMmHr(report.rainfallAtReportMmHr)
    ? report.rainfallAtReportMmHr
    : ward?.baselineRainfallMmHr ?? 50;
  const rainfallPoints = clamp(Math.round((rainfall / 120) * 20), 0, 20);
  const rainfallDetail = hasObservedRainfall
    ? `${rainfall} mm/hr rainfall recorded with report.`
    : ward
    ? `Rainfall reading missing; ward baseline (${rainfall} mm/hr) used as fallback.`
    : `Rainfall and ward baseline missing; default 50 mm/hr fallback used.`;
  if (rainfall >= 85) {
    rationale.push(`Heavy rainfall load (${rainfall} mm/hr) accelerates runoff accumulation.`);
  }

  // Factor 4: Ward Infrastructure Vulnerability (0-20)
  const hasWardMeta = Boolean(ward);
  const floodIdx = ward?.historicalFloodIndex ?? 50;
  const drainEff = ward?.drainageEfficiencyPct ?? 65;
  const drainDeficit = 100 - drainEff;
  const infraPoints = clamp(Math.round(floodIdx * 0.12 + drainDeficit * 0.16), 0, 20);
  const infraDetail = ward
    ? `Historical flood index ${ward.historicalFloodIndex}/100 and ${ward.drainageEfficiencyPct}% drainage capacity in ${ward.name}.`
    : 'Ward metadata unavailable; default heuristic fallback (index 50, capacity 65%) applied.';
  if (ward && ward.drainageEfficiencyPct < 60) {
    rationale.push(`${ward.name} operates at ${ward.drainageEfficiencyPct}% modeled drainage efficiency.`);
  }

  // Factor 5: Localized Operational Cluster Density (0-15)
  const clusterPoints = clamp(activeReportsInWard * 4, 2, 15);
  const clusterDetail = `${activeReportsInWard} active operational report${activeReportsInWard === 1 ? '' : 's'} currently open in this ward (×4 pts, min 2, max 15; simulated drills excluded).`;
  if (activeReportsInWard >= 3) {
    rationale.push(`Cluster alert: ${activeReportsInWard} concurrent active operational reports in the same ward.`);
  }

  const rawTotal =
    categoryPoints + severityPoints + rainfallPoints + infraPoints + clusterPoints;
  const score = clamp(Math.round(rawTotal), 0, 100);
  const tier = getRiskTier(score);

  const formulaSummary =
    rawTotal === score
      ? `${categoryPoints} + ${severityPoints} + ${rainfallPoints} + ${infraPoints} + ${clusterPoints} = ${score} / 100`
      : `${categoryPoints} + ${severityPoints} + ${rainfallPoints} + ${infraPoints} + ${clusterPoints} = ${rawTotal} → clamped ${score} / 100`;

  if (report.source === 'simulated_drill') {
    rationale.push(
      'Source is a SIMULATED drill — isolated in the Simulated Drill Queue for emergency response plan review only.'
    );
  } else if (report.source === 'citizen_report' && report.status !== 'verified') {
    rationale.push(
      'Source is an unverified citizen report — confirm details before treating as verified evidence.'
    );
  }

  if (dataQuality.level === 'limited' && report.source !== 'simulated_drill') {
    rationale.push(
      `Data completeness is limited (${dataQuality.score}%): field check recommended before full dispatch.`
    );
  } else if (dataQuality.level === 'limited' && report.source === 'simulated_drill') {
    rationale.push(
      `Drill inputs have limited completeness (${dataQuality.score}%): refine scenario assumptions during plan review.`
    );
  }

  const factors: RiskFactorBreakdown[] = [
    {
      label: 'Category Hazard',
      points: categoryPoints,
      maxPoints: 20,
      detail: `${CATEGORY_LABELS[report.category]} base weight (${categoryPoints}/20).`,
    },
    {
      label: 'Depth & Blockage',
      points: severityPoints,
      maxPoints: 25,
      detail: severityDetail,
      isFallback: severityFallback,
    },
    {
      label: 'Rainfall Load',
      points: rainfallPoints,
      maxPoints: 20,
      detail: rainfallDetail,
      isFallback: !hasObservedRainfall,
    },
    {
      label: 'Ward Vulnerability',
      points: infraPoints,
      maxPoints: 20,
      detail: infraDetail,
      isFallback: !hasWardMeta,
    },
    {
      label: 'Cluster Density',
      points: clusterPoints,
      maxPoints: 15,
      detail: clusterDetail,
    },
  ];

  const { recommendedAction, targetSlaHours } = getRecommendedAction(
    report,
    tier,
    dataQuality.level
  );

  return {
    score,
    rawTotal,
    formulaSummary,
    modelDisclaimer: HEURISTIC_MODEL_DISCLAIMER,
    tier,
    factors,
    rationale,
    recommendedAction,
    targetSlaHours,
    dataQuality,
  };
}

function getRecommendedAction(
  report: WaterIssueReport,
  tier: RiskTier,
  dataQualityLevel: DataQualityLevel
): { recommendedAction: string; targetSlaHours: number } {
  if (report.source === 'simulated_drill') {
    return {
      recommendedAction:
        'Review and improve emergency response plans, escalation thresholds, and tabletop coordination procedures.',
      targetSlaHours: tier === 'critical' ? 2 : tier === 'high' ? 6 : 24,
    };
  }

  if (
    (dataQualityLevel === 'limited' || report.source === 'citizen_report') &&
    report.status === 'reported'
  ) {
    return {
      recommendedAction:
        'Dispatch rapid scout to verify water depth, capture photo evidence, and confirm blockage before heavy deployment.',
      targetSlaHours: tier === 'critical' ? 2 : 6,
    };
  }

  switch (report.category) {
    case 'pump_failure':
      return {
        recommendedAction:
          'Mobilize portable dewatering pump unit and restore primary station power immediately.',
        targetSlaHours: tier === 'critical' ? 1 : 4,
      };
    case 'road_submersion':
      return {
        recommendedAction:
          'Deploy traffic diversion barricades, engage suction tanker, and open relief sluices.',
        targetSlaHours: tier === 'critical' ? 2 : 6,
      };
    case 'sewer_overflow':
      return {
        recommendedAction:
          'Isolate surcharge chamber, clear downstream trunk blockage, and issue hygiene advisory.',
        targetSlaHours: tier === 'critical' ? 3 : 8,
      };
    case 'drainage_blockage':
      return {
        recommendedAction:
          'Assign desilting crew to clear grate debris, bag solid waste, and flush lateral culvert.',
        targetSlaHours: tier === 'critical' ? 4 : 12,
      };
    case 'waterlogging':
    default:
      return {
        recommendedAction:
          tier === 'critical' || tier === 'high'
            ? 'Deploy mobile pumping van, clear curb inlets, and post depth warning signage.'
            : 'Inspect roadside storm inlets during scheduled ward maintenance sweep.',
        targetSlaHours: tier === 'critical' ? 3 : tier === 'high' ? 8 : 24,
      };
  }
}

export function computeRiskMap(
  reports: WaterIssueReport[],
  wards: WaterWard[]
): Map<string, RiskAssessment> {
  const wardMap = new Map(wards.map((w) => [w.id, w]));
  const activeWardCounts = new Map<string, number>();

  for (const r of reports) {
    // Only non-simulated active incidents contribute to ward operational cluster density.
    if (r.status !== 'resolved' && r.source !== 'simulated_drill') {
      activeWardCounts.set(r.wardId, (activeWardCounts.get(r.wardId) ?? 0) + 1);
    }
  }

  const map = new Map<string, RiskAssessment>();
  for (const r of reports) {
    map.set(
      r.id,
      calculateIssueRisk(r, wardMap.get(r.wardId), activeWardCounts.get(r.wardId) ?? 0)
    );
  }
  return map;
}

/**
 * Strictly sorts reports by computed risk score descending.
 * Tie-breakers: newer createdAt descending, then report ID ascending for deterministic order.
 */
export function sortReportsByRiskDescending(
  reports: WaterIssueReport[],
  riskMap: Map<string, RiskAssessment>
): WaterIssueReport[] {
  return [...reports].sort((a, b) => {
    const scoreDiff = (riskMap.get(b.id)?.score ?? -1) - (riskMap.get(a.id)?.score ?? -1);
    if (scoreDiff !== 0) return scoreDiff;
    const timeDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.id.localeCompare(b.id);
  });
}

function matchesNonStatusFilters(
  r: WaterIssueReport,
  risk: RiskAssessment | undefined,
  wardMap: Map<string, WaterWard>,
  filters: Omit<QueueFilters, 'statusFilter'>,
  normalizedQuery: string
): boolean {
  if (filters.tierFilter !== 'all' && risk?.tier !== filters.tierFilter) return false;
  if (filters.sourceFilter !== 'all' && r.source !== filters.sourceFilter) return false;
  if (filters.wardFilter !== 'all' && r.wardId !== filters.wardFilter) return false;
  if (!normalizedQuery) return true;
  const ward = wardMap.get(r.wardId);
  return (
    r.title.toLowerCase().includes(normalizedQuery) ||
    r.id.toLowerCase().includes(normalizedQuery) ||
    CATEGORY_LABELS[r.category].toLowerCase().includes(normalizedQuery) ||
    SOURCE_LABELS[r.source].toLowerCase().includes(normalizedQuery) ||
    STATUS_LABELS[r.status].toLowerCase().includes(normalizedQuery) ||
    (ward?.name.toLowerCase().includes(normalizedQuery) ?? false) ||
    (ward?.code.toLowerCase().includes(normalizedQuery) ?? false) ||
    (risk?.recommendedAction.toLowerCase().includes(normalizedQuery) ?? false)
  );
}

/**
 * Computes status tab counts reflecting the currently selected non-status filters
 * (tier, source, ward, and search query) so badges always match what clicking a tab returns.
 */
export function computeFilteredStatusCounts(
  reports: WaterIssueReport[],
  riskMap: Map<string, RiskAssessment>,
  wards: WaterWard[],
  filters: Omit<QueueFilters, 'statusFilter'>
): Record<'all' | IssueStatus, number> {
  const wardMap = new Map(wards.map((w) => [w.id, w]));
  const q = filters.searchQuery.trim().toLowerCase();
  const counts: Record<'all' | IssueStatus, number> = {
    all: 0,
    reported: 0,
    verified: 0,
    in_progress: 0,
    resolved: 0,
  };

  for (const r of reports) {
    if (!matchesNonStatusFilters(r, riskMap.get(r.id), wardMap, filters, q)) continue;
    counts.all += 1;
    counts[r.status] += 1;
  }

  return counts;
}

/**
 * Returns ward active operational counts strictly excluding simulated drills,
 * alongside the separate count of active simulated drills.
 */
export function getWardMapCounts(
  reports: WaterIssueReport[],
  wardId: string
): { activeOperationalCount: number; activeSimulatedCount: number } {
  let activeOperationalCount = 0;
  let activeSimulatedCount = 0;

  for (const r of reports) {
    if (r.wardId !== wardId || r.status === 'resolved') continue;
    if (r.source === 'simulated_drill') {
      activeSimulatedCount += 1;
    } else {
      activeOperationalCount += 1;
    }
  }

  return { activeOperationalCount, activeSimulatedCount };
}

/**
 * Filters incidents for the City Risk Map.
 * Operational views ('critical_high', 'pending') strictly exclude simulated drills.
 */
export function filterMapReports(
  reports: WaterIssueReport[],
  riskMap: Map<string, RiskAssessment>,
  layerFilter: MapLayerFilter,
  categoryFilter: 'all' | IssueCategory
): WaterIssueReport[] {
  return reports.filter((r) => {
    const risk = riskMap.get(r.id);
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (layerFilter === 'critical_high') {
      return (
        r.source !== 'simulated_drill' &&
        r.status !== 'resolved' &&
        Boolean(risk && (risk.tier === 'critical' || risk.tier === 'high'))
      );
    }
    if (layerFilter === 'pending') {
      return r.source !== 'simulated_drill' && r.status !== 'resolved';
    }
    if (layerFilter === 'observed_only') return r.source === 'field_observation';
    if (layerFilter === 'citizen_only') return r.source === 'citizen_report';
    if (layerFilter === 'simulated_only') return r.source === 'simulated_drill';
    return true;
  });
}

/**
 * Filters reports and partitions them into three strictly sorted queues:
 * - operational: active Observed & Citizen Report incidents (never simulated_drill)
 * - simulated: active Simulated Drill exercises (isolated from operational dispatch)
 * - resolved: archived resolved incidents (both operational & simulated)
 */
export function filterAndPartitionReports(
  reports: WaterIssueReport[],
  riskMap: Map<string, RiskAssessment>,
  wards: WaterWard[],
  filters: QueueFilters
): PartitionedReports {
  const wardMap = new Map(wards.map((w) => [w.id, w]));
  const q = filters.searchQuery.trim().toLowerCase();

  const matched = reports.filter((r) => {
    if (filters.statusFilter !== 'all' && r.status !== filters.statusFilter) return false;
    return matchesNonStatusFilters(r, riskMap.get(r.id), wardMap, filters, q);
  });

  const operational = sortReportsByRiskDescending(
    matched.filter((r) => r.status !== 'resolved' && r.source !== 'simulated_drill'),
    riskMap
  );
  const simulated = sortReportsByRiskDescending(
    matched.filter((r) => r.status !== 'resolved' && r.source === 'simulated_drill'),
    riskMap
  );
  const resolved = sortReportsByRiskDescending(
    matched.filter((r) => r.status === 'resolved'),
    riskMap
  );

  return {
    operational,
    simulated,
    resolved,
    allFiltered: [...operational, ...simulated, ...resolved],
  };
}

export function applyStatusTransition(
  reports: WaterIssueReport[],
  reportId: string,
  nextStatus: IssueStatus,
  timestamp: string,
  note?: string,
  assignedCrew?: string
): { updatedReports: WaterIssueReport[]; updatedReport: WaterIssueReport | null; auditEntry: ActionAuditEntry | null } {
  const target = reports.find((r) => r.id === reportId);
  if (!target) {
    return { updatedReports: reports, updatedReport: null, auditEntry: null };
  }

  // Simulated drills must never store a physical dispatch crew assignment.
  const isSimulated = target.source === 'simulated_drill';
  const effectiveCrew = isSimulated
    ? undefined
    : assignedCrew !== undefined
    ? assignedCrew
    : target.assignedCrew;

  const updatedReport: WaterIssueReport = {
    ...target,
    status: nextStatus,
    updatedAt: timestamp,
    assignedCrew: effectiveCrew,
    resolutionNote: note ?? target.resolutionNote,
  };

  const updatedReports = reports.map((r) => (r.id === reportId ? updatedReport : r));
  const auditEntry: ActionAuditEntry | null =
    target.status !== nextStatus
      ? {
          id: generateAuditId(),
          reportId,
          previousStatus: target.status,
          nextStatus,
          note: note ?? (!isSimulated && assignedCrew ? `Assigned ${assignedCrew}` : ''),
          timestamp,
        }
      : null;

  return { updatedReports, updatedReport, auditEntry };
}

export function computeCityMetrics(
  reports: WaterIssueReport[],
  riskMap: Map<string, RiskAssessment>
): CityMetrics {
  const statusCounts: Record<IssueStatus, number> = {
    reported: 0,
    verified: 0,
    in_progress: 0,
    resolved: 0,
  };
  const operationalStatusCounts: Record<IssueStatus, number> = {
    reported: 0,
    verified: 0,
    in_progress: 0,
    resolved: 0,
  };

  let activeCount = 0;
  let operationalActiveCount = 0;
  let simulatedActiveCount = 0;
  let operationalTotalCount = 0;
  let simulatedTotalCount = 0;
  let operationalResolvedCount = 0;
  let simulatedResolvedCount = 0;
  let criticalOrHighActive = 0;
  let criticalOrHighOperationalActive = 0;
  let criticalOrHighSimulatedActive = 0;
  let pendingSyncCount = 0;

  for (const r of reports) {
    const isSimulated = r.source === 'simulated_drill';
    statusCounts[r.status] += 1;

    if (isSimulated) {
      simulatedTotalCount += 1;
    } else {
      operationalTotalCount += 1;
      operationalStatusCounts[r.status] += 1;
    }

    if (r.status !== 'resolved') {
      activeCount += 1;
      const risk = riskMap.get(r.id);
      const isHighOrCritical = Boolean(risk && (risk.tier === 'critical' || risk.tier === 'high'));
      if (isHighOrCritical) criticalOrHighActive += 1;

      if (isSimulated) {
        simulatedActiveCount += 1;
        if (isHighOrCritical) criticalOrHighSimulatedActive += 1;
      } else {
        operationalActiveCount += 1;
        if (isHighOrCritical) criticalOrHighOperationalActive += 1;
      }
    } else if (isSimulated) {
      simulatedResolvedCount += 1;
    } else {
      operationalResolvedCount += 1;
    }

    if (r.syncState === 'pending_sync') {
      pendingSyncCount += 1;
    }
  }

  const q = computeCityDataQuality(reports);

  return {
    total: reports.length,
    activeCount,
    operationalActiveCount,
    simulatedActiveCount,
    operationalTotalCount,
    simulatedTotalCount,
    resolvedCount: statusCounts.resolved,
    operationalResolvedCount,
    simulatedResolvedCount,
    criticalOrHighActive,
    criticalOrHighOperationalActive,
    criticalOrHighSimulatedActive,
    pendingSyncCount,
    statusCounts,
    operationalStatusCounts,
    quality: {
      ...q,
      verifiedStatusCount: statusCounts.verified,
    },
  };
}

export function simulateWardRisk(
  ward: WaterWard,
  reports: WaterIssueReport[],
  params: SimulationParams
): WardSimulationResult {
  // Exclude simulated drills from operational ward risk pressure calculations.
  const wardReports = reports.filter((r) => r.wardId === ward.id && r.source !== 'simulated_drill');
  const activeWardReports = wardReports.filter((r) => r.status !== 'resolved');

  const computeScore = (
    rainfallMmHr: number,
    drainEfficiencyFactor: number,
    desiltingCoveragePct: number,
    tideLevel: TideLevel
  ) => {
    const rainLoad = clamp((rainfallMmHr / 140) * 44, 0, 48);
    const desiltBoost = (desiltingCoveragePct - 50) * 0.22; // -11 to +11 percentage points
    const effectiveDrainage = clamp(
      ward.drainageEfficiencyPct * drainEfficiencyFactor + desiltBoost,
      15,
      100
    );
    const drainStress = ((100 - effectiveDrainage) / 100) * 32;
    const impermeabilityFactor = (ward.imperviousSurfacePct / 100) * 14;
    const tideFactor =
      ward.elevationM < 6 ? TIDE_PENALTY[tideLevel] : Math.round(TIDE_PENALTY[tideLevel] * 0.45);
    const reportPressure = clamp(activeWardReports.length * 3.5, 0, 14);
    const histLoad = (ward.historicalFloodIndex / 100) * 12;

    const total =
      rainLoad + drainStress + impermeabilityFactor + tideFactor + reportPressure + histLoad - 14;
    return {
      score: clamp(Math.round(total), 5, 100),
      effectiveDrainage: Math.round(effectiveDrainage),
    };
  };

  const baseline = computeScore(
    BASELINE_SIMULATION.rainfallMmHr,
    BASELINE_SIMULATION.drainageEfficiencyPct / 75,
    BASELINE_SIMULATION.desiltingCoveragePct,
    BASELINE_SIMULATION.tideLevel
  );

  const simulated = computeScore(
    params.rainfallMmHr,
    params.drainageEfficiencyPct / 75,
    params.desiltingCoveragePct,
    params.tideLevel
  );

  let primaryDriver = 'Balanced rainfall & drainage capacity';
  if (params.rainfallMmHr >= 110) {
    primaryDriver = `Extreme rainfall (${params.rainfallMmHr} mm/hr)`;
  } else if (simulated.effectiveDrainage < 50) {
    primaryDriver = `Severe drainage bottleneck (${simulated.effectiveDrainage}% eff.)`;
  } else if (params.tideLevel === 'high' && ward.elevationM < 6) {
    primaryDriver = 'High-tide coastal outfall backpressure';
  } else if (params.desiltingCoveragePct >= 80 && simulated.score < baseline.score) {
    primaryDriver = 'Desilting coverage reducing peak stress';
  } else if (activeWardReports.length >= 2) {
    primaryDriver = `${activeWardReports.length} active incident reports compounding risk`;
  }

  return {
    wardId: ward.id,
    wardName: ward.name,
    wardCode: ward.code,
    baselineRisk: baseline.score,
    simulatedRisk: simulated.score,
    delta: simulated.score - baseline.score,
    baselineTier: getRiskTier(baseline.score),
    simulatedTier: getRiskTier(simulated.score),
    reportCount: wardReports.length,
    activeReportCount: activeWardReports.length,
    effectiveDrainagePct: simulated.effectiveDrainage,
    primaryDriver,
  };
}

export function runCitySimulation(
  wards: WaterWard[],
  reports: WaterIssueReport[],
  params: SimulationParams
): {
  wardResults: WardSimulationResult[];
  cityBaselineAvg: number;
  citySimulatedAvg: number;
  cityDelta: number;
  highRiskWardCount: number;
  criticalWardCount: number;
} {
  const wardResults = wards
    .map((ward) => simulateWardRisk(ward, reports, params))
    .sort((a, b) => b.simulatedRisk - a.simulatedRisk);

  const count = wardResults.length || 1;
  const cityBaselineAvg = Math.round(
    wardResults.reduce((acc, w) => acc + w.baselineRisk, 0) / count
  );
  const citySimulatedAvg = Math.round(
    wardResults.reduce((acc, w) => acc + w.simulatedRisk, 0) / count
  );

  return {
    wardResults,
    cityBaselineAvg,
    citySimulatedAvg,
    cityDelta: citySimulatedAvg - cityBaselineAvg,
    highRiskWardCount: wardResults.filter((w) => w.simulatedRisk >= 55).length,
    criticalWardCount: wardResults.filter((w) => w.simulatedRisk >= 75).length,
  };
}

function scoreToQualityLevel(score: number): DataQualityLevel {
  return score >= 75 ? 'high' : score >= 45 ? 'moderate' : 'limited';
}

export function computeCityDataQuality(reports: WaterIssueReport[]): {
  avgScore: number;
  level: DataQualityLevel;
  operationalAvgScore: number;
  operationalLevel: DataQualityLevel;
  operationalCount: number;
  operationalMissingDepthCount: number;
  operationalMissingPhotoCount: number;
  simulatedAvgScore: number;
  simulatedLevel: DataQualityLevel;
  missingDepthCount: number;
  missingPhotoCount: number;
  simulatedCount: number;
  observedCount: number;
  citizenCount: number;
} {
  if (reports.length === 0) {
    return {
      avgScore: 0,
      level: 'limited',
      operationalAvgScore: 0,
      operationalLevel: 'limited',
      operationalCount: 0,
      operationalMissingDepthCount: 0,
      operationalMissingPhotoCount: 0,
      simulatedAvgScore: 0,
      simulatedLevel: 'limited',
      missingDepthCount: 0,
      missingPhotoCount: 0,
      simulatedCount: 0,
      observedCount: 0,
      citizenCount: 0,
    };
  }

  let totalScore = 0;
  let operationalTotalScore = 0;
  let operationalCount = 0;
  let operationalMissingDepthCount = 0;
  let operationalMissingPhotoCount = 0;
  let simulatedTotalScore = 0;
  let missingDepthCount = 0;
  let missingPhotoCount = 0;
  let simulatedCount = 0;
  let observedCount = 0;
  let citizenCount = 0;

  for (const r of reports) {
    const q = evaluateDataQuality(r);
    totalScore += q.score;
    const isDepthMissing = r.waterDepthCm === null;
    const isPhotoMissing = !r.photoDataUrl;
    if (isDepthMissing) missingDepthCount += 1;
    if (isPhotoMissing) missingPhotoCount += 1;

    if (r.source === 'simulated_drill') {
      simulatedCount += 1;
      simulatedTotalScore += q.score;
    } else {
      operationalCount += 1;
      operationalTotalScore += q.score;
      if (isDepthMissing) operationalMissingDepthCount += 1;
      if (isPhotoMissing) operationalMissingPhotoCount += 1;
      if (r.source === 'field_observation') observedCount += 1;
      if (r.source === 'citizen_report') citizenCount += 1;
    }
  }

  const avgScore = Math.round(totalScore / reports.length);
  const operationalAvgScore =
    operationalCount > 0 ? Math.round(operationalTotalScore / operationalCount) : 0;
  const simulatedAvgScore =
    simulatedCount > 0 ? Math.round(simulatedTotalScore / simulatedCount) : 0;

  return {
    avgScore,
    level: scoreToQualityLevel(avgScore),
    operationalAvgScore,
    operationalLevel: scoreToQualityLevel(operationalAvgScore),
    operationalCount,
    operationalMissingDepthCount,
    operationalMissingPhotoCount,
    simulatedAvgScore,
    simulatedLevel: scoreToQualityLevel(simulatedAvgScore),
    missingDepthCount,
    missingPhotoCount,
    simulatedCount,
    observedCount,
    citizenCount,
  };
}

/**
 * Escapes a single CSV cell and neutralizes spreadsheet formula injection
 * (=, +, -, @, tab, CR) on string values while preserving numeric primitives.
 */
export function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '';
  }
  if (typeof val === 'boolean') {
    return val ? 'true' : 'false';
  }

  let s = String(val);
  // Prefix string values that spreadsheet apps may interpret as formulas
  if (/^[\t\r]/.test(s) || /^[\t\r ]*[=+\-@]/.test(s)) {
    s = `'${s}`;
  }
  if (
    s.includes(',') ||
    s.includes('"') ||
    s.includes('\n') ||
    s.includes('\r') ||
    s.includes('\t')
  ) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Generates CSV matching the exact passed records and precomputed riskMap
 * so filtered exports always agree with the displayed UI risk scores.
 */
export function generateReportsCsv(
  reports: WaterIssueReport[],
  wards: WaterWard[],
  riskMap?: Map<string, RiskAssessment>
): string {
  const wardMap = new Map(wards.map((w) => [w.id, w]));
  const effectiveRiskMap = riskMap ?? computeRiskMap(reports, wards);

  const headers = [
    'ID',
    'Title',
    'Ward',
    'Category',
    'Workflow Status',
    'Queue Partition',
    'Source Provenance',
    'Is Simulated',
    'Risk Score',
    'Risk Tier',
    'Score Calculation',
    'Data Quality %',
    'Missing Evidence',
    'Water Depth (cm)',
    'Rainfall (mm/hr)',
    'Drain Blocked %',
    'Latitude',
    'Longitude',
    'Storage State (Local Only)',
    'Created At',
  ];

  const rows = reports.map((r) => {
    const ward = wardMap.get(r.wardId);
    const assessment =
      effectiveRiskMap.get(r.id) ?? calculateIssueRisk(r, ward, r.status === 'resolved' ? 0 : 1);
    return [
      r.id,
      r.title,
      ward ? `${ward.code} - ${ward.name}` : r.wardId,
      CATEGORY_LABELS[r.category],
      STATUS_LABELS[r.status],
      r.status === 'resolved'
        ? 'Resolved'
        : r.source === 'simulated_drill'
        ? 'Simulated Drill Queue'
        : 'Operational Priority Queue',
      SOURCE_LABELS[r.source],
      r.source === 'simulated_drill' ? 'YES' : 'NO',
      assessment.score,
      RISK_TIER_LABELS[assessment.tier],
      assessment.formulaSummary,
      assessment.dataQuality.score,
      assessment.dataQuality.missingFields.join('; ') || 'None',
      r.waterDepthCm ?? 'Missing',
      r.rainfallAtReportMmHr ?? 'Missing',
      r.drainBlockedPct ?? 'Missing',
      Number(r.latitude.toFixed(5)),
      Number(r.longitude.toFixed(5)),
      r.syncState === 'pending_sync' ? 'local_queue' : 'local_saved',
      r.createdAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
