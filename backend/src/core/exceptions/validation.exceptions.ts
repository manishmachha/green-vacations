import { AppException, FieldError } from './app.exception';

export class ValidationException extends AppException {
  constructor(errors: FieldError[], message = 'One or more fields are invalid.') {
    super({ errorCode: 'VALIDATION_FAILED', statusCode: 400, message, details: errors });
  }
}

export class InvalidRequestException extends AppException {
  constructor(message = 'The request is invalid.') {
    super({ errorCode: 'INVALID_REQUEST', statusCode: 400, message });
  }
}

export class MissingRequiredFieldException extends ValidationException {
  constructor(field: string) {
    super([{ field, code: 'REQUIRED', message: `${field} is required.` }]);
  }
}

export class InvalidEmailException extends ValidationException {
  constructor() {
    super([{ field: 'email', code: 'INVALID_EMAIL', message: 'Please provide a valid email address.' }]);
  }
}

export class InvalidPasswordException extends ValidationException {
  constructor(message: string) {
    super([{ field: 'password', code: 'INVALID_PASSWORD', message }]);
  }
}
