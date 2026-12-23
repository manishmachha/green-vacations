import { ResourceNotFoundException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { resolveSlug } from '../../database/slug';
import { adminActivityService } from '../admin/admin-activity.service';
import { GalleryFilters, galleryRepository } from './gallery.repository';
import { GalleryCategoryBody, GalleryItemBody } from './gallery.validator';

type Query = Omit<GalleryFilters, 'activeOnly'> & { page?: number; pageSize?: number };

async function paged(filters: GalleryFilters, query: Query) {
  const page = toPageRequest(query.page, query.pageSize ?? 24);
  const { rows, total } = await galleryRepository.list(filters, page);
  return buildPagedResult(rows, page.page, page.pageSize, total);
}

export const galleryService = {
  listPublic: (query: Query) => paged({ ...query, activeOnly: true }, query),

  async filters() {
    const [categories, destinations] = await Promise.all([galleryRepository.listCategories(true), galleryRepository.listDestinations()]);
    return { categories: categories.map(({ name, slug, itemCount }) => ({ name, slug, itemCount })), destinations };
  },

  adminList: (query: Query) => paged({ ...query, activeOnly: false }, query),

  async createItem(body: GalleryItemBody, adminId: number) {
    const id = await galleryRepository.insertItem(body);
    await adminActivityService.log(adminId, 'create', 'gallery', id, `Added gallery photo "${body.title}"`);
    return (await galleryRepository.findItem(id))!;
  },

  async updateItem(id: number, body: GalleryItemBody, adminId: number) {
    if (!(await galleryRepository.findItem(id))) throw new ResourceNotFoundException('Gallery photo', id);
    await galleryRepository.updateItem(id, body);
    await adminActivityService.log(adminId, 'update', 'gallery', id, `Updated gallery photo "${body.title}"`);
    return (await galleryRepository.findItem(id))!;
  },

  async removeItem(id: number, adminId: number) {
    const item = await galleryRepository.findItem(id);
    if (!item) throw new ResourceNotFoundException('Gallery photo', id);
    await galleryRepository.removeItem(id);
    await adminActivityService.log(adminId, 'delete', 'gallery', id, `Deleted gallery photo "${item.title}"`);
  },

  listCategories: () => galleryRepository.listCategories(false),

  async createCategory(body: GalleryCategoryBody, adminId: number) {
    const slug = await resolveSlug('gallery_categories', { provided: body.slug, title: body.name, resource: 'gallery category' });
    const id = await galleryRepository.insertCategory(body, slug);
    await adminActivityService.log(adminId, 'create', 'gallery', id, `Added gallery category "${body.name}"`);
    return galleryRepository.listCategories(false);
  },

  async updateCategory(id: number, body: GalleryCategoryBody, adminId: number) {
    const existing = await galleryRepository.findCategory(id);
    if (!existing) throw new ResourceNotFoundException('Gallery category', id);
    const slug = await resolveSlug('gallery_categories', { provided: body.slug ?? existing.slug, title: body.name, excludeId: id, resource: 'gallery category' });
    await galleryRepository.updateCategory(id, body, slug);
    await adminActivityService.log(adminId, 'update', 'gallery', id, `Updated gallery category "${body.name}"`);
    return galleryRepository.listCategories(false);
  },

  async removeCategory(id: number, adminId: number) {
    const existing = await galleryRepository.findCategory(id);
    if (!existing) throw new ResourceNotFoundException('Gallery category', id);
    // Photos are kept; they simply lose the category.
    await galleryRepository.removeCategory(id);
    await adminActivityService.log(adminId, 'delete', 'gallery', id, `Deleted gallery category "${existing.name}"`);
  },
};
