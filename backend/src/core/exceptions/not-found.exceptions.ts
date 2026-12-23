import { AppException } from './app.exception';

export class ResourceNotFoundException extends AppException {
  constructor(resource = 'Resource', identifier?: string | number) {
    super({
      errorCode: 'RESOURCE_NOT_FOUND',
      statusCode: 404,
      message: identifier === undefined ? `${resource} was not found.` : `${resource} "${identifier}" was not found.`,
    });
  }
}

/** Creates a typed 404 with its own error code (e.g. PRODUCT_NOT_FOUND). */
function notFound(errorCode: string, label: string) {
  return class extends AppException {
    constructor(identifier?: string | number) {
      super({
        errorCode,
        statusCode: 404,
        message: identifier === undefined ? `${label} was not found.` : `${label} "${identifier}" was not found.`,
      });
    }
  };
}

export class UserNotFoundException extends notFound('USER_NOT_FOUND', 'User') {}
export class ProductNotFoundException extends notFound('PRODUCT_NOT_FOUND', 'Product') {}
export class CategoryNotFoundException extends notFound('CATEGORY_NOT_FOUND', 'Category') {}
export class DestinationNotFoundException extends notFound('DESTINATION_NOT_FOUND', 'Destination') {}
export class ItineraryNotFoundException extends notFound('ITINERARY_NOT_FOUND', 'Itinerary') {}
export class OfferNotFoundException extends notFound('OFFER_NOT_FOUND', 'Offer') {}
export class PageNotFoundException extends notFound('PAGE_NOT_FOUND', 'Page') {}
export class MediaNotFoundException extends notFound('MEDIA_NOT_FOUND', 'Media file') {}
