import { ALLOWED_IMAGE_TYPES } from '../../core/constants/catalog';
import { FileUploadException, MediaNotFoundException, UnsupportedFileTypeException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { adminActivityService } from '../admin/admin-activity.service';
import { mediaRepository, MediaRow } from './media.repository';

/** Public URL under which an uploaded file is served. */
export const mediaUrl = (id: number) => `/api/v1/media/${id}/file`;

/**
 * The browser-supplied MIME type can be forged, so the file signature is checked too.
 * Returns the real type or null when the bytes are not a supported image.
 */
function detectImageType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.subarray(0, 4).toString('ascii') === 'GIF8') return 'image/gif';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp' && ['avif', 'avis'].includes(buffer.subarray(8, 12).toString('ascii'))) return 'image/avif';
  return null;
}

const withUrl = (row: MediaRow) => ({ ...row, url: mediaUrl(row.id) });

export const mediaService = {
  async upload(files: Express.Multer.File[], adminId: number) {
    if (files.length === 0) {
      throw new FileUploadException('No file was provided.');
    }
    const uploaded = [];
    for (const file of files) {
      const realType = detectImageType(file.buffer);
      if (!realType) {
        throw new UnsupportedFileTypeException([...ALLOWED_IMAGE_TYPES]);
      }
      const id = await mediaRepository.insert({
        originalName: file.originalname.slice(0, 255),
        mimeType: realType,
        sizeBytes: file.size,
        data: file.buffer,
        uploadedBy: adminId,
      });
      uploaded.push(withUrl((await mediaRepository.findById(id))!));
    }
    await adminActivityService.log(adminId, 'create', 'media', uploaded[0].id, `Uploaded ${uploaded.length} file(s)`);
    return uploaded;
  },

  async list(filters: { search?: string; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 24);
    const { rows, total } = await mediaRepository.list(filters.search, page);
    return buildPagedResult(rows.map(withUrl), page.page, page.pageSize, total);
  },

  async getFile(id: number) {
    const file = await mediaRepository.findFile(id);
    if (!file) throw new MediaNotFoundException(id);
    return file;
  },

  async updateAltText(id: number, altText: string | null) {
    const existing = await mediaRepository.findById(id);
    if (!existing) throw new MediaNotFoundException(id);
    await mediaRepository.updateAltText(id, altText);
    return withUrl((await mediaRepository.findById(id))!);
  },

  async remove(id: number, adminId: number) {
    const existing = await mediaRepository.findById(id);
    if (!existing) throw new MediaNotFoundException(id);
    await mediaRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'media', id, `Deleted file "${existing.originalName}"`);
  },
};
