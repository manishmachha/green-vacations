import multer from 'multer';
import { env } from '../../config/env';
import { ALLOWED_IMAGE_TYPES } from '../constants/catalog';
import { UnsupportedFileTypeException } from '../exceptions';

/** Keeps uploads in memory (they are stored in MySQL) and accepts images only. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadBytes, files: 10 },
  fileFilter(_req, file, callback) {
    if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(new UnsupportedFileTypeException([...ALLOWED_IMAGE_TYPES]));
    }
  },
});
