import { Lead } from '../types';

export type ValueRangePreset =
  | 'all'
  | 'up_to_350k'
  | '350k_600k'
  | '600k_1m'
  | 'above_1m'
  | 'custom';

export type VisitDatePreset =
  | 'all'
  | 'today'
  | 'next_7_days'
  | 'this_month'
  | 'with_date'
  | 'without_date'
  | 'custom';

export const VALUE_RANGE_OPTIONS: { value: ValueRangePreset; label: string }[] = [
  { value: 'all', label: 'Qualquer Valor' },
  { value: 'up_to_350k', label: 'Até R$ 350 mil' },
  { value: '350k_600k', label: 'R$ 350 mil a R$ 600 mil' },
  { value: '600k_1m', label: 'R$ 600 mil a R$ 1 mi' },
  { value: 'above_1m', label: 'Acima de R$ 1 mi' },
  { value: 'custom', label: 'Faixa personalizada...' },
];

export const VISIT_DATE_OPTIONS: { value: VisitDatePreset; label: string }[] = [
  { value: 'all', label: 'Qualquer Data de Visita' },
  { value: 'today', label: 'Visita Hoje' },
  { value: 'next_7_days', label: 'Próximos 7 dias' },
  { value: 'this_month', label: 'Este mês' },
  { value: 'with_date', label: 'Com visita agendada' },
  { value: 'without_date', label: 'Sem data agendada' },
  { value: 'custom', label: 'Período personalizado...' },
];

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function extractLeadVisitDateKey(visitDate?: string): string | null {
  if (!visitDate || !visitDate.trim()) return null;
  const trimmed = visitDate.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDateStr(parsed);
}

export function matchesPropertyValueRange(
  propertyValue: number | undefined,
  preset: ValueRangePreset,
  customMin: string,
  customMax: string
): boolean {
  const value = typeof propertyValue === 'number' && Number.isFinite(propertyValue) ? propertyValue : 0;

  switch (preset) {
    case 'all':
      return true;
    case 'up_to_350k':
      return value <= 350000;
    case '350k_600k':
      return value >= 350000 && value <= 600000;
    case '600k_1m':
      return value >= 600000 && value <= 1000000;
    case 'above_1m':
      return value > 1000000;
    case 'custom': {
      const minVal = customMin.trim() !== '' ? Number(customMin) : null;
      const maxVal = customMax.trim() !== '' ? Number(customMax) : null;
      if (minVal !== null && Number.isFinite(minVal) && value < minVal) return false;
      if (maxVal !== null && Number.isFinite(maxVal) && value > maxVal) return false;
      return true;
    }
    default:
      return true;
  }
}

export function matchesVisitDateFilter(
  visitDate: string | undefined,
  preset: VisitDatePreset,
  customFrom: string,
  customTo: string
): boolean {
  const dateKey = extractLeadVisitDateKey(visitDate);

  if (preset === 'all') return true;
  if (preset === 'with_date') return dateKey !== null;
  if (preset === 'without_date') return dateKey === null;

  if (preset === 'custom') {
    if (!customFrom && !customTo) return true;
    if (!dateKey) return false;
    if (customFrom && dateKey < customFrom) return false;
    if (customTo && dateKey > customTo) return false;
    return true;
  }

  if (!dateKey) return false;

  const now = new Date();
  const todayKey = toLocalDateStr(now);

  if (preset === 'today') {
    return dateKey === todayKey;
  }

  if (preset === 'next_7_days') {
    const endDate = new Date(now);
    endDate.setDate(endDate.getDate() + 7);
    const endKey = toLocalDateStr(endDate);
    return dateKey >= todayKey && dateKey <= endKey;
  }

  if (preset === 'this_month') {
    const monthPrefix = todayKey.slice(0, 7);
    return dateKey.startsWith(monthPrefix);
  }

  return true;
}

export function formatVisitDateDisplay(visitDate?: string): string | null {
  const key = extractLeadVisitDateKey(visitDate);
  if (!key) return null;
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

export function hasActiveValueOrVisitFilters(
  lead: Lead,
  valuePreset: ValueRangePreset,
  minVal: string,
  maxVal: string,
  visitPreset: VisitDatePreset,
  visitFrom: string,
  visitTo: string
): boolean {
  return (
    matchesPropertyValueRange(lead.propertyValue, valuePreset, minVal, maxVal) &&
    matchesVisitDateFilter(lead.visitDate, visitPreset, visitFrom, visitTo)
  );
}
