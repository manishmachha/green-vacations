import { resolveSlug } from '../../database/slug';
import { DestinationNotFoundException, ResourceInUseException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { adminActivityService } from '../admin/admin-activity.service';
import { destinationRepository } from './destination.repository';
import { DestinationFilters } from './destination.types';
import { DestinationBody } from './destination.validator';

export const destinationService = {
  async listPublic(filters: Omit<DestinationFilters, 'activeOnly'>) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 12);
    const { rows, total } = await destinationRepository.list({ ...filters, activeOnly: true }, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async getPublic(slug: string) {
    const destination = await destinationRepository.findActiveBySlug(slug);
    if (!destination) throw new DestinationNotFoundException(slug);
    const similar = await destinationRepository.findSimilar(destination, 4);
    return { ...destination, similarDestinations: similar };
  },

  /** Used by the home page sections. */
  async trending(limit: number) {
    const { rows } = await destinationRepository.list({ trending: true, activeOnly: true }, toPageRequest(1, limit));
    return rows;
  },

  async featured(limit: number) {
    const { rows } = await destinationRepository.list({ featured: true, activeOnly: true }, toPageRequest(1, limit));
    return rows;
  },

  /** Hand-picked destinations for a home page section, in the order given. */
  async byIds(ids: number[]) {
    const { rows } = await destinationRepository.list({ ids, activeOnly: true }, null);
    return ids.map((id) => rows.find((row) => row.id === id)).filter((row) => row !== undefined);
  },

  listCountries: () => destinationRepository.listCountries(),
  index: () => destinationRepository.listIndex(),

  async adminList(filters: Omit<DestinationFilters, 'activeOnly'>) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await destinationRepository.list({ ...filters, activeOnly: false }, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  /** Every destination, for dropdowns in admin forms. */
  async adminOptions() {
    const { rows } = await destinationRepository.list({ activeOnly: false }, null);
    return rows.map(({ id, name, country, city, isActive }) => ({ id, name, country, city, isActive }));
  },

  async adminGet(id: number) {
    const destination = await destinationRepository.findById(id);
    if (!destination) throw new DestinationNotFoundException(id);
    return destination;
  },

  async create(body: DestinationBody, adminId: number) {
    const slug = await resolveSlug('destinations', { provided: body.slug, title: body.name, resource: 'destination' });
    const id = await destinationRepository.insert(body, slug);
    await adminActivityService.log(adminId, 'create', 'destination', id, `Created destination "${body.name}"`);
    return destinationService.adminGet(id);
  },

  async update(id: number, body: DestinationBody, adminId: number) {
    const existing = await destinationService.adminGet(id);
    const slug = await resolveSlug('destinations', {
      provided: body.slug ?? existing.slug,
      title: body.name,
      excludeId: id,
      resource: 'destination',
    });
    await destinationRepository.update(id, body, slug);
    await adminActivityService.log(adminId, 'update', 'destination', id, `Updated destination "${body.name}"`);
    return destinationService.adminGet(id);
  },

  async remove(id: number, adminId: number) {
    const existing = await destinationService.adminGet(id);
    const productCount = await destinationRepository.countProducts(id);
    if (productCount > 0) {
      throw new ResourceInUseException(
        `"${existing.name}" has ${productCount} product(s). Move or delete them before removing the destination.`,
      );
    }
    await destinationRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'destination', id, `Deleted destination "${existing.name}"`);
  },
};
