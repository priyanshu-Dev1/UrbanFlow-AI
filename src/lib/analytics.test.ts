import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOURCE_LABELS,
  STATUS_LABELS,
  applyStatusTransition,
  calculateIssueRisk,
  computeCityDataQuality,
  computeCityMetrics,
  computeFilteredStatusCounts,
  computeRiskMap,
  escapeCsvCell,
  evaluateDataQuality,
  filterAndPartitionReports,
  filterMapReports,
  generateReportId,
  generateReportsCsv,
  generateScenarioId,
  getRiskTier,
  getWardMapCounts,
  isValidDrainBlockedPct,
  isValidLatitude,
  isValidLongitude,
  isValidRainfallMmHr,
  isValidWaterDepthCm,
  parseStrictNumber,
  runCitySimulation,
  simulateWardRisk,
  sortReportsByRiskDescending,
} from './analytics';
import { SEED_REPORTS, SEED_SCENARIOS, SEED_WARDS, buildSeedScenarios } from './seedData';
import type { RiskAssessment, WaterIssueReport, WaterWard } from '../types/water';

const sampleWard: WaterWard = {
  id: 'w-fsouth',
  code: 'F/N',
  name: 'Sion & Matunga',
  center: [19.0392, 72.8619],
  baselineRainfallMmHr: 72,
  drainageEfficiencyPct: 50,
  historicalFloodIndex: 86,
  imperviousSurfacePct: 89,
  populationDensityBand: 'very_high',
  elevationM: 3.8,
};

const completeReport: WaterIssueReport = {
  id: 'UF-101',
  title: 'Hindmata Junction waterlogging',
  wardId: 'w-fsouth',
  category: 'road_submersion',
  status: 'reported',
  source: 'field_observation',
  waterDepthCm: 48,
  latitude: 19.0076,
  longitude: 72.8423,
  addressNote: 'Dr Babasaheb Ambedkar Rd',
  description: 'Lane submerged across 120m stretch.',
  photoDataUrl: 'data:image/jpeg;base64,abc',
  reportedBy: 'Civic Team',
  createdAt: '2026-07-18T08:15:00Z',
  updatedAt: '2026-07-18T08:15:00Z',
  rainfallAtReportMmHr: 96,
  drainBlockedPct: 78,
  syncState: 'synced',
};

const sparseReport: WaterIssueReport = {
  ...completeReport,
  id: 'UF-102',
  source: 'citizen_report',
  waterDepthCm: null,
  photoDataUrl: null,
  rainfallAtReportMmHr: null,
  drainBlockedPct: null,
};

function makeStubAssessment(score: number): RiskAssessment {
  return {
    score,
    rawTotal: score,
    formulaSummary: `${score} = ${score} / 100`,
    modelDisclaimer: 'Heuristic test stub',
    tier: getRiskTier(score),
    factors: [],
    rationale: [],
    recommendedAction: 'Test action',
    targetSlaHours: 2,
    dataQuality: {
      score: 60,
      level: 'moderate',
      missingFields: [],
      verifiedSignals: [],
      provenanceSummary: 'Test',
    },
  };
}

test('getRiskTier maps score bands accurately', () => {
  assert.equal(getRiskTier(82), 'critical');
  assert.equal(getRiskTier(60), 'high');
  assert.equal(getRiskTier(40), 'moderate');
  assert.equal(getRiskTier(18), 'low');
});

test('source provenance labels are strictly distinct from workflow status labels', () => {
  assert.equal(SOURCE_LABELS.field_observation, 'Observed');
  assert.equal(SOURCE_LABELS.citizen_report, 'Citizen Report');
  assert.equal(SOURCE_LABELS.simulated_drill, 'Simulated');

  const sourceValues = new Set(Object.values(SOURCE_LABELS));
  for (const statusLabel of Object.values(STATUS_LABELS)) {
    assert.ok(
      !sourceValues.has(statusLabel),
      `Source label collides with workflow status label "${statusLabel}"`
    );
  }
});

test('simulated incidents never enter operational queue and both queues sort strictly descending', () => {
  const op75: WaterIssueReport = {
    ...completeReport,
    id: 'OP-75',
    source: 'citizen_report',
    status: 'verified',
  };
  const op82: WaterIssueReport = {
    ...completeReport,
    id: 'OP-82',
    source: 'field_observation',
    status: 'reported',
  };
  const op80: WaterIssueReport = {
    ...completeReport,
    id: 'OP-80',
    source: 'field_observation',
    status: 'in_progress',
  };
  const sim92: WaterIssueReport = {
    ...completeReport,
    id: 'SIM-92',
    source: 'simulated_drill',
    status: 'reported',
  };
  const sim88: WaterIssueReport = {
    ...completeReport,
    id: 'SIM-88',
    source: 'simulated_drill',
    status: 'verified',
  };
  const resolved99: WaterIssueReport = {
    ...completeReport,
    id: 'RES-99',
    source: 'field_observation',
    status: 'resolved',
  };
  const simResolved50: WaterIssueReport = {
    ...completeReport,
    id: 'SIM-RES-50',
    source: 'simulated_drill',
    status: 'resolved',
  };

  const riskMap = new Map<string, RiskAssessment>([
    ['OP-75', makeStubAssessment(75)],
    ['OP-80', makeStubAssessment(80)],
    ['OP-82', makeStubAssessment(82)],
    ['SIM-88', makeStubAssessment(88)],
    ['SIM-92', makeStubAssessment(92)],
    ['RES-99', makeStubAssessment(99)],
    ['SIM-RES-50', makeStubAssessment(50)],
  ]);

  const input = [op75, sim88, resolved99, op80, sim92, op82, simResolved50];
  const partitioned = filterAndPartitionReports(input, riskMap, [sampleWard], {
    statusFilter: 'all',
    tierFilter: 'all',
    sourceFilter: 'all',
    wardFilter: 'all',
    searchQuery: '',
  });

  // Operational queue MUST exclude all simulated drills and resolved items, sorted descending
  assert.deepEqual(
    partitioned.operational.map((r) => r.id),
    ['OP-82', 'OP-80', 'OP-75']
  );
  assert.ok(partitioned.operational.every((r) => r.source !== 'simulated_drill'));

  // Simulated drill queue MUST contain ONLY active simulated drills, sorted descending
  assert.deepEqual(
    partitioned.simulated.map((r) => r.id),
    ['SIM-92', 'SIM-88']
  );
  assert.ok(partitioned.simulated.every((r) => r.source === 'simulated_drill'));

  // Resolved archive stays isolated and sorted descending
  assert.deepEqual(
    partitioned.resolved.map((r) => r.id),
    ['RES-99', 'SIM-RES-50']
  );

  // Explicit sourceFilter='simulated_drill' still MUST NOT leak into operational queue
  const simOnly = filterAndPartitionReports(input, riskMap, [sampleWard], {
    statusFilter: 'all',
    tierFilter: 'all',
    sourceFilter: 'simulated_drill',
    wardFilter: 'all',
    searchQuery: '',
  });
  assert.equal(simOnly.operational.length, 0);
  assert.deepEqual(
    simOnly.simulated.map((r) => r.id),
    ['SIM-92', 'SIM-88']
  );

  // Direct risk sorter remains strictly descending across mixed inputs
  assert.deepEqual(
    sortReportsByRiskDescending([op80, op82, sim88], riskMap).map((r) => r.id),
    ['SIM-88', 'OP-82', 'OP-80']
  );
});

test('seed dataset separates operational (8) and simulated (2) queues with descending sort and matching metrics', () => {
  const riskMap = computeRiskMap(SEED_REPORTS, SEED_WARDS);
  const metrics = computeCityMetrics(SEED_REPORTS, riskMap);
  const partitioned = filterAndPartitionReports(SEED_REPORTS, riskMap, SEED_WARDS, {
    statusFilter: 'all',
    tierFilter: 'all',
    sourceFilter: 'all',
    wardFilter: 'all',
    searchQuery: '',
  });

  // Metrics agree 1:1 with partitioned queue lengths
  assert.equal(metrics.operationalActiveCount, partitioned.operational.length);
  assert.equal(metrics.simulatedActiveCount, partitioned.simulated.length);
  assert.equal(metrics.resolvedCount, partitioned.resolved.length);
  assert.equal(metrics.activeCount, metrics.operationalActiveCount + metrics.simulatedActiveCount);
  assert.equal(
    metrics.total,
    metrics.operationalActiveCount + metrics.simulatedActiveCount + metrics.resolvedCount
  );

  // No simulated drill can ever appear in operational queue
  assert.ok(partitioned.operational.every((r) => r.source !== 'simulated_drill'));
  assert.ok(partitioned.simulated.every((r) => r.source === 'simulated_drill'));
  assert.ok(partitioned.simulated.some((r) => r.id === 'UF-2407'));
  assert.ok(partitioned.simulated.some((r) => r.id === 'UF-2409'));

  // Verify operational queue strictly descending
  const opScores = partitioned.operational.map((r) => riskMap.get(r.id)!.score);
  assert.equal(partitioned.operational[0].id, 'UF-2404');
  for (let i = 1; i < opScores.length; i += 1) {
    assert.ok(opScores[i - 1] >= opScores[i]);
  }

  // Verify simulated drill queue strictly descending (UF-2407 above UF-2409)
  const simScores = partitioned.simulated.map((r) => riskMap.get(r.id)!.score);
  assert.equal(partitioned.simulated[0].id, 'UF-2407');
  assert.equal(partitioned.simulated[1].id, 'UF-2409');
  assert.ok(simScores[0] >= simScores[1]);
});

test('simulated drills never generate physical crew dispatch instructions or accept crew assignment', () => {
  const drill: WaterIssueReport = {
    ...completeReport,
    id: 'UF-SIM-1',
    source: 'simulated_drill',
    category: 'pump_failure',
    status: 'reported',
  };
  const activeRisk = calculateIssueRisk(drill, sampleWard, 1);
  assert.ok(activeRisk.recommendedAction.toLowerCase().includes('emergency response plan'));
  assert.ok(!activeRisk.recommendedAction.toLowerCase().includes('mobilize'));
  assert.ok(!activeRisk.recommendedAction.toLowerCase().includes('deploy'));
  assert.ok(!activeRisk.recommendedAction.toLowerCase().includes('dispatch'));

  const resolvedRisk = calculateIssueRisk({ ...drill, status: 'resolved' }, sampleWard, 0);
  assert.ok(resolvedRisk.recommendedAction.toLowerCase().includes('playbook'));
  assert.ok(!resolvedRisk.recommendedAction.toLowerCase().includes('monitor drainage inlet'));

  // Attempting to assign a crew to a simulated drill must be ignored
  const transition = applyStatusTransition(
    [drill],
    'UF-SIM-1',
    'in_progress',
    '2026-07-19T12:00:00.000Z',
    'Tabletop exercise started',
    'Pump Crew B-4'
  );
  assert.equal(transition.updatedReport?.assignedCrew, undefined);
});

test('simulated drills do not inflate operational ward cluster density or ward risk simulations', () => {
  const opOnly = [completeReport];
  const withDrill = [
    completeReport,
    { ...completeReport, id: 'UF-DRILL-A', source: 'simulated_drill' as const },
    { ...completeReport, id: 'UF-DRILL-B', source: 'simulated_drill' as const },
  ];

  const riskWithoutDrills = computeRiskMap(opOnly, [sampleWard]).get(completeReport.id)!;
  const riskWithDrills = computeRiskMap(withDrill, [sampleWard]).get(completeReport.id)!;
  assert.equal(riskWithDrills.score, riskWithoutDrills.score);

  const simParams = {
    rainfallMmHr: 95,
    drainageEfficiencyPct: 65,
    desiltingCoveragePct: 50,
    tideLevel: 'high' as const,
  };
  const simWithoutDrills = simulateWardRisk(sampleWard, opOnly, simParams);
  const simWithDrills = simulateWardRisk(sampleWard, withDrill, simParams);
  assert.equal(simWithDrills.simulatedRisk, simWithoutDrills.simulatedRisk);
  assert.equal(simWithDrills.activeReportCount, 1);
});

test('filtering and status transitions keep queues separated and counts aligned', () => {
  const initialRiskMap = computeRiskMap(SEED_REPORTS, SEED_WARDS);
  const metricsBefore = computeCityMetrics(SEED_REPORTS, initialRiskMap);

  // Resolve top simulated drill (UF-2407)
  const { updatedReports, auditEntry } = applyStatusTransition(
    SEED_REPORTS,
    'UF-2407',
    'resolved',
    '2026-07-19T10:00:00.000Z',
    'Drill completed'
  );
  assert.ok(auditEntry);
  assert.equal(auditEntry.previousStatus, 'reported');
  assert.equal(auditEntry.nextStatus, 'resolved');

  const updatedRiskMap = computeRiskMap(updatedReports, SEED_WARDS);
  const metricsAfter = computeCityMetrics(updatedReports, updatedRiskMap);
  assert.equal(metricsAfter.simulatedActiveCount, metricsBefore.simulatedActiveCount - 1);
  assert.equal(metricsAfter.operationalActiveCount, metricsBefore.operationalActiveCount);
  assert.equal(metricsAfter.resolvedCount, metricsBefore.resolvedCount + 1);

  const partitioned = filterAndPartitionReports(updatedReports, updatedRiskMap, SEED_WARDS, {
    statusFilter: 'all',
    tierFilter: 'all',
    sourceFilter: 'all',
    wardFilter: 'all',
    searchQuery: '',
  });
  assert.ok(!partitioned.simulated.some((r) => r.id === 'UF-2407'));
  assert.ok(!partitioned.operational.some((r) => r.id === 'UF-2407'));
  assert.ok(partitioned.resolved.some((r) => r.id === 'UF-2407'));

  // Filtering by Ward F/N preserves descending order in both queues
  const wardFiltered = filterAndPartitionReports(updatedReports, updatedRiskMap, SEED_WARDS, {
    statusFilter: 'all',
    tierFilter: 'all',
    sourceFilter: 'all',
    wardFilter: 'w-fsouth',
    searchQuery: '',
  });
  const opWardScores = wardFiltered.operational.map((r) => updatedRiskMap.get(r.id)!.score);
  for (let i = 1; i < opWardScores.length; i += 1) {
    assert.ok(opWardScores[i - 1] >= opWardScores[i]);
  }
});

test('evaluateDataQuality never treats unverified citizen report as independently verified', () => {
  const high = evaluateDataQuality(completeReport);
  assert.equal(high.level, 'high');
  assert.equal(high.score, 100);
  assert.equal(high.missingFields.length, 0);

  const unverifiedCitizen = evaluateDataQuality(sparseReport);
  assert.equal(unverifiedCitizen.level, 'limited');
  assert.ok(unverifiedCitizen.missingFields.includes('Water depth (cm)'));
  assert.ok(unverifiedCitizen.missingFields.includes('Photo evidence'));
  assert.ok(
    unverifiedCitizen.missingFields.some((f) => f.toLowerCase().includes('citizen report'))
  );
  assert.ok(
    unverifiedCitizen.provenanceSummary.toLowerCase().includes('not independently verified')
  );

  // Operator status "verified" preserves Citizen Report provenance label
  const operatorReviewed = evaluateDataQuality({ ...sparseReport, status: 'verified' });
  assert.ok(operatorReviewed.provenanceSummary.includes('still labelled Citizen Report'));
});

test('evaluateDataQuality caps simulated drill confidence clearly', () => {
  const drill: WaterIssueReport = { ...completeReport, source: 'simulated_drill' };
  const q = evaluateDataQuality(drill);
  assert.ok(q.score <= 60);
  assert.ok(q.missingFields.some((f) => f.includes('simulated')));
  assert.ok(q.provenanceSummary.toLowerCase().includes('simulated'));
});

test('calculateIssueRisk explanation sum equals rawTotal, avoids invented values, and flags fallbacks', () => {
  const active = calculateIssueRisk(completeReport, sampleWard, 3);
  const sumComplete = active.factors.reduce((acc, f) => acc + f.points, 0);
  assert.equal(sumComplete, active.rawTotal);
  assert.equal(active.score, Math.min(100, Math.max(0, sumComplete)));
  assert.ok(active.formulaSummary.includes(`= ${active.score} / 100`));
  assert.ok(active.modelDisclaimer.toLowerCase().includes('heuristic'));

  const missingDepthAndBlock = calculateIssueRisk(sparseReport, sampleWard, 2);
  const sumSparse = missingDepthAndBlock.factors.reduce((acc, f) => acc + f.points, 0);
  assert.equal(sumSparse, missingDepthAndBlock.rawTotal);
  const depthFactor = missingDepthAndBlock.factors.find((f) => f.label === 'Depth & Blockage');
  const rainFactor = missingDepthAndBlock.factors.find((f) => f.label === 'Rainfall Load');
  assert.equal(depthFactor?.isFallback, true);
  assert.equal(rainFactor?.isFallback, true);
  assert.ok(!depthFactor?.detail.includes('est. 35'));

  const resolved = calculateIssueRisk({ ...completeReport, status: 'resolved' }, sampleWard, 1);
  assert.equal(resolved.tier, 'low');
  assert.ok(resolved.score < active.score);
  assert.ok(resolved.formulaSummary.includes('residual monitoring score'));
});

test('simulateWardRisk increases risk under extreme rainfall & high tide and lowers with desilting', () => {
  const baseline = simulateWardRisk(sampleWard, [completeReport], {
    rainfallMmHr: 65,
    drainageEfficiencyPct: 75,
    desiltingCoveragePct: 55,
    tideLevel: 'moderate',
  });

  const storm = simulateWardRisk(sampleWard, [completeReport], {
    rainfallMmHr: 150,
    drainageEfficiencyPct: 40,
    desiltingCoveragePct: 20,
    tideLevel: 'high',
  });

  const mitigated = simulateWardRisk(sampleWard, [completeReport], {
    rainfallMmHr: 65,
    drainageEfficiencyPct: 95,
    desiltingCoveragePct: 95,
    tideLevel: 'low',
  });

  assert.equal(baseline.delta, 0);
  assert.ok(storm.simulatedRisk > baseline.simulatedRisk);
  assert.ok(mitigated.simulatedRisk < baseline.simulatedRisk);
  assert.ok(storm.delta > 0);
});

test('runCitySimulation computes aggregate city averages and risk counts', () => {
  const result = runCitySimulation([sampleWard], [completeReport, sparseReport], {
    rainfallMmHr: 130,
    drainageEfficiencyPct: 55,
    desiltingCoveragePct: 35,
    tideLevel: 'high',
  });
  assert.equal(result.wardResults.length, 1);
  assert.equal(result.cityDelta, result.citySimulatedAvg - result.cityBaselineAvg);
  assert.ok(result.highRiskWardCount === 1);
});

test('computeCityDataQuality and generateReportsCsv agree with precomputed riskMap and queue partition', () => {
  const drill: WaterIssueReport = { ...completeReport, id: 'UF-103', source: 'simulated_drill' };
  const summary = computeCityDataQuality([completeReport, sparseReport, drill]);
  assert.equal(summary.observedCount, 1);
  assert.equal(summary.citizenCount, 1);
  assert.equal(summary.simulatedCount, 1);
  assert.equal(summary.missingDepthCount, 1);
  assert.equal(summary.missingPhotoCount, 1);

  const fullRiskMap = computeRiskMap(SEED_REPORTS, SEED_WARDS);
  const subset = SEED_REPORTS.filter((r) => r.id === 'UF-2407' || r.id === 'UF-2405');
  const csv = generateReportsCsv(subset, SEED_WARDS, fullRiskMap);
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].includes('Score Calculation'));
  assert.ok(lines[0].includes('Is Simulated'));

  const citizenLine = lines.find((l) => l.startsWith('UF-2405,'))!;
  const drillLine = lines.find((l) => l.startsWith('UF-2407,'))!;
  assert.ok(citizenLine.includes(',Operational Priority Queue,Citizen Report,NO,'));
  assert.ok(drillLine.includes(',Simulated Drill Queue,Simulated,YES,'));
  assert.ok(drillLine.includes(`,${fullRiskMap.get('UF-2407')!.score},`));
});

test('parseStrictNumber and numeric boundary validators reject malformed and out-of-range inputs', () => {
  assert.equal(parseStrictNumber('19.076'), 19.076);
  assert.equal(parseStrictNumber(' -72.85 '), -72.85);
  assert.equal(parseStrictNumber('.5'), 0.5);
  assert.equal(parseStrictNumber('12.'), 12);

  // Reject trailing garbage, whitespace inside, scientific notation, Infinity/NaN, empty
  assert.equal(parseStrictNumber('12abc'), null);
  assert.equal(parseStrictNumber('19.07 N'), null);
  assert.equal(parseStrictNumber('1e5'), null);
  assert.equal(parseStrictNumber('Infinity'), null);
  assert.equal(parseStrictNumber('NaN'), null);
  assert.equal(parseStrictNumber(''), null);
  assert.equal(parseStrictNumber('   '), null);
  assert.equal(parseStrictNumber('12..3'), null);

  assert.equal(isValidLatitude(-90), true);
  assert.equal(isValidLatitude(90), true);
  assert.equal(isValidLatitude(90.001), false);
  assert.equal(isValidLatitude(-90.001), false);
  assert.equal(isValidLatitude(999), false);

  assert.equal(isValidLongitude(-180), true);
  assert.equal(isValidLongitude(180), true);
  assert.equal(isValidLongitude(180.001), false);
  assert.equal(isValidLongitude(-180.001), false);

  assert.equal(isValidWaterDepthCm(0), true);
  assert.equal(isValidWaterDepthCm(300), true);
  assert.equal(isValidWaterDepthCm(301), false);
  assert.equal(isValidWaterDepthCm(-1), false);

  assert.equal(isValidRainfallMmHr(0), true);
  assert.equal(isValidRainfallMmHr(400), true);
  assert.equal(isValidRainfallMmHr(500), false);
  assert.equal(isValidRainfallMmHr(-5), false);

  assert.equal(isValidDrainBlockedPct(0), true);
  assert.equal(isValidDrainBlockedPct(100), true);
  assert.equal(isValidDrainBlockedPct(150), false);
  assert.equal(isValidDrainBlockedPct(-0.1), false);
});

test('evaluateDataQuality refuses to award checkmarks for out-of-range numeric values', () => {
  const invalidReport: WaterIssueReport = {
    ...completeReport,
    latitude: 999,
    longitude: 190,
    waterDepthCm: 350,
    rainfallAtReportMmHr: 500,
    drainBlockedPct: 150,
    photoDataUrl: null,
  };
  const q = evaluateDataQuality(invalidReport);
  assert.ok(!q.verifiedSignals.includes('Coordinates provided'));
  assert.ok(!q.verifiedSignals.includes('Water depth measurement'));
  assert.ok(!q.verifiedSignals.includes('Rainfall reading'));
  assert.ok(!q.verifiedSignals.includes('Drain blockage estimate'));
  assert.ok(q.missingFields.some((f) => f.includes('Valid GPS')));
  assert.ok(q.missingFields.some((f) => f.includes('Valid water depth')));
  assert.ok(q.missingFields.some((f) => f.includes('Valid rainfall')));
  assert.ok(q.missingFields.some((f) => f.includes('Valid drain blockage')));
  assert.equal(q.score, 10); // Only field_observation source signal remains

  // Risk calculation also treats invalid measurements as fallback rather than scoring 500mm/150%
  const risk = calculateIssueRisk(invalidReport, sampleWard, 1);
  const depthFactor = risk.factors.find((f) => f.label === 'Depth & Blockage');
  const rainFactor = risk.factors.find((f) => f.label === 'Rainfall Load');
  assert.equal(depthFactor?.isFallback, true);
  assert.equal(rainFactor?.isFallback, true);
});

test('generateReportId and generateScenarioId produce collision-safe IDs with fallback', () => {
  const ids = new Set<string>();
  for (let i = 0; i < 500; i += 1) {
    const id = generateReportId(ids);
    assert.match(id, /^UF-[0-9A-F]{8}$/);
    assert.ok(!ids.has(id));
    ids.add(id);
  }

  const scenIds = new Set<string>();
  for (let i = 0; i < 100; i += 1) {
    const sid = generateScenarioId(scenIds);
    assert.match(sid, /^scen-[0-9a-f]{8}$/);
    assert.ok(!scenIds.has(sid));
    scenIds.add(sid);
  }

  // Test fallback when randomUUID is absent
  const origCrypto = globalThis.crypto;
  const origRandomUUID = origCrypto?.randomUUID;
  try {
    if (origCrypto) {
      Object.defineProperty(origCrypto, 'randomUUID', {
        value: undefined,
        configurable: true,
      });
    }
    const fallbackId = generateReportId(ids);
    assert.match(fallbackId, /^UF-[0-9A-F]{8}$/);
    assert.ok(!ids.has(fallbackId));
  } finally {
    if (origCrypto && origRandomUUID !== undefined) {
      Object.defineProperty(origCrypto, 'randomUUID', {
        value: origRandomUUID,
        configurable: true,
      });
    }
  }
});

test('computeFilteredStatusCounts matches selected non-status filters accurately', () => {
  const riskMap = computeRiskMap(SEED_REPORTS, SEED_WARDS);

  const simCounts = computeFilteredStatusCounts(SEED_REPORTS, riskMap, SEED_WARDS, {
    tierFilter: 'all',
    sourceFilter: 'simulated_drill',
    wardFilter: 'all',
    searchQuery: '',
  });
  assert.equal(simCounts.all, 2);
  assert.equal(simCounts.reported, 2);
  assert.equal(simCounts.verified, 0);
  assert.equal(simCounts.in_progress, 0);
  assert.equal(simCounts.resolved, 0);

  const citizenCounts = computeFilteredStatusCounts(SEED_REPORTS, riskMap, SEED_WARDS, {
    tierFilter: 'all',
    sourceFilter: 'citizen_report',
    wardFilter: 'all',
    searchQuery: '',
  });
  assert.equal(citizenCounts.all, 3);
  assert.equal(citizenCounts.reported, 2);
  assert.equal(citizenCounts.verified, 1);
  assert.equal(citizenCounts.in_progress, 0);
  assert.equal(citizenCounts.resolved, 0);

  const wardCounts = computeFilteredStatusCounts(SEED_REPORTS, riskMap, SEED_WARDS, {
    tierFilter: 'all',
    sourceFilter: 'all',
    wardFilter: 'w-fsouth',
    searchQuery: '',
  });
  assert.equal(wardCounts.all, 3);
});

test('City Risk Map excludes simulated drills from operational counts/views and filters citizen reports', () => {
  const riskMap = computeRiskMap(SEED_REPORTS, SEED_WARDS);

  // Ward F/N has UF-2402 (observed), UF-2405 (citizen), and UF-2407 (simulated drill)
  const wardFN = getWardMapCounts(SEED_REPORTS, 'w-fsouth');
  assert.equal(wardFN.activeOperationalCount, 2);
  assert.equal(wardFN.activeSimulatedCount, 1);

  const criticalHigh = filterMapReports(SEED_REPORTS, riskMap, 'critical_high', 'all');
  assert.ok(criticalHigh.length > 0);
  assert.ok(criticalHigh.every((r) => r.source !== 'simulated_drill' && r.status !== 'resolved'));

  const pending = filterMapReports(SEED_REPORTS, riskMap, 'pending', 'all');
  assert.equal(pending.length, 8);
  assert.ok(pending.every((r) => r.source !== 'simulated_drill' && r.status !== 'resolved'));

  const citizenOnly = filterMapReports(SEED_REPORTS, riskMap, 'citizen_only', 'all');
  assert.equal(citizenOnly.length, 3);
  assert.ok(citizenOnly.every((r) => r.source === 'citizen_report'));

  const simulatedOnly = filterMapReports(SEED_REPORTS, riskMap, 'simulated_only', 'all');
  assert.equal(simulatedOnly.length, 2);
  assert.ok(simulatedOnly.every((r) => r.source === 'simulated_drill'));
});

test('computeCityDataQuality calculates operational index independently of simulated drills', () => {
  const opOnlyQuality = computeCityDataQuality([completeReport]);
  const withDrillsQuality = computeCityDataQuality([
    completeReport,
    {
      ...completeReport,
      id: 'DRILL-LOW',
      source: 'simulated_drill',
      waterDepthCm: null,
      photoDataUrl: null,
      rainfallAtReportMmHr: null,
      drainBlockedPct: null,
    },
  ]);

  assert.equal(opOnlyQuality.operationalAvgScore, 100);
  assert.equal(withDrillsQuality.operationalAvgScore, 100);
  assert.equal(withDrillsQuality.operationalCount, 1);
  assert.equal(withDrillsQuality.operationalMissingDepthCount, 0);
  assert.equal(withDrillsQuality.operationalMissingPhotoCount, 0);
  assert.equal(withDrillsQuality.simulatedCount, 1);
  assert.ok(withDrillsQuality.simulatedAvgScore <= 60);
  assert.ok(withDrillsQuality.avgScore < withDrillsQuality.operationalAvgScore);
});

test('escapeCsvCell and generateReportsCsv neutralize spreadsheet formula injection while keeping numbers', () => {
  assert.equal(escapeCsvCell('=CMD|\' /C calc\'!A0'), `'=CMD|' /C calc'!A0`);
  assert.equal(escapeCsvCell('+1+1'), `'+1+1`);
  assert.equal(escapeCsvCell('-2+3'), `'-2+3`);
  assert.equal(escapeCsvCell('@SUM(1+1)'), `'@SUM(1+1)`);
  assert.equal(escapeCsvCell('\t=1+1'), `"'\t=1+1"`);
  assert.equal(escapeCsvCell('\r=1+1'), `"'\r=1+1"`);
  assert.equal(escapeCsvCell(' =SUM(A1:A2)'), `' =SUM(A1:A2)`);
  assert.equal(escapeCsvCell(-73.985), '-73.985');

  const malicious: WaterIssueReport = {
    ...completeReport,
    id: 'UF-CSV1',
    title: '=HYPERLINK("http://evil.example","Click")',
    latitude: 19.076,
    longitude: -72.868,
    syncState: 'pending_sync',
  };
  const csv = generateReportsCsv([malicious], [sampleWard]);
  assert.ok(csv.includes('Storage State (Local Only)'));
  assert.ok(csv.includes(`"'=HYPERLINK(""http://evil.example"",""Click"")"`));
  assert.ok(csv.includes(',-72.868,'));
  assert.ok(csv.includes(',local_queue,'));
});

test('SEED_SCENARIOS match shared runCitySimulation calculations dynamically', () => {
  const rebuilt = buildSeedScenarios(SEED_WARDS, SEED_REPORTS);
  assert.equal(SEED_SCENARIOS.length, 1);
  const scen = SEED_SCENARIOS[0];
  const live = runCitySimulation(SEED_WARDS, SEED_REPORTS, scen.params);
  assert.equal(scen.cityBaselineAvg, live.cityBaselineAvg);
  assert.equal(scen.citySimulatedAvg, live.citySimulatedAvg);
  assert.equal(scen.highRiskWardCount, live.highRiskWardCount);
  assert.equal(rebuilt[0].cityBaselineAvg, live.cityBaselineAvg);
  assert.notEqual(scen.cityBaselineAvg, 57); // Previously stale hardcoded value
});
