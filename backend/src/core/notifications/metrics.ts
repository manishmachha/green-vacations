/** In-memory request counters for the daily digest. They reset when the digest is sent or the app restarts. */
const SLOW_REQUEST_MS = 3000;

class Metrics {
  private since = new Date();
  requests = 0;
  clientErrors = 0;
  serverErrors = 0;
  rateLimited = 0;
  slow = 0;
  failedLogins = 0;
  private totalMs = 0;

  recordRequest(status: number, durationMs: number): void {
    this.requests += 1;
    this.totalMs += durationMs;
    if (status >= 500) this.serverErrors += 1;
    else if (status === 429) this.rateLimited += 1;
    else if (status >= 400) this.clientErrors += 1;
    if (durationMs >= SLOW_REQUEST_MS) this.slow += 1;
  }

  snapshot() {
    return {
      since: this.since,
      requests: this.requests,
      clientErrors: this.clientErrors,
      serverErrors: this.serverErrors,
      rateLimited: this.rateLimited,
      slow: this.slow,
      failedLogins: this.failedLogins,
      averageMs: this.requests ? Math.round(this.totalMs / this.requests) : 0,
    };
  }

  reset(): void {
    this.since = new Date();
    this.requests = this.clientErrors = this.serverErrors = this.rateLimited = this.slow = this.failedLogins = this.totalMs = 0;
  }
}

export const metrics = new Metrics();
