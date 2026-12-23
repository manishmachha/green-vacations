import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AuthenticationException, TokenExpiredException, TokenInvalidException } from '../exceptions';
import { userRepository } from '../../modules/users/user.repository';
import { AccountDeactivatedException } from '../exceptions';

function readBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
}

async function resolveUser(token: string) {
  let userId: number;
  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    userId = Number(payload.sub);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new TokenExpiredException();
    }
    throw new TokenInvalidException();
  }
  // Roles and active status are always read from the database, never from the token.
  const user = await userRepository.findAuthContext(userId);
  if (!user) {
    throw new TokenInvalidException();
  }
  if (!user.isActive) {
    throw new AccountDeactivatedException();
  }
  return user.context;
}

/** Requires a valid bearer token. */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = readBearerToken(req);
  if (!token) {
    throw new AuthenticationException();
  }
  req.user = await resolveUser(token);
  next();
}

/** Attaches the user when a valid token is present; anonymous requests pass through. */
export async function authenticateOptional(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = readBearerToken(req);
  if (token) {
    try {
      req.user = await resolveUser(token);
    } catch {
      // A stale token on a public endpoint must not block the page: treat as guest.
      req.user = undefined;
    }
  }
  next();
}
