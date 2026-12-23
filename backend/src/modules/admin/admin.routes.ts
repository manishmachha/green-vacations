import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { Permission } from '../../core/constants/access';
import { authenticate } from '../../core/middleware/authenticate';
import { requireAdmin, requirePermission } from '../../core/middleware/authorize';
import { validate } from '../../core/middleware/validate';
import { sendSuccess } from '../../core/responses/api-response';
import { env } from '../../config/env';
import { cachedMailboxes } from '../../core/mail/routing';
import { EMAIL_TYPES, emailPreferences, healthState, memorySnapshot, notifier, sendDigestNow } from '../../core/notifications';
import { isMailConfigured } from '../../core/utils/mailer';
import { adminActivityService } from './admin-activity.service';
import { adminService } from './admin.service';

/** Mounted at /api/v1/admin. Feature routers for each module are mounted beneath it in app.ts. */
export const adminRouter = Router();
adminRouter.get('/dashboard', authenticate, requireAdmin, requirePermission(Permission.DASHBOARD_VIEW), async (_req: Request, res: Response) => {
  sendSuccess(res, await adminService.dashboard(), 'Dashboard retrieved successfully.');
});

/** Notification status and test sends. Super Admin only, since it reveals mail configuration state. */
adminRouter.get('/notifications/status', authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE), (_req: Request, res: Response) => {
  sendSuccess(
    res,
    {
      enabled: notifier.enabled,
      recipient: cachedMailboxes().alerts,
      smtpConfigured: isMailConfigured(),
      transport: env.resendApiKey ? 'resend-https' : env.smtp.host ? 'smtp' : null,
      smtpHost: env.resendApiKey ? null : env.smtp.host || null,
      from: env.smtp.from,
      digestHourIst: env.notify.digestHour,
      stats: notifier.stats,
      health: { ...healthState, memory: memorySnapshot() },
    },
    'Notification status retrieved successfully.',
  );
});

adminRouter.post('/notifications/test', authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE), async (req: Request, res: Response) => {
  if (!notifier.enabled) {
    sendSuccess(res, { sent: false, reason: 'Notifications are disabled or SMTP is not configured.' }, 'Test email was not sent.');
    return;
  }
  const digest = req.query['type'] === 'digest';
  const sent = digest
    ? await sendDigestNow()
    : await notifier.sendNow({
        type: 'test',
        category: 'Test',
        subject: 'Notification test',
        heading: 'Notifications are working',
        severity: 'success',
        sections: [{ paragraphs: ['If you can read this, the website can email the alerts mailbox. Errors, security events and the daily summary arrive here.'] }],
      });
  sendSuccess(res, { sent, recipient: cachedMailboxes().alerts, error: sent ? null : notifier.stats.lastError }, sent ? 'Test email sent.' : 'Test email failed.');
});

/** Which emails are switched on. Super Admin only: it can silence security alerts. */
const preferencesBody = z.object({
  preferences: z.strictObject(Object.fromEntries(EMAIL_TYPES.map((type) => [type, z.boolean().optional()]))),
});

const preferencesView = async () => ({ recipient: cachedMailboxes().alerts, sendingEnabled: notifier.enabled, groups: await emailPreferences.list() });

adminRouter.get('/notifications/preferences', authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE), async (_req: Request, res: Response) => {
  sendSuccess(res, await preferencesView(), 'Email preferences retrieved successfully.');
});

adminRouter.put('/notifications/preferences', authenticate, requireAdmin, requirePermission(Permission.ADMINS_MANAGE), validate({ body: preferencesBody }), async (req: Request, res: Response) => {
  const changes = (req.body as z.infer<typeof preferencesBody>).preferences;
  await emailPreferences.save(changes);
  const summary = Object.entries(changes).map(([type, on]) => `${type} ${on ? 'on' : 'off'}`).join(', ');
  await adminActivityService.log(req.user!.id, 'update', 'settings', null, `Changed email settings: ${summary}`.slice(0, 250));
  sendSuccess(res, await preferencesView(), 'Email settings saved.');
});
