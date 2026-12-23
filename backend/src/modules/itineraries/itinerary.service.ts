import { withTransaction } from '../../database/connection';
import {
  ItineraryNotFoundException,
  ProductNotFoundException,
  ResourceAlreadyExistsException,
} from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { adminActivityService } from '../admin/admin-activity.service';
import { productRepository } from '../products/product.repository';
import { itineraryRepository } from './itinerary.repository';
import { ItineraryBody } from './itinerary.validator';

export const itineraryService = {
  async featuredPublic(limit: number) {
    const { rows } = await itineraryRepository.list({ featured: true, publicOnly: true }, toPageRequest(1, limit));
    return rows;
  },

  async adminList(filters: { search?: string; featured?: boolean; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await itineraryRepository.list({ ...filters, publicOnly: false }, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  adminProductOptions: () => itineraryRepository.productOptions(),

  async adminGet(id: number) {
    const itinerary = await itineraryRepository.findById(id);
    if (!itinerary) throw new ItineraryNotFoundException(id);
    const days = await itineraryRepository.listDays(id);
    return { ...itinerary, days: days.map((day) => ({ ...day, activities: day.activities ?? [] })) };
  },

  async create(body: ItineraryBody, adminId: number) {
    await itineraryService.assertProductAvailable(body.productId);
    const id = await withTransaction(async (tx) => {
      const itineraryId = await itineraryRepository.insert(body, tx);
      await itineraryRepository.replaceDays(itineraryId, body.days, tx);
      return itineraryId;
    });
    await adminActivityService.log(adminId, 'create', 'itinerary', id, `Created itinerary "${body.title}"`);
    return itineraryService.adminGet(id);
  },

  async update(id: number, body: ItineraryBody, adminId: number) {
    await itineraryService.adminGet(id);
    await itineraryService.assertProductAvailable(body.productId, id);
    await withTransaction(async (tx) => {
      await itineraryRepository.update(id, body, tx);
      await itineraryRepository.replaceDays(id, body.days, tx);
    });
    await adminActivityService.log(adminId, 'update', 'itinerary', id, `Updated itinerary "${body.title}"`);
    return itineraryService.adminGet(id);
  },

  async remove(id: number, adminId: number) {
    const existing = await itineraryService.adminGet(id);
    await itineraryRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'itinerary', id, `Deleted itinerary "${existing.title}"`);
  },

  /** A product can own only one itinerary, and it must exist. */
  async assertProductAvailable(productId: number, ignoreItineraryId?: number) {
    if (!(await productRepository.adminFindById(productId))) {
      throw new ProductNotFoundException(productId);
    }
    const owner = await itineraryRepository.findIdByProduct(productId);
    if (owner !== null && owner !== ignoreItineraryId) {
      throw new ResourceAlreadyExistsException('This product already has an itinerary.', 'ITINERARY_EXISTS');
    }
  },
};
