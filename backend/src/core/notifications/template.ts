import { env } from '../../config/env';

export type Severity = 'info' | 'success' | 'warning' | 'critical';

export type Row = [label: string, value: string | number | null | undefined];

export interface Section {
  title?: string;
  rows?: Row[];
  /** Plain paragraphs (escaped) or a preformatted block such as a stack trace. */
  paragraphs?: string[];
  pre?: string;
}

export interface Rendered {
  html: string;
  text: string;
}

const COLOURS: Record<Severity, string> = { info: '#0c2f2a', success: '#1f6b4f', warning: '#9a6a1f', critical: '#9c2f23' };
const LABELS: Record<Severity, string> = { info: 'Info', success: 'Good news', warning: 'Attention', critical: 'Action needed' };

export const escapeHtml = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** Timestamps are shown in India time, which is what the team reads. */
export const formatIst = (date: Date = new Date()): string =>
  `${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium', hour12: true }).format(date)} IST`;

const show = (value: string | number | null | undefined): string =>
  value === null || value === undefined || value === '' ? '–' : String(value);

/** A single, dependency-free HTML layout shared by every operational email. */
export function render(options: { severity: Severity; heading: string; sections: Section[]; link?: { label: string; url: string } }): Rendered {
  const colour = COLOURS[options.severity];
  const blocks = options.sections
    .map((section) => {
      const title = section.title
        ? `<h3 style="margin:22px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#64748b">${escapeHtml(section.title)}</h3>`
        : '';
      const paragraphs = (section.paragraphs ?? []).map((p) => `<p style="margin:8px 0;line-height:1.55">${escapeHtml(p)}</p>`).join('');
      const rows = section.rows?.length
        ? `<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse">${section.rows
            .map(
              ([label, value]) =>
                `<tr><td style="padding:6px 12px 6px 0;color:#64748b;vertical-align:top;white-space:nowrap;width:1%">${escapeHtml(label)}</td><td style="padding:6px 0;color:#0f172a;word-break:break-word">${escapeHtml(show(value))}</td></tr>`,
            )
            .join('')}</table>`
        : '';
      const pre = section.pre
        ? `<pre style="margin:8px 0;padding:12px;background:#f1f5f9;border-radius:8px;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;color:#0f172a">${escapeHtml(section.pre)}</pre>`
        : '';
      return `${title}${paragraphs}${rows}${pre}`;
    })
    .join('');
  const button = options.link
    ? `<p style="margin:24px 0 4px"><a href="${escapeHtml(options.link.url)}" style="display:inline-block;background:${colour};color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${escapeHtml(options.link.label)}</a></p>`
    : '';
  const html = `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:14px;color:#0f172a">
<div style="max-width:640px;margin:0 auto;padding:20px">
<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
<div style="background:${colour};color:#fff;padding:16px 22px"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.9">${LABELS[options.severity]}</div><div style="font-size:19px;font-weight:700;margin-top:2px">${escapeHtml(options.heading)}</div></div>
<div style="padding:6px 22px 22px">${blocks}${button}</div>
</div>
<p style="color:#94a3b8;font-size:12px;margin:14px 6px">Green Vacations ${env.isProduction ? 'production' : 'development'} · ${escapeHtml(formatIst())}<br>Automated message from the Green Vacations website. Replies are not monitored.</p>
</div></body></html>`;

  const text = [
    `${LABELS[options.severity].toUpperCase()}: ${options.heading}`,
    ...options.sections.flatMap((section) => [
      '',
      ...(section.title ? [section.title.toUpperCase()] : []),
      ...(section.paragraphs ?? []),
      ...(section.rows ?? []).map(([label, value]) => `${label}: ${show(value)}`),
      ...(section.pre ? [section.pre] : []),
    ]),
    ...(options.link ? ['', `${options.link.label}: ${options.link.url}`] : []),
    '',
    `Green Vacations ${env.isProduction ? 'production' : 'development'} · ${formatIst()}`,
  ].join('\n');
  return { html, text };
}
