import { env } from '../../config/env';
import { notifier } from './notifier';
import { Row } from './template';

/**
 * Every business and system event the team is emailed about, in one place.
 * Each function is safe to call from anywhere: it never throws and never blocks.
 * Passwords, tokens and reset links must never be passed in here.
 */
const adminLink = (path: string, label: string) => ({ label, url: `${env.appUrl}/admin${path}` });
const clip = (value: string | null | undefined, max = 600) => (value && value.length > max ? `${value.slice(0, max)}…` : value ?? null);

function safely(work: () => void): void {
  try {
    work();
  } catch {
    // Notifications are best-effort; they must never break the operation that triggered them.
  }
}

export interface RequestContext {
  ip?: string;
  userAgent?: string;
}

const contextRows = (context?: RequestContext): Row[] => [
  ['IP address', context?.ip],
  ['Browser', clip(context?.userAgent, 140)],
];

export const alerts = {
  // -- Customers and revenue ------------------------------------------------
  newUser(user: { id: number; firstName: string; lastName: string; email: string }, context?: RequestContext): void {
    safely(() =>
      notifier.notify({
        type: 'newUser',
        category: 'New user',
        subject: `${user.firstName} ${user.lastName} registered`,
        heading: 'New customer registration',
        severity: 'success',
        sections: [{ rows: [['Name', `${user.firstName} ${user.lastName}`], ['Email', user.email], ['User ID', user.id], ...contextRows(context)] }],
        link: adminLink('/customers', 'Open customers'),
      }),
    );
  },

  reviewSaved(review: { productTitle: string; rating: number; title: string | null; comment: string; authorName: string }): void {
    safely(() =>
      notifier.notify({
        type: 'review',
        category: 'Review',
        subject: `${review.rating}★ review of ${review.productTitle}`,
        heading: 'Review waiting for approval',
        severity: review.rating <= 2 ? 'warning' : 'info',
        sections: [
          { rows: [['Package', review.productTitle], ['Author', review.authorName], ['Rating', `${review.rating} / 5`], ['Title', review.title]] },
          { title: 'Comment', pre: clip(review.comment, 1500) ?? '' },
        ],
        link: adminLink('/reviews', 'Moderate reviews'),
      }),
    );
  },

  // -- Account and security -------------------------------------------------
  passwordResetRequested(user: { email: string }, context?: RequestContext): void {
    safely(() =>
      notifier.notify({
        type: 'passwordActivity',
        category: 'Security',
        subject: `Password reset requested for ${user.email}`,
        severity: 'info',
        sections: [{ rows: [['Account', user.email], ...contextRows(context)] }],
        dedupeKey: `reset:${user.email}`,
        dedupeWindowMs: 30 * 60 * 1000,
      }),
    );
  },

  passwordChanged(user: { email: string }, how: 'reset link' | 'account settings'): void {
    safely(() =>
      notifier.notify({
        type: 'passwordActivity',
        category: 'Security',
        subject: `Password changed for ${user.email}`,
        severity: 'info',
        sections: [{ rows: [['Account', user.email], ['Changed via', how]] }],
      }),
    );
  },

  staffSignIn(user: { id: number; firstName: string; lastName: string; email: string }, context?: RequestContext): void {
    safely(() =>
      notifier.notify({
        type: 'staffSignIn',
        category: 'Security',
        subject: `Staff sign-in: ${user.email}`,
        heading: 'Admin portal sign-in',
        severity: 'info',
        sections: [{ rows: [['Staff member', `${user.firstName} ${user.lastName}`], ['Email', user.email], ...contextRows(context)] }],
        dedupeKey: `staff-login:${user.id}:${context?.ip ?? ''}`,
        dedupeWindowMs: 60 * 60 * 1000,
      }),
    );
  },

  failedSignInBurst(audience: 'customer' | 'admin', ip: string, attempts: number, emails: string[]): void {
    safely(() =>
      notifier.notify({
        type: 'failedSignIn',
        category: 'Security',
        subject: `${attempts} failed ${audience} sign-ins from ${ip}`,
        heading: 'Repeated failed sign-ins',
        severity: audience === 'admin' ? 'critical' : 'warning',
        sections: [
          {
            rows: [['Portal', audience === 'admin' ? 'Admin portal' : 'Customer site'], ['IP address', ip], ['Attempts', attempts], ['Accounts tried', emails.slice(0, 5).join(', ')]],
          },
          { paragraphs: ['This may be someone guessing passwords. The sign-in endpoints are rate limited. If the accounts are yours, no action is needed.'] },
        ],
        dedupeKey: `bruteforce:${audience}:${ip}`,
        dedupeWindowMs: 60 * 60 * 1000,
        bypassCap: audience === 'admin',
      }),
    );
  },

  adminAction(action: { adminName: string | null; action: string; entityType: string; summary: string }): void {
    safely(() =>
      notifier.notify({
        type: 'adminChange',
        category: 'Admin',
        subject: action.summary,
        heading: 'Sensitive admin change',
        severity: 'warning',
        sections: [{ rows: [['Done by', action.adminName], ['Action', action.action], ['Area', action.entityType], ['Summary', action.summary]] }],
      }),
    );
  },

  // -- System ---------------------------------------------------------------
  serverError(error: { method: string; path: string; status: number; code: string; message: string; cause?: string; stack?: string; userId?: number; ip?: string }): void {
    safely(() => {
      notifier.notify({
        type: 'serverError',
        category: 'Error',
        subject: `${error.status} ${error.code} on ${error.method} ${error.path}`,
        heading: 'Server error while handling a request',
        severity: 'critical',
        sections: [
          { rows: [['Request', `${error.method} ${error.path}`], ['Status', error.status], ['Code', error.code], ['Message', error.message], ['Cause', clip(error.cause, 500)], ['User ID', error.userId], ['IP address', error.ip]] },
          ...(error.stack ? [{ title: 'Stack trace', pre: clip(error.stack, 3500) ?? '' }] : []),
        ],
        dedupeKey: `error:${error.method}:${error.path}:${error.code}:${(error.cause ?? error.message).slice(0, 80)}`,
        dedupeWindowMs: 15 * 60 * 1000,
        bypassCap: true,
      });
    });
  },

  processFailure(kind: 'Uncaught exception' | 'Unhandled promise rejection', detail: string, stack?: string): void {
    safely(() =>
      notifier.notify({
        type: 'crash',
        category: 'Failure',
        subject: kind,
        heading: kind,
        severity: 'critical',
        sections: [{ paragraphs: [detail] }, ...(stack ? [{ title: 'Stack trace', pre: clip(stack, 3500) ?? '' }] : [])],
        dedupeKey: `process:${kind}:${detail.slice(0, 80)}`,
        dedupeWindowMs: 10 * 60 * 1000,
        bypassCap: true,
      }),
    );
  },

  databasePreparationFailed(message: string): void {
    safely(() =>
      notifier.notify({
        type: 'crash',
        category: 'Failure',
        subject: 'Database preparation failed at startup',
        severity: 'critical',
        sections: [{ paragraphs: ['Migrations or seeding failed, so the app may be serving errors.', message] }],
        dedupeKey: 'db-prepare',
        dedupeWindowMs: 30 * 60 * 1000,
        bypassCap: true,
      }),
    );
  },
};
