import { AppException } from './app.exception';

export class ResourceAlreadyExistsException extends AppException {
  constructor(message: string, errorCode = 'RESOURCE_ALREADY_EXISTS') {
    super({ errorCode, statusCode: 409, message });
  }
}

export class DuplicateEmailException extends ResourceAlreadyExistsException {
  constructor() {
    super('An account with this email address already exists.', 'DUPLICATE_EMAIL');
  }
}

export class DuplicateProductException extends ResourceAlreadyExistsException {
  constructor(slug: string) {
    super(`A product with the slug "${slug}" already exists.`, 'DUPLICATE_PRODUCT');
  }
}

export class DuplicateSlugException extends ResourceAlreadyExistsException {
  constructor(resource: string, slug: string) {
    super(`A ${resource} with the slug "${slug}" already exists.`, 'DUPLICATE_SLUG');
  }
}

export class ResourceInUseException extends AppException {
  constructor(message: string) {
    super({ errorCode: 'RESOURCE_IN_USE', statusCode: 409, message });
  }
}
