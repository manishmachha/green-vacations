import { resolveSlug } from '../../database/slug';
import { CategoryNotFoundException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { adminActivityService } from '../admin/admin-activity.service';
import { categoryRepository } from './category.repository';
import { CategoryFilters } from './category.types';
import { CategoryBody } from './category.validator';

export const categoryService = {
  /** Active categories for the public site (no paging: the set is small). */
  async listPublic(type?: 'category' | 'theme' | 'style') {
    const { rows } = await categoryRepository.list({ type, activeOnly: true });
    return rows;
  },

  async getPublic(slug: string) {
    const category = await categoryRepository.findActiveBySlug(slug);
    if (!category) throw new CategoryNotFoundException(slug);
    return category;
  },

  async adminList(filters: Omit<CategoryFilters, 'activeOnly'>) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await categoryRepository.list({ ...filters, activeOnly: false }, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async adminGet(id: number) {
    const category = await categoryRepository.findById(id);
    if (!category) throw new CategoryNotFoundException(id);
    return category;
  },

  async create(body: CategoryBody, adminId: number) {
    const slug = await resolveSlug('categories', { provided: body.slug, title: body.name, resource: 'category' });
    const id = await categoryRepository.insert(body, slug);
    await adminActivityService.log(adminId, 'create', 'category', id, `Created ${body.type} "${body.name}"`);
    return categoryService.adminGet(id);
  },

  async update(id: number, body: CategoryBody, adminId: number) {
    const existing = await categoryService.adminGet(id);
    const slug = await resolveSlug('categories', {
      provided: body.slug ?? existing.slug,
      title: body.name,
      excludeId: id,
      resource: 'category',
    });
    await categoryRepository.update(id, body, slug);
    await adminActivityService.log(adminId, 'update', 'category', id, `Updated ${body.type} "${body.name}"`);
    return categoryService.adminGet(id);
  },

  async remove(id: number, adminId: number) {
    const existing = await categoryService.adminGet(id);
    await categoryRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'category', id, `Deleted ${existing.type} "${existing.name}"`);
  },
};
