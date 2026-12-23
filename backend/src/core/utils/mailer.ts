import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../../config/env';
import { ExternalServiceException } from '../exceptions';
import { logger } from './logger';

let transport: Transporter | null = null;

/** One pooled connection setup shared by every message; created on first use. */
function getTransport(): Transporter {
  transport ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    // Port 465 is implicit TLS; other ports upgrade with STARTTLS when the server offers it.
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
    pool: true,
    maxConnections: 2,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

export const isMailConfigured = (): boolean => Boolean(env.resendApiKey || env.smtp.host);

/** Sends through Resend's HTTPS API; used when outbound SMTP is not available. */
async function sendViaResend(to: string, subject: string, html: string, options: MailOptions): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.smtp.from, to: [to], subject, html, text: options.text, reply_to: options.replyTo ?? env.smtp.replyTo }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const detail = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new Error(`Resend responded ${response.status}${detail?.message ? `: ${detail.message}` : ''}`);
    }
    return true;
  } catch (error) {
    throw new ExternalServiceException('email', error);
  }
}

export interface MailOptions {
  /** Plain-text alternative; improves deliverability and shows in notification previews. */
  text?: string;
  replyTo?: string;
}

/**
 * Sends email through SMTP when SMTP_HOST is configured.
 * Without SMTP the message is skipped (and a warning logged) so the rest of
 * the flow keeps working; the message body is never logged because it can
 * contain single-use tokens.
 */
export async function sendMail(to: string, subject: string, html: string, options: MailOptions = {}): Promise<boolean> {
  if (!isMailConfigured()) {
    logger.warn('Email is not configured (RESEND_API_KEY or SMTP_HOST); email was not sent', { subject });
    return false;
  }
  if (env.resendApiKey) {
    return sendViaResend(to, subject, html, options);
  }
  try {
    await getTransport().sendMail({ from: env.smtp.from, to, subject, html, text: options.text, replyTo: options.replyTo ?? env.smtp.replyTo });
    return true;
  } catch (error) {
    // A broken connection should not poison later attempts.
    transport?.close();
    transport = null;
    throw new ExternalServiceException('email', error);
  }
}
