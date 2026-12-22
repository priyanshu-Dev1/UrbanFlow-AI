export type IssueCategory =
  | 'waterlogging'
  | 'drainage_blockage'
  | 'sewer_overflow'
  | 'road_submersion'
  | 'pump_failure';

export type IssueStatus = 'reported' | 'verified' | 'in_progress' | 'resolved';

export type DataSourceType = 'field_observation' | 'citizen_report' | 'simulated_drill';

export type RiskTier = 'critical' | 'high' | 'moderate' | 'low';

export type DataQualityLevel = 'high' | 'moderate' | 'limited';

export type TideLevel = 'low' | 'moderate' | 'high';

export type NavSection = 'dashboard' | 'map' | 'report' | 'analytics' | 'actions';

export interface WaterWard {
  id: string;
  code: string;
  name: string;
  center: [number, number];
  baselineRainfallMmHr: number;
  drainageEfficiencyPct: number; // 0-100 baseline capacity
  historicalFloodIndex: number; // 0-100 historical vulnerability
  imperviousSurfacePct: number; // 0-100 concrete/asphalt share
  populationDensityBand: 'very_high' | 'high' | 'moderate';
  elevationM: number;
}

export interface WaterIssueReport {
  id: string;
  title: string;
  wardId: string;
  category: IssueCategory;
  status: IssueStatus;
  source: DataSourceType;
  waterDepthCm: number | null; // null represents missing observation
  latitude: number;
  longitude: number;
  addressNote: string;
  description: string;
  photoDataUrl: string | null;
  photoCaption?: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  rainfallAtReportMmHr: number | null;
  drainBlockedPct: number | null;
  syncState: 'synced' | 'local_saved' | 'pending_sync'; // 'synced' retained only for legacy local records; no remote server sync exists
  assignedCrew?: string;
  resolutionNote?: string;
}

export interface RiskFactorBreakdown {
  label: string;
  points: number;
  maxPoints: number;
  detail: string;
  isFallback?: boolean;
}

export interface RiskAssessment {
  score: number; // 0-100 (clamped)
  rawTotal: number; // exact un-clamped sum of factor points
  formulaSummary: string; // transparent arithmetic equation
  modelDisclaimer: string; // honest note that this is a heuristic rule-based model
  tier: RiskTier;
  factors: RiskFactorBreakdown[];
  rationale: string[];
  recommendedAction: string;
  targetSlaHours: number;
  dataQuality: DataQualityResult;
}

export interface DataQualityResult {
  score: number; // 0-100
  level: DataQualityLevel;
  missingFields: string[];
  verifiedSignals: string[];
  provenanceSummary: string;
}

export interface QueueFilters {
  statusFilter: 'all' | IssueStatus;
  tierFilter: 'all' | RiskTier;
  sourceFilter: 'all' | DataSourceType;
  wardFilter: string;
  searchQuery: string;
}

export type MapLayerFilter =
  | 'all'
  | 'critical_high'
  | 'pending'
  | 'observed_only'
  | 'citizen_only'
  | 'simulated_only';

export interface PartitionedReports {
  operational: WaterIssueReport[];
  simulated: WaterIssueReport[];
  resolved: WaterIssueReport[];
  allFiltered: WaterIssueReport[];
}

export interface CityMetrics {
  total: number;
  activeCount: number;
  operationalActiveCount: number;
  simulatedActiveCount: number;
  operationalTotalCount: number;
  simulatedTotalCount: number;
  resolvedCount: number;
  operationalResolvedCount: number;
  simulatedResolvedCount: number;
  criticalOrHighActive: number;
  criticalOrHighOperationalActive: number;
  criticalOrHighSimulatedActive: number;
  pendingSyncCount: number;
  statusCounts: Record<IssueStatus, number>;
  operationalStatusCounts: Record<IssueStatus, number>;
  quality: {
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
    verifiedStatusCount: number;
  };
}

export interface SimulationParams {
  rainfallMmHr: number; // 0-180
  drainageEfficiencyPct: number; // 20-100 (relative multiplier to ward baseline)
  desiltingCoveragePct: number; // 0-100
  tideLevel: TideLevel;
}

export interface WardSimulationResult {
  wardId: string;
  wardName: string;
  wardCode: string;
  baselineRisk: number;
  simulatedRisk: number;
  delta: number;
  baselineTier: RiskTier;
  simulatedTier: RiskTier;
  reportCount: number;
  activeReportCount: number;
  effectiveDrainagePct: number;
  primaryDriver: string;
}

export interface SavedScenario {
  id: string;
  name: string;
  createdAt: string;
  params: SimulationParams;
  cityBaselineAvg: number;
  citySimulatedAvg: number;
  highRiskWardCount: number;
}

export interface ActionAuditEntry {
  id: string;
  reportId: string;
  previousStatus: IssueStatus;
  nextStatus: IssueStatus;
  note: string;
  timestamp: string;
}
