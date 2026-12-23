/** Small formatting helpers shared by the monitoring screens. */
export const RANGE_OPTIONS = [
  { value: '1h', label: 'Last hour' },
  { value: '6h', label: 'Last 6 hours' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
] as const;

export const MODULE_OPTIONS = [
  'Authentication', 'Account', 'Products', 'Categories', 'Destinations', 'Itineraries', 'Offers', 'Bookings', 'Enquiries', 'Reviews',
  'Events & MICE', 'Gallery', 'Media', 'CMS', 'Search', 'Users', 'Dashboard', 'Notifications', 'Admin', 'Other', 'Unmatched',
];

export const METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Percentage rate -> text colour: green when healthy, amber when slipping, red when poor. */
export function rateTone(successRate: number, total: number): string {
  if (total === 0) return 'text-slate-500';
  return successRate >= 99 ? 'text-green-700' : successRate >= 95 ? 'text-amber-600' : 'text-red-600';
}

export function failureTone(failureRate: number): string {
  return failureRate === 0 ? 'text-slate-500' : failureRate < 1 ? 'text-amber-600' : 'text-red-600';
}

export function methodTone(method: string): string {
  return (
    { GET: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200', POST: 'bg-green-50 text-green-700 ring-1 ring-green-200', PUT: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', PATCH: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200', DELETE: 'bg-red-50 text-red-700 ring-1 ring-red-200' }[method] ??
    'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
  );
}

export function statusTone(status: number): string {
  return status >= 500 ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : status >= 400 ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-green-50 text-green-700 ring-1 ring-green-200';
}

export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Change versus the previous period, e.g. "+12%". Null when there is nothing to compare. */
export function deltaText(current: number, previous: number): string | null {
  if (previous === 0) return current === 0 ? null : 'new';
  const change = ((current - previous) / previous) * 100;
  return `${change >= 0 ? '+' : ''}${change.toFixed(Math.abs(change) < 10 ? 1 : 0)}%`;
}
