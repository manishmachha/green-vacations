import { AppException } from './app.exception';

export class AuthenticationException extends AppException {
  constructor(message = 'Authentication is required.') {
    super({ errorCode: 'AUTHENTICATION_REQUIRED', statusCode: 401, message });
  }
}

export class InvalidCredentialsException extends AppException {
  constructor() {
    // Deliberately vague so it does not reveal whether the email exists.
    super({ errorCode: 'INVALID_CREDENTIALS', statusCode: 401, message: 'Incorrect email or password.' });
  }
}

export class TokenExpiredException extends AppException {
  constructor() {
    super({ errorCode: 'TOKEN_EXPIRED', statusCode: 401, message: 'Your session has expired. Please sign in again.' });
  }
}

export class TokenInvalidException extends AppException {
  constructor(message = 'The provided token is invalid.') {
    super({ errorCode: 'TOKEN_INVALID', statusCode: 401, message });
  }
}

export class UnauthorizedException extends AppException {
  constructor(message = 'You are not authorized to perform this action.') {
    super({ errorCode: 'UNAUTHORIZED', statusCode: 401, message });
  }
}

export class AccountDeactivatedException extends AppException {
  constructor() {
    super({ errorCode: 'ACCOUNT_DEACTIVATED', statusCode: 403, message: 'This account has been deactivated.' });
  }
}

export class ForbiddenException extends AppException {
  constructor(message = 'You do not have access to this resource.') {
    super({ errorCode: 'FORBIDDEN', statusCode: 403, message });
  }
}

export class InsufficientPermissionsException extends AppException {
  constructor(permission: string) {
    super({
      errorCode: 'INSUFFICIENT_PERMISSIONS',
      statusCode: 403,
      message: 'Your role does not allow this operation.',
      details: { requiredPermission: permission },
    });
  }
}
