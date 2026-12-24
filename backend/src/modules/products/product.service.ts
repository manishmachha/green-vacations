import { Request } from 'express';
import { withTransaction } from '../../database/connection';
import { resolveSlug } from '../../database/slug';
import {
  DestinationNotFoundException,
  InvalidRequestException,
  ProductNotFoundException,
  ValidationException,
} from '../../core/exceptions';
import { buildPagedResult, PagedResult } from '../../core/responses/api-response';
import { siteSettings } from '../../core/site/site-settings';
import { toPageRequest } from '../../core/utils/pagination';
import { activityRepository } from '../users/activity.repository';
import { userRepository } from '../users/user.repository';
import { adminActivityService } from '../admin/admin-activity.service';
import { ProductBody } from './product.validator';
import { ProductWriteData, productRepository } from './product.repository';
import {
  AdminProductDto,
  AdminProductFilters,
  ProductCardDto,
  ProductCardRow,
  ProductDetailDto,
  ProductListFilters,
  ProductStatus,
} from './product.types';

/** Converts a listing row into the public card shape. */
export function toProductCard(row: ProductCardRow): ProductCardDto {
  const discountPercent = row.price > 0 ? Math.round(((row.price - row.finalPrice) / row.price) * 100) : 0;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    shortDescription: row.shortDescription,
    heroImageUrl: row.heroImageUrl,
    imageFocal: row.imageFocal,
    destinationName: row.destinationName,
    destinationSlug: row.destinationSlug,
    country: row.country,
    city: row.city,
    durationDays: row.durationDays,
    durationNights: row.durationNights,
    price: row.price,
    finalPrice: row.finalPrice,
    discountPercent,
    offerTitle: row.offerTitle,
    rating: row.rating,
    reviewCount: row.reviewCount,
    holidayType: row.holidayType,
    adventureLevel: row.adventureLevel,
    tourType: row.tourType,
    isFeatured: row.isFeatured,
    isTrending: row.isTrending,
  };
}

const toCards = (rows: ProductCardRow[]) => rows.map(toProductCard);

export const productService = {
  // -- Public ---------------------------------------------------------------
  async list(filters: ProductListFilters, userId?: number): Promise<PagedResult<ProductCardDto>> {
    const page = toPageRequest(filters.page, filters.pageSize);
    // With prices hidden, filtering or ordering by price would still give them away.
    if (!(await siteSettings.showPrices())) {
      filters = { ...filters, minPrice: undefined, maxPrice: undefined, sort: filters.sort.startsWith('price_') ? 'recommended' : filters.sort };
    }
    const { rows, total } = await productRepository.findPublished({ ...filters, focusFirst: true }, page);
    // Search history powers personalisation; only the first page counts as a deliberate search.
    if (userId && filters.search && page.page === 1) {
      await activityRepository.record(userId, 'search', { searchQuery: filters.search.slice(0, 200) });
    }
    return buildPagedResult(toCards(rows), page.page, page.pageSize, total);
  },

  async featured(limit: number): Promise<ProductCardDto[]> {
    const { rows } = await productRepository.findPublished({ featured: true, sort: 'recommended' }, toPageRequest(1, limit));
    return toCards(rows);
  },

  async trending(limit: number): Promise<ProductCardDto[]> {
    const { rows } = await productRepository.findPublished({ trending: true, sort: 'trending' }, toPageRequest(1, limit));
    return toCards(rows);
  },

  async popular(limit: number): Promise<ProductCardDto[]> {
    const { rows } = await productRepository.findPublished({ sort: 'popularity' }, toPageRequest(1, limit));
    return toCards(rows);
  },

  /**
   * "For You": products near what the signed-in user viewed, saved or said they like.
   * Guests (and users without history) receive general recommendations.
   */
  async recommended(limit: number, userId?: number): Promise<{ personalised: boolean; items: ProductCardDto[] }> {
    if (userId) {
      const signalIds = await activityRepository.recentProductSignals(userId, 30);
      const user = await userRepository.findById(userId);
      const interests = await productRepository.findInterestIds([...new Set(signalIds)]);
      const preferredCategories = user?.preferences?.categoryIds ?? [];
      const categoryIds = [...new Set([...preferredCategories, ...interests.categoryIds])];
      const matches = await productRepository.findPersonalised(
        { destinationIds: interests.destinationIds, categoryIds, excludeIds: signalIds.slice(0, 10) },
        limit,
      );
      if (matches.length > 0) {
        const cards = toCards(matches);
        if (cards.length < limit) {
          const fill = await productService.generalRecommendations(limit, cards.map((card) => card.id));
          cards.push(...fill.slice(0, limit - cards.length));
        }
        return { personalised: true, items: cards };
      }
    }
    return { personalised: false, items: await productService.generalRecommendations(limit, []) };
  },

  async generalRecommendations(limit: number, excludeIds: number[]): Promise<ProductCardDto[]> {
    const { rows } = await productRepository.findPublished({ sort: 'recommended' }, toPageRequest(1, limit + excludeIds.length));
    return toCards(rows.filter((row) => !excludeIds.includes(row.id))).slice(0, limit);
  },

  async getBySlug(slug: string, userId?: number): Promise<ProductDetailDto> {
    const row = await productRepository.findPublishedBySlug(slug);
    if (!row) {
      throw new ProductNotFoundException(slug);
    }
    const [images, categories, itinerary, offers, destination] = await Promise.all([
      productRepository.listImages(row.id),
      productRepository.listCategories(row.id),
      productRepository.findItinerary(row.id),
      productRepository.listActiveOffers(row.id),
      Promise.resolve({
        id: row.destinationId as number,
        name: row.destinationName,
        slug: row.destinationSlug,
        country: row.country,
        city: row.city,
        imageUrl: row.destinationImageUrl as string | null,
      }),
    ]);
    await productRepository.incrementViews(row.id);
    if (userId) {
      await activityRepository.record(userId, 'view_product', { productId: row.id });
    }
    const gallery = images.length ? images : row.heroImageUrl ? [{ url: row.heroImageUrl, altText: row.title }] : [];
    return {
      ...toProductCard(row),
      description: row['description'],
      highlights: row['highlights'] ?? [],
      inclusions: row['inclusions'] ?? [],
      exclusions: row['exclusions'] ?? [],
      accommodation: row['accommodation'],
      travelInfo: row['travelInfo'],
      destination,
      images: gallery,
      categories,
      itinerary,
      offers,
      seoTitle: row['seoTitle'],
      seoDescription: row['seoDescription'],
    };
  },

  async related(slug: string, limit: number): Promise<ProductCardDto[]> {
    const row = await productRepository.findPublishedBySlug(slug);
    if (!row) {
      throw new ProductNotFoundException(slug);
    }
    const categoryIds = await productRepository.listCategoryIds(row.id);
    return toCards(await productRepository.findRelated(row.id, row['destinationId'], categoryIds, limit));
  },

  async filterOptions() {
    const { prices, locations } = await productRepository.findFilterOptions();
    const countries = [...new Set(locations.map((location) => location.country))];
    const cities = [...new Set(locations.map((location) => location.city).filter((city): city is string => !!city))];
    return {
      countries,
      cities,
      minPrice: prices?.minPrice ?? 0,
      maxPrice: prices?.maxPrice ?? 0,
      maxDays: prices?.maxDays ?? 0,
    };
  },

  // -- Admin ----------------------------------------------------------------
  async adminList(filters: AdminProductFilters): Promise<PagedResult<ProductCardRow & { discountPercent: number }>> {
    const page = toPageRequest(filters.page, filters.pageSize);
    const { rows, total } = await productRepository.adminList(filters, page);
    const items = rows.map((row) => ({ ...row, discountPercent: toProductCard(row).discountPercent }));
    return buildPagedResult(items, page.page, page.pageSize, total);
  },

  async adminGet(id: number): Promise<AdminProductDto> {
    const row = await productRepository.adminFindById(id);
    if (!row) {
      throw new ProductNotFoundException(id);
    }
    const [images, categoryIds] = await Promise.all([productRepository.listImages(id), productRepository.listCategoryIds(id)]);
    return {
      ...row,
      highlights: row.highlights ?? [],
      inclusions: row.inclusions ?? [],
      exclusions: row.exclusions ?? [],
      categoryIds,
      images,
    };
  },

  async create(body: ProductBody, adminId: number): Promise<AdminProductDto> {
    await productService.assertReferencesExist(body);
    const id = await withTransaction(async (tx) => {
      const slug = await resolveSlug('products', { provided: body.slug, title: body.title, resource: 'product' }, tx);
      const productId = await productRepository.insert(productService.toWriteData(body, slug), tx);
      await productRepository.replaceCategories(productId, body.categoryIds, tx);
      await productRepository.replaceImages(productId, body.images, tx);
      return productId;
    });
    await adminActivityService.log(adminId, 'create', 'product', id, `Created product "${body.title}"`);
    return productService.adminGet(id);
  },

  async update(id: number, body: ProductBody, adminId: number): Promise<AdminProductDto> {
    const existing = await productRepository.adminFindById(id);
    if (!existing) {
      throw new ProductNotFoundException(id);
    }
    await productService.assertReferencesExist(body);
    await withTransaction(async (tx) => {
      const slug = await resolveSlug(
        'products',
        { provided: body.slug ?? existing.slug, title: body.title, excludeId: id, resource: 'product' },
        tx,
      );
      await productRepository.update(id, productService.toWriteData(body, slug), tx);
      await productRepository.replaceCategories(id, body.categoryIds, tx);
      await productRepository.replaceImages(id, body.images, tx);
    });
    await adminActivityService.log(adminId, 'update', 'product', id, `Updated product "${body.title}"`);
    return productService.adminGet(id);
  },

  async changeStatus(id: number, status: ProductStatus, adminId: number): Promise<AdminProductDto> {
    const existing = await productRepository.adminFindById(id);
    if (!existing) {
      throw new ProductNotFoundException(id);
    }
    await productRepository.setStatus(id, status);
    await adminActivityService.log(
      adminId,
      status === 'published' ? 'publish' : 'unpublish',
      'product',
      id,
      `${status === 'published' ? 'Published' : 'Unpublished'} product "${existing.title}"`,
    );
    return productService.adminGet(id);
  },

  async remove(id: number, adminId: number): Promise<void> {
    const existing = await productRepository.adminFindById(id);
    if (!existing) {
      throw new ProductNotFoundException(id);
    }
    await productRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'product', id, `Deleted product "${existing.title}"`);
  },

  // -- Helpers --------------------------------------------------------------
  async assertReferencesExist(body: ProductBody): Promise<void> {
    if (!(await productRepository.destinationExists(body.destinationId))) {
      throw new DestinationNotFoundException(body.destinationId);
    }
    const uniqueCategoryIds = [...new Set(body.categoryIds)];
    if ((await productRepository.countCategoryIds(uniqueCategoryIds)) !== uniqueCategoryIds.length) {
      throw new ValidationException([{ field: 'categoryIds', code: 'INVALID_REFERENCE', message: 'One or more selected categories do not exist.' }]);
    }
  },

  toWriteData(body: ProductBody, slug: string): ProductWriteData {
    if (body.isTrending && body.status !== 'published') {
      // Draft products are invisible, so flagging them trending would be a silent no-op.
      throw new InvalidRequestException('Only published products can be marked as trending.');
    }
    return { ...body, slug };
  },

  /** Entry point for the optional-auth public endpoints. */
  userIdOf(req: Request): number | undefined {
    return req.user?.id;
  },
};
