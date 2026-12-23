import { alerts, RequestContext } from './alerts';
import { metrics } from './metrics';

const WINDOW_MS = 10 * 60 * 1000;
/** Staff accounts are far more sensitive, so fewer failures trigger the alert. */
const THRESHOLD = { customer: 5, admin: 3 } as const;

const attempts = new Map<string, { at: number; email: string }[]>();

/** Records a failed sign-in and emails once when an IP address crosses the threshold. */
export function recordFailedSignIn(audience: 'customer' | 'admin', email: string, context?: RequestContext): void {
  metrics.failedLogins += 1;
  const ip = context?.ip ?? 'unknown';
  const key = `${audience}:${ip}`;
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((entry) => now - entry.at < WINDOW_MS);
  recent.push({ at: now, email });
  attempts.set(key, recent);
  if (attempts.size > 2000) {
    for (const [k, list] of attempts) {
      if (list.every((entry) => now - entry.at >= WINDOW_MS)) attempts.delete(k);
    }
  }
  if (recent.length >= THRESHOLD[audience]) {
    alerts.failedSignInBurst(audience, ip, recent.length, [...new Set(recent.map((entry) => entry.email))]);
  }
}
