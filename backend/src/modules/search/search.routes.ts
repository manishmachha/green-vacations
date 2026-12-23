import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { db } from '../../database/connection';
import { sendSuccess } from '../../core/responses/api-response';
import { validate } from '../../core/middleware/validate';
import { likePattern } from '../../core/utils/pagination';

/**
 * Typeahead for the search bar, mounted at /api/v1/search.
 * Returns a few matching destinations, packages and categories at once.
 */
export const searchRouter = Router();

searchRouter.get(
  '/suggestions',
  validate({ query: z.object({ q: z.string().trim().min(2).max(100) }) }),
  async (req: Request, res: Response) => {
    const pattern = likePattern(String(req.query['q']));
    const [destinations, products, categories] = await Promise.all([
      db.query(
        `SELECT name, slug, country, city FROM destinations
          WHERE is_active = 1 AND (name LIKE ? OR country LIKE ? OR city LIKE ?) ORDER BY is_featured DESC, name LIMIT 4`,
        [pattern, pattern, pattern],
      ),
      db.query(
        `SELECT p.title, p.slug, d.name AS destination_name FROM products p JOIN destinations d ON d.id = p.destination_id
          WHERE p.status = 'published' AND d.is_active = 1 AND (p.title LIKE ? OR d.name LIKE ?) ORDER BY p.view_count DESC LIMIT 5`,
        [pattern, pattern],
      ),
      db.query(`SELECT name, slug, type FROM categories WHERE is_active = 1 AND name LIKE ? ORDER BY sort_order LIMIT 4`, [pattern]),
    ]);
    sendSuccess(res, { destinations, products, categories }, 'Suggestions retrieved successfully.');
  },
);
