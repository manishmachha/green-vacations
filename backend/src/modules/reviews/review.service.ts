import { ForbiddenException, InvalidRequestException, ProductNotFoundException, ResourceNotFoundException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { alerts } from '../../core/notifications';
import { adminActivityService } from '../admin/admin-activity.service';
import { productRepository } from '../products/product.repository';
import { ReviewRow, reviewRepository } from './review.repository';
import { ReviewBody } from './review.validator';

/** Public shape: never exposes user ids or status. */
const toPublic = (review: ReviewRow) => ({
  id: review.id, rating: review.rating, title: review.title, comment: review.comment, authorName: review.authorName, createdAt: review.createdAt,
});

async function publishedProduct(slug: string) {
  const product = await productRepository.findPublishedBySlug(slug);
  if (!product) throw new ProductNotFoundException(slug);
  return product;
}

/** Home page testimonials: featured reviews plus the overall score. */
const toFeatured = (review: ReviewRow) => ({
  ...toPublic(review), productTitle: review.productTitle, productSlug: review.productSlug, destinationName: review.destinationName,
});

export const reviewService = {
  async featured(limit: number) {
    const [rows, overall] = await Promise.all([reviewRepository.listFeatured(limit), reviewRepository.overall()]);
    return { summary: overall, items: rows.map(toFeatured) };
  },

  async list(slug: string, query: { page?: number; pageSize?: number }, userId?: number) {
    const product = await publishedProduct(slug);
    const page = toPageRequest(query.page, query.pageSize ?? 6);
    const [{ rows, total }, distribution, mine] = await Promise.all([
      reviewRepository.listPublished(product.id, page),
      reviewRepository.distribution(product.id),
      userId ? reviewRepository.findMine(product.id, userId) : Promise.resolve(null),
    ]);
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distribution.forEach((row) => (counts[row.rating] = row.total));
    return {
      summary: { average: product.rating, count: product.reviewCount, distribution: counts },
      mine: mine ? { ...toPublic(mine), status: mine.status } : null,
      ...buildPagedResult(rows.map(toPublic), page.page, page.pageSize, total),
    };
  },

  async saveMine(slug: string, userId: number, isAdmin: boolean, body: ReviewBody) {
    if (isAdmin) throw new ForbiddenException('Reviews are written from customer accounts.');
    const product = await publishedProduct(slug);
    await reviewRepository.upsert(product.id, userId, { rating: body.rating, title: body.title, comment: body.comment });
    await reviewRepository.refreshProductAggregates(product.id);
    const saved = (await reviewRepository.findMine(product.id, userId))!;
    alerts.reviewSaved({ productTitle: product.title, rating: saved.rating, title: saved.title, comment: saved.comment, authorName: saved.authorName });
    return { ...toPublic(saved), status: saved.status };
  },

  async removeMine(slug: string, userId: number) {
    const product = await publishedProduct(slug);
    await reviewRepository.removeMine(product.id, userId);
    await reviewRepository.refreshProductAggregates(product.id);
  },

  async adminList(filters: { search?: string; status?: string; rating?: number; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await reviewRepository.adminList(filters, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async adminSetStatus(id: number, status: string, adminId: number) {
    const review = await reviewRepository.findById(id);
    if (!review) throw new ResourceNotFoundException('Review', id);
    await reviewRepository.setStatus(id, status);
    await reviewRepository.refreshProductAggregates(review.productId);
    const verb: Record<string, string> = { published: 'Approved', hidden: 'Hid', rejected: 'Rejected', pending: 'Held' };
    await adminActivityService.log(adminId, 'status', 'review', id, `${verb[status] ?? 'Updated'} a review of "${review.productTitle}"`);
    return (await reviewRepository.findById(id))!;
  },

  async adminSetFeatured(id: number, featured: boolean, adminId: number) {
    const review = await reviewRepository.findById(id);
    if (!review) throw new ResourceNotFoundException('Review', id);
    if (featured && review.status !== 'published') throw new InvalidRequestException('Approve the review before featuring it.');
    await reviewRepository.setFeatured(id, featured);
    await adminActivityService.log(adminId, 'update', 'review', id, `${featured ? 'Featured' : 'Unfeatured'} a review of "${review.productTitle}"`);
    return (await reviewRepository.findById(id))!;
  },

  async adminRemove(id: number, adminId: number) {
    const review = await reviewRepository.findById(id);
    if (!review) throw new ResourceNotFoundException('Review', id);
    await reviewRepository.remove(id);
    await reviewRepository.refreshProductAggregates(review.productId);
    await adminActivityService.log(adminId, 'delete', 'review', id, `Deleted a review of "${review.productTitle}"`);
  },
};
