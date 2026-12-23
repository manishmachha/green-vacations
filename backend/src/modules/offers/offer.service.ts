import { withTransaction } from '../../database/connection';
import { resolveSlug } from '../../database/slug';
import { OfferNotFoundException, ValidationException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { adminActivityService } from '../admin/admin-activity.service';
import { productRepository } from '../products/product.repository';
import { toProductCard } from '../products/product.service';
import { OfferRow, offerRepository } from './offer.repository';
import { OfferBody } from './offer.validator';

type OfferStatus = 'active' | 'scheduled' | 'expired' | 'inactive';

/** Derives the display status from the flag and the validity window (UTC dates). */
function statusOf(offer: OfferRow): OfferStatus {
  if (!offer.isActive) return 'inactive';
  const today = new Date().toISOString().slice(0, 10);
  if (offer.startDate > today) return 'scheduled';
  if (offer.endDate < today) return 'expired';
  return 'active';
}

const withStatus = (offer: OfferRow) => ({ ...offer, status: statusOf(offer) });

export const offerService = {
  async listPublic(limit: number) {
    return (await offerRepository.listActive(limit)).map(withStatus);
  },

  async featuredPublic(limit: number) {
    return (await offerRepository.listActive(limit, true)).map(withStatus);
  },

  async getPublic(slug: string) {
    const offer = await offerRepository.findActiveBySlug(slug);
    if (!offer) throw new OfferNotFoundException(slug);
    const productIds = await offerRepository.listPublishedProductIds(offer.id);
    const products = await productRepository.findPublishedByIds(productIds);
    return { ...withStatus(offer), products: products.map(toProductCard) };
  },

  /** Offers with their products, used by the public Offers & Deals page. */
  async listPublicWithProducts(limit: number) {
    const offers = await offerService.listPublic(limit);
    return Promise.all(
      offers.map(async (offer) => {
        const ids = (await offerRepository.listPublishedProductIds(offer.id)).slice(0, 8);
        const products = await productRepository.findPublishedByIds(ids);
        return { ...offer, products: products.map(toProductCard) };
      }),
    );
  },

  async adminList(filters: { search?: string; status?: string; featured?: boolean; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await offerRepository.list(filters, page);
    return buildPagedResult(rows.map(withStatus), page.page, page.pageSize, total);
  },

  async adminGet(id: number) {
    const offer = await offerRepository.findById(id);
    if (!offer) throw new OfferNotFoundException(id);
    return { ...withStatus(offer), productIds: await offerRepository.listProductIds(id) };
  },

  async create(body: OfferBody, adminId: number) {
    await offerService.assertProductsExist(body.productIds);
    const id = await withTransaction(async (tx) => {
      const slug = await resolveSlug('offers', { provided: body.slug, title: body.title, resource: 'offer' }, tx);
      const offerId = await offerRepository.insert(body, slug, tx);
      await offerRepository.replaceProducts(offerId, body.productIds, tx);
      return offerId;
    });
    await adminActivityService.log(adminId, 'create', 'offer', id, `Created offer "${body.title}"`);
    return offerService.adminGet(id);
  },

  async update(id: number, body: OfferBody, adminId: number) {
    const existing = await offerService.adminGet(id);
    await offerService.assertProductsExist(body.productIds);
    await withTransaction(async (tx) => {
      const slug = await resolveSlug('offers', { provided: body.slug ?? existing.slug, title: body.title, excludeId: id, resource: 'offer' }, tx);
      await offerRepository.update(id, body, slug, tx);
      await offerRepository.replaceProducts(id, body.productIds, tx);
    });
    await adminActivityService.log(adminId, 'update', 'offer', id, `Updated offer "${body.title}"`);
    return offerService.adminGet(id);
  },

  async setActive(id: number, isActive: boolean, adminId: number) {
    const existing = await offerService.adminGet(id);
    await offerRepository.setActive(id, isActive);
    await adminActivityService.log(adminId, 'status', 'offer', id, `${isActive ? 'Activated' : 'Deactivated'} offer "${existing.title}"`);
    return offerService.adminGet(id);
  },

  async remove(id: number, adminId: number) {
    const existing = await offerService.adminGet(id);
    await offerRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'offer', id, `Deleted offer "${existing.title}"`);
  },

  async assertProductsExist(productIds: number[]) {
    const unique = [...new Set(productIds)];
    if ((await offerRepository.countExistingProducts(unique)) !== unique.length) {
      throw new ValidationException([{ field: 'productIds', code: 'INVALID_REFERENCE', message: 'One or more selected products do not exist.' }]);
    }
  },
};
