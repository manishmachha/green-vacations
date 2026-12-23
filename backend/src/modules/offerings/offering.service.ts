import { ResourceNotFoundException } from '../../core/exceptions';
import { resolveSlug } from '../../database/slug';
import { adminActivityService } from '../admin/admin-activity.service';
import { OfferingModule, OfferingRow, ShowcaseRow, offeringRepository } from './offering.repository';
import { OfferingBody, ShowcaseBody } from './offering.validator';

/** MariaDB hands JSON columns back as strings and MySQL as parsed values; accept both. */
function toList(value: unknown): string[] {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

const toDto = (row: OfferingRow) => ({ ...row, highlights: toList(row.highlights) });
const toShowcaseDto = (row: ShowcaseRow) => row;

export const offeringService = {
  // -- Public -------------------------------------------------------------------
  async listPublic(query: { module?: OfferingModule; featured?: boolean }) {
    return (await offeringRepository.list({ ...query, publishedOnly: true })).map(toDto);
  },

  /** One service with its inspiration photos and the other services in the same module. */
  async getPublic(slug: string) {
    const row = await offeringRepository.findPublishedBySlug(slug);
    if (!row) throw new ResourceNotFoundException('Service', slug);
    const [showcase, siblings] = await Promise.all([
      offeringRepository.listShowcase({ module: row.module, offeringSlug: slug, activeOnly: true, limit: 12 }),
      offeringRepository.list({ module: row.module, publishedOnly: true }),
    ]);
    return { ...toDto(row), showcase: showcase.map(toShowcaseDto), related: siblings.filter((item) => item.id !== row.id).map(toDto) };
  },

  async listShowcasePublic(query: { module?: OfferingModule; offering?: string; limit?: number }) {
    const rows = await offeringRepository.listShowcase({ module: query.module, offeringSlug: query.offering, activeOnly: true, limit: query.limit });
    return rows.map(toShowcaseDto);
  },

  // -- Admin --------------------------------------------------------------------
  async adminList(query: { module?: OfferingModule }) {
    return (await offeringRepository.list({ module: query.module, publishedOnly: false })).map(toDto);
  },

  async adminGet(id: number) {
    const row = await offeringRepository.findById(id);
    if (!row) throw new ResourceNotFoundException('Service', id);
    return toDto(row);
  },

  async create(body: OfferingBody, adminId: number) {
    const slug = await resolveSlug('service_offerings', { provided: body.slug, title: body.name, resource: 'service' });
    const id = await offeringRepository.insert(body, slug);
    await adminActivityService.log(adminId, 'create', 'service', id, `Added ${body.module} service "${body.name}"`);
    return offeringService.adminGet(id);
  },

  async update(id: number, body: OfferingBody, adminId: number) {
    if (!(await offeringRepository.findById(id))) throw new ResourceNotFoundException('Service', id);
    const slug = await resolveSlug('service_offerings', { provided: body.slug, title: body.name, excludeId: id, resource: 'service' });
    await offeringRepository.update(id, body, slug);
    await adminActivityService.log(adminId, 'update', 'service', id, `Updated ${body.module} service "${body.name}"`);
    return offeringService.adminGet(id);
  },

  async remove(id: number, adminId: number) {
    const row = await offeringRepository.findById(id);
    if (!row) throw new ResourceNotFoundException('Service', id);
    await offeringRepository.remove(id);
    await adminActivityService.log(adminId, 'delete', 'service', id, `Deleted ${row.module} service "${row.name}"`);
  },

  async adminListShowcase(query: { module?: OfferingModule }) {
    return (await offeringRepository.listShowcase({ module: query.module, activeOnly: false })).map(toShowcaseDto);
  },

  async createShowcase(body: ShowcaseBody, adminId: number) {
    const id = await offeringRepository.insertShowcase(body);
    await adminActivityService.log(adminId, 'create', 'showcase', id, `Added ${body.module} inspiration photo "${body.title}"`);
    return (await offeringRepository.findShowcase(id))!;
  },

  async updateShowcase(id: number, body: ShowcaseBody, adminId: number) {
    if (!(await offeringRepository.findShowcase(id))) throw new ResourceNotFoundException('Showcase item', id);
    await offeringRepository.updateShowcase(id, body);
    await adminActivityService.log(adminId, 'update', 'showcase', id, `Updated inspiration photo "${body.title}"`);
    return (await offeringRepository.findShowcase(id))!;
  },

  async removeShowcase(id: number, adminId: number) {
    const row = await offeringRepository.findShowcase(id);
    if (!row) throw new ResourceNotFoundException('Showcase item', id);
    await offeringRepository.removeShowcase(id);
    await adminActivityService.log(adminId, 'delete', 'showcase', id, `Deleted inspiration photo "${row.title}"`);
  },
};
