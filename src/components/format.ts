import type { DataQualityLevel, DataSourceType, IssueStatus, RiskTier } from '../types/water';

export function getRiskTextColor(tier: RiskTier): string {
  switch (tier) {
    case 'critical':
      return 'text-red-400';
    case 'high':
      return 'text-amber-400';
    case 'moderate':
      return 'text-sky-400';
    case 'low':
    default:
      return 'text-emerald-400';
  }
}

export function getRiskHex(tier: RiskTier): string {
  switch (tier) {
    case 'critical':
      return '#EF4444';
    case 'high':
      return '#F59E0B';
    case 'moderate':
      return '#38BDF8';
    case 'low':
    default:
      return '#22C55E';
  }
}

export function getStatusTextColor(status: IssueStatus): string {
  switch (status) {
    case 'resolved':
      return 'text-emerald-400';
    case 'in_progress':
      return 'text-sky-400';
    case 'verified':
      return 'text-amber-400';
    case 'reported':
    default:
      return 'text-slate-300';
  }
}

export function getSourceTextColor(source: DataSourceType): string {
  switch (source) {
    case 'field_observation':
      return 'text-emerald-400';
    case 'citizen_report':
      return 'text-sky-300';
    case 'simulated_drill':
    default:
      return 'text-amber-300';
  }
}

export function getDataQualityTextColor(level: DataQualityLevel): string {
  switch (level) {
    case 'high':
      return 'text-emerald-400';
    case 'moderate':
      return 'text-amber-400';
    case 'limited':
    default:
      return 'text-red-400';
  }
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return String(delta);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
