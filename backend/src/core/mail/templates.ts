import { escapeHtml } from '../notifications/template';

export interface EmailContent {
  heading: string;
  /** Plain paragraphs; escaped here. */
  paragraphs: string[];
  rows?: [label: string, value: string | number | null | undefined][];
  /** Free text from a visitor, shown as a quoted block. */
  quote?: string;
  cta?: { label: string; url: string };
  footnote?: string;
}

/** The branded layout for customer and team emails: table-free, inline styles, readable as plain text. */
export function brandedEmail(content: EmailContent, contact: { phone?: string; email?: string }): { html: string; text: string } {
  const rows = (content.rows ?? []).filter(([, value]) => value !== null && value !== undefined && value !== '');
  const contactLine = [contact.phone, contact.email].filter(Boolean).join('  ·  ');
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#f4f2ec;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#15211e">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
<div style="background:#0c2f2a;padding:22px 28px;color:#f7f6f2;font-family:Georgia,serif;font-size:20px;letter-spacing:.14em">GREEN VACATIONS</div>
<div style="background:#ffffff;padding:30px 28px;border:1px solid #e4e0d5;border-top:3px solid #b98d4f">
<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:24px;line-height:1.3;color:#0c2f2a">${escapeHtml(content.heading)}</h1>
${content.paragraphs.map((p) => `<p style="margin:0 0 14px">${escapeHtml(p)}</p>`).join('')}
${rows.length ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:18px 0">${rows
    .map(([label, value]) => `<tr><td style="padding:9px 16px 9px 0;border-top:1px solid #ece8de;color:#6b746f;vertical-align:top;width:38%">${escapeHtml(label)}</td><td style="padding:9px 0;border-top:1px solid #ece8de;vertical-align:top;word-break:break-word">${escapeHtml(value)}</td></tr>`)
    .join('')}</table>` : ''}
${content.quote ? `<div style="margin:18px 0;padding:12px 16px;background:#f7f6f2;border-left:2px solid #b98d4f;white-space:pre-wrap;word-break:break-word">${escapeHtml(content.quote)}</div>` : ''}
${content.cta ? `<p style="margin:24px 0 6px"><a href="${escapeHtml(content.cta.url)}" style="display:inline-block;background:#0c2f2a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:2px">${escapeHtml(content.cta.label)}</a></p>` : ''}
${content.footnote ? `<p style="margin:20px 0 0;font-size:13px;color:#6b746f">${escapeHtml(content.footnote)}</p>` : ''}
</div>
<p style="margin:14px 4px;font-size:12px;color:#6b746f">Green Vacations LLC, Hyderabad${contactLine ? `<br>${escapeHtml(contactLine)}` : ''}</p>
</div></body></html>`;

  const text = [
    content.heading,
    '',
    ...content.paragraphs,
    ...(rows.length ? ['', ...rows.map(([label, value]) => `${label}: ${value}`)] : []),
    ...(content.quote ? ['', content.quote] : []),
    ...(content.cta ? ['', `${content.cta.label}: ${content.cta.url}`] : []),
    ...(content.footnote ? ['', content.footnote] : []),
    '',
    'Green Vacations LLC, Hyderabad',
    contactLine,
  ].join('\n');
  return { html, text };
}
