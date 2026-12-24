import { DestinationIndex } from '../../core/models/catalog.models';

export interface CountryGroup {
  country: string;
  destinations: DestinationIndex[];
}

const NOT_FOCUS = Number.MAX_SAFE_INTEGER;

/** Countries with a focus place come first in focus order, then India, then the rest alphabetically. */
export function focusOrder(list: Pick<DestinationIndex, 'country' | 'focusRank'>[]): (a: string, b: string) => number {
  const ranks = new Map<string, number>();
  for (const { country, focusRank } of list) ranks.set(country, Math.min(ranks.get(country) ?? NOT_FOCUS, focusRank ?? NOT_FOCUS));
  return (a, b) => (ranks.get(a) ?? NOT_FOCUS) - (ranks.get(b) ?? NOT_FOCUS) || Number(b === 'India') - Number(a === 'India') || a.localeCompare(b);
}

/** Groups destinations for pickers: India first, then other countries alphabetically. */
export function byCountry(list: DestinationIndex[]): CountryGroup[] {
  const groups = new Map<string, DestinationIndex[]>();
  for (const destination of list) {
    const group = groups.get(destination.country);
    if (group) group.push(destination);
    else groups.set(destination.country, [destination]);
  }
  return [...groups]
    .map(([country, destinations]) => ({ country, destinations }))
    .sort((a, b) => Number(b.country === 'India') - Number(a.country === 'India') || a.country.localeCompare(b.country));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Reads text such as "March to May and September to November" into month numbers 0 to 11. */
export function monthsIn(bestTime: string | null | undefined): number[] {
  if (!bestTime) return [];
  const months = new Set<number>();
  if (/all year|year[- ]round/i.test(bestTime)) return MONTHS.map((_, i) => i);
  const ranges = bestTime.matchAll(new RegExp(`(${MONTHS.join('|')})(?:\\s*(?:to|-|–)\\s*(${MONTHS.join('|')}))?`, 'gi'));
  for (const [, from, to] of ranges) {
    const start = MONTHS.findIndex((m) => m.toLowerCase() === from.toLowerCase());
    const end = to ? MONTHS.findIndex((m) => m.toLowerCase() === to.toLowerCase()) : start;
    for (let i = 0; i <= (end - start + 12) % 12; i++) months.add((start + i) % 12);
  }
  return [...months];
}

export const MONTH_NAMES = MONTHS;
