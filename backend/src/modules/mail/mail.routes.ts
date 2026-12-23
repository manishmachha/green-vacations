import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { Permission } from '../../core/constants/access';
import { outbox } from '../../core/mail/outbox';
import { MAILBOX_KEYS, ROUTING_SETTING, loadMailboxes } from '../../core/mail/routing';
import { brandedEmail } from '../../core/mail/templates';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { formRateLimiter } from '../../core/middleware/rate-limiters';
import { validate } from '../../core/middleware/validate';
import { buildPagedResult, sendSuccess } from '../../core/responses/api-response';
import { siteSettings } from '../../core/site/site-settings';
import { isMailConfigured } from '../../core/utils/mailer';
import { toPageRequest } from '../../core/utils/pagination';
import { idParamSchema, paginationQuerySchema } from '../../core/utils/validators';
import { db } from '../../database/connection';
import { adminActivityService } from '../admin/admin-activity.service';
import { emailSchema } from '../auth/auth.validator';

/** Email routing and delivery, mounted at /api/v1/admin/mail. */
export const mailAdminRouter = Router();
mailAdminRouter.use(authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE));

/** Never returns keys or passwords, only whether sending is set up. */
async function overview() {
  const [mailboxes, counts] = await Promise.all([loadMailboxes(), outbox.counts()]);
  return {
    configured: isMailConfigured(),
    transport: env.resendApiKey ? 'resend-https' : env.smtp.host ? 'smtp' : null,
    from: env.smtp.from,
    replyTo: env.smtp.replyTo,
    mailboxes,
    counts,
  };
}

mailAdminRouter.get('/', async (_req: Request, res: Response) => {
  sendSuccess(res, await overview(), 'Email settings retrieved successfully.');
});

const routingBody = z.object(Object.fromEntries(MAILBOX_KEYS.map((key) => [key, emailSchema])) as Record<(typeof MAILBOX_KEYS)[number], typeof emailSchema>);

mailAdminRouter.put('/routing', validate({ body: routingBody }), async (req: Request, res: Response) => {
  await db.execute('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [
    ROUTING_SETTING,
    JSON.stringify(req.body),
  ]);
  siteSettings.invalidate();
  await adminActivityService.log(req.user!.id, 'update', 'settings', null, 'Changed email routing addresses');
  sendSuccess(res, await overview(), 'Email routing saved.');
});

mailAdminRouter.get('/outbox', validate({ query: paginationQuerySchema.extend({ status: z.enum(['pending', 'sending', 'sent', 'failed', 'skipped']).optional(), search: z.string().trim().max(100).optional() }) }), async (req: Request, res: Response) => {
  const query = req.query as { page?: number; pageSize?: number; status?: string; search?: string };
  const page = toPageRequest(query.page, query.pageSize ?? 20);
  const { rows, total } = await outbox.list(query, page);
  sendSuccess(res, buildPagedResult(rows, page.page, page.pageSize, total), 'Emails retrieved successfully.');
});

mailAdminRouter.post('/outbox/retry', async (req: Request, res: Response) => {
  const count = await outbox.retry();
  await adminActivityService.log(req.user!.id, 'update', 'settings', null, `Queued ${count} email(s) to be sent again`);
  sendSuccess(res, { count }, count ? `${count} email(s) queued to be sent again.` : 'Nothing to retry.');
});

mailAdminRouter.post('/outbox/:id/retry', validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  const count = await outbox.retry(Number(req.params['id']));
  sendSuccess(res, { count }, count ? 'Email queued to be sent again.' : 'That email is not waiting for a retry.');
});

mailAdminRouter.post('/test', formRateLimiter, validate({ body: z.object({ mailbox: z.enum(MAILBOX_KEYS) }) }), async (req: Request, res: Response) => {
  if (!isMailConfigured()) {
    sendSuccess(res, { queued: false }, 'Email sending is not configured on the server, so no test was sent.');
    return;
  }
  const to = (await loadMailboxes())[req.body.mailbox as (typeof MAILBOX_KEYS)[number]];
  await outbox.enqueue({ kind: 'test', to, subject: 'Green Vacations test email', ...brandedEmail({ heading: 'Email is working', paragraphs: [`This test was sent from the admin portal to the ${req.body.mailbox} mailbox.`] }, {}) });
  outbox.kick();
  sendSuccess(res, { queued: true, to }, `Test email queued for ${to}. Check the delivery list for the result.`);
});
