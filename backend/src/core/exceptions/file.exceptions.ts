import { AppException } from './app.exception';

export class FileUploadException extends AppException {
  constructor(message = 'The file could not be uploaded.') {
    super({ errorCode: 'FILE_UPLOAD_FAILED', statusCode: 400, message });
  }
}

export class UnsupportedFileTypeException extends AppException {
  constructor(allowed: string[]) {
    super({
      errorCode: 'UNSUPPORTED_FILE_TYPE',
      statusCode: 415,
      message: `Unsupported file type. Allowed types: ${allowed.join(', ')}.`,
    });
  }
}

export class FileSizeExceededException extends AppException {
  constructor(maxBytes: number) {
    super({
      errorCode: 'FILE_TOO_LARGE',
      statusCode: 413,
      message: `The file is too large. The maximum size is ${Math.round(maxBytes / 1024 / 1024)} MB.`,
    });
  }
}
