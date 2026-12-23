import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { Role } from '../../core/constants/access';
import { BCRYPT_ROUNDS, RESET_TOKEN_TTL_MINUTES } from '../../core/constants/catalog';
import {
  AccountDeactivatedException,
  DuplicateEmailException,
  ForbiddenException,
  InternalServerException,
  InvalidCredentialsException,
  TokenInvalidException,
} from '../../core/exceptions';
import { logger } from '../../core/utils/logger';
import { sendMail } from '../../core/utils/mailer';
import { alerts, RequestContext, recordFailedSignIn } from '../../core/notifications';
import { withTransaction } from '../../database/connection';
import { activityRepository } from '../users/activity.repository';
import { toUserDto } from '../users/user.mapper';
import { userRepository } from '../users/user.repository';
import { UserDto, UserRecord } from '../users/user.types';

export interface AuthResult {
  token: string;
  user: UserDto;
}

/** Compared against when the email is unknown so login time does not reveal which emails exist. */
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

async function buildAuthResult(user: UserRecord): Promise<AuthResult> {
  const permissions = await userRepository.findPermissionsForRole(user.roleId);
  return { token: signToken(user.id), user: toUserDto(user, permissions) };
}

export const authService = {
  async register(input: { email: string; password: string; firstName: string; lastName: string; phone: string }, context?: RequestContext): Promise<AuthResult> {
    if (await userRepository.findByEmail(input.email)) {
      throw new DuplicateEmailException();
    }
    const roleId = await userRepository.findRoleIdByCode(Role.CUSTOMER);
    if (!roleId) {
      throw new InternalServerException('Customer role is missing; run migrations and seeds.');
    }
    const id = await userRepository.create({
      roleId,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
    });
    await activityRepository.record(id, 'register');
    const user = (await userRepository.findById(id))!;
    alerts.newUser({ id, firstName: input.firstName, lastName: input.lastName, email: input.email }, context);
    return buildAuthResult(user);
  },

  /** `audience` keeps the customer site and the admin portal on separate sign-in paths. */
  async login(email: string, password: string, audience: 'customer' | 'admin', context?: RequestContext): Promise<AuthResult> {
    const user = await userRepository.findByEmail(email);
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordMatches) {
      logger.warn('Failed sign-in attempt', { audience });
      recordFailedSignIn(audience, email, context);
      throw new InvalidCredentialsException();
    }
    // Only reached with a correct password, so this hint reveals nothing to someone guessing.
    if (user.isAdmin !== (audience === 'admin')) {
      throw new ForbiddenException(
        user.isAdmin
          ? 'This is a staff account. Please sign in at /admin/login.'
          : 'This is a customer account. Please sign in from the main website.',
      );
    }
    if (!user.isActive) {
      throw new AccountDeactivatedException();
    }
    await userRepository.touchLastLogin(user.id);
    if (!user.isAdmin) {
      await activityRepository.record(user.id, 'login');
    } else {
      alerts.staffSignIn(user, context);
    }
    return buildAuthResult(user);
  },

  async currentUser(userId: number): Promise<UserDto> {
    const user = (await userRepository.findById(userId))!;
    const permissions = await userRepository.findPermissionsForRole(user.roleId);
    return toUserDto(user, permissions);
  },

  /**
   * Always succeeds from the caller's point of view, so the endpoint cannot be used
   * to discover which email addresses have accounts.
   */
  async requestPasswordReset(email: string, context?: RequestContext): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive) {
      return;
    }
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
    await userRepository.createResetToken(user.id, hashToken(token), expiresAt);
    alerts.passwordResetRequested(user, context);
    const link = `${env.appUrl}/auth/reset-password?token=${token}`;
    try {
      await sendMail(
        user.email,
        'Reset your Green Vacations password',
        `<p>Hi ${user.firstName},</p><p>We received a request to reset your Green Vacations password. This link is valid for ${RESET_TOKEN_TTL_MINUTES} minutes:</p><p><a href="${link}">Reset my password</a></p><p>If you did not ask for this, you can ignore this email.</p>`,
      );
    } catch (error) {
      // Do not reveal delivery problems to an anonymous caller.
      logger.error('Password reset email failed', { message: (error as Error).message });
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const record = await userRepository.findValidResetToken(hashToken(token));
    if (!record) {
      throw new TokenInvalidException('This password reset link is invalid or has expired.');
    }
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await withTransaction(async (tx) => {
      await userRepository.updatePasswordHash(record.userId, passwordHash, tx);
      await userRepository.markResetTokenUsed(record.id, tx);
    });
    await activityRepository.record(record.userId, 'password_changed');
    const account = await userRepository.findById(record.userId);
    if (account) alerts.passwordChanged(account, 'reset link');
  },
};
