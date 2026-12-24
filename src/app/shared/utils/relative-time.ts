import { AqiMeta } from '../models/aqi.model';

// Shared "freshness" formatting for anything driven by the pipeline's
// mart_*_meta.json `generated_at` — keeps Home and the dashboards in sync.
export function relativeTime(iso: string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

// The day an AQI reading covers. Exports from before reading_date existed always targeted the
// UTC day before generated_at (see pipeline/openaq/openaq_ingest.py), so fall back to that.
export function aqiReadingDate(meta: AqiMeta): Date {
  const day =
    meta.reading_date ?? new Date(new Date(meta.generated_at).getTime() - 86400000).toISOString().slice(0, 10);
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

export function relativeDayLabel(readingDate: Date, now: Date = new Date()): string {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.round((startOfDay(now).getTime() - startOfDay(readingDate).getTime()) / 86400000);
  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  return `${diffDays} days ago`;
}
