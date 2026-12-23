import { db, queryOne } from '../../database/connection';
import { PageRequest, likePattern } from '../../core/utils/pagination';

export interface MediaRow {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  createdAt: string;
}

export const mediaRepository = {
  async insert(file: { originalName: string; mimeType: string; sizeBytes: number; data: Buffer; uploadedBy: number }): Promise<number> {
    const result = await db.execute(
      'INSERT INTO media (original_name, mime_type, size_bytes, data, uploaded_by) VALUES (?, ?, ?, ?, ?)',
      [file.originalName, file.mimeType, file.sizeBytes, file.data, file.uploadedBy],
    );
    return result.insertId;
  },

  async list(search: string | undefined, page: PageRequest): Promise<{ rows: MediaRow[]; total: number }> {
    const where = search ? 'WHERE original_name LIKE ?' : '';
    const params = search ? [likePattern(search)] : [];
    const count = await queryOne<{ total: number }>(db, `SELECT COUNT(*) AS total FROM media ${where}`, params);
    // The binary column is deliberately not selected for listings.
    const rows = await db.query<MediaRow>(
      `SELECT id, original_name, mime_type, size_bytes, alt_text, created_at FROM media ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, page.pageSize, page.offset],
    );
    return { rows, total: count?.total ?? 0 };
  },

  async findById(id: number): Promise<MediaRow | null> {
    return queryOne(db, 'SELECT id, original_name, mime_type, size_bytes, alt_text, created_at FROM media WHERE id = ?', [id]);
  },

  async findFile(id: number): Promise<{ mimeType: string; data: Buffer } | null> {
    // Raw connection result is used so the Buffer is returned untouched.
    return queryOne(db, 'SELECT mime_type, data FROM media WHERE id = ?', [id]);
  },

  async updateAltText(id: number, altText: string | null): Promise<void> {
    await db.execute('UPDATE media SET alt_text = ? WHERE id = ?', [altText, id]);
  },

  async remove(id: number): Promise<void> {
    await db.execute('DELETE FROM media WHERE id = ?', [id]);
  },

  async count(): Promise<number> {
    const row = await queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM media');
    return row?.total ?? 0;
  },
};
