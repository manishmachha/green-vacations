import { withTransaction } from '../../database/connection';
import { resolveSlug } from '../../database/slug';
import { PageNotFoundException, ResourceNotFoundException, ValidationException } from '../../core/exceptions';
import { buildPagedResult } from '../../core/responses/api-response';
import { toPageRequest } from '../../core/utils/pagination';
import { siteSettings } from '../../core/site/site-settings';
import { adminActivityService } from '../admin/admin-activity.service';
import { galleryService } from '../gallery/gallery.service';
import { categoryService } from '../categories/category.service';
import { destinationService } from '../destinations/destination.service';
import { itineraryService } from '../itineraries/itinerary.service';
import { offerService } from '../offers/offer.service';
import { offeringService } from '../offerings/offering.service';
import { reviewService } from '../reviews/review.service';
import { productRepository } from '../products/product.repository';
import { productService, toProductCard } from '../products/product.service';
import { cmsRepository, SectionRow } from './cms.repository';
import { BannerBody, CollectionBody, MenuItemBody, PageBody, SectionBody, SettingsBody } from './cms.validator';

const DEFAULT_SECTION_LIMIT = 8;
/** Reserved: the "home" page row only stores the home page's SEO metadata. */
const HOME_PAGE_SLUG = 'home';

const SETTING_KEYS = [
  'siteName', 'tagline', 'contactEmail', 'contactPhone', 'whatsapp', 'address', 'businessHours', 'footerText', 'instagramUrl', 'facebookUrl',
  'twitterUrl', 'youtubeUrl', 'linkedinUrl', 'showPrices', 'currencyCode', 'announcementEnabled', 'announcementText', 'announcementUrl',
] as const;
const SETTING_DEFAULTS: Partial<Record<(typeof SETTING_KEYS)[number], string>> = { showPrices: 'true', currencyCode: 'INR', announcementEnabled: 'false' };

export const cmsService = {
  // ===========================================================================
  // Public
  // ===========================================================================

  /** The home page: SEO plus every active section with its data already loaded. */
  async getHome(userId?: number) {
    const [seoPage, sections] = await Promise.all([cmsRepository.findPublishedPageBySlug(HOME_PAGE_SLUG), cmsRepository.listSections(true)]);
    const hydrated = await Promise.all(sections.map(async (section) => ({ ...cmsService.toSectionDto(section), data: await cmsService.loadSectionData(section, userId) })));
    return {
      seo: { title: seoPage?.seoTitle ?? null, description: seoPage?.seoDescription ?? null },
      sections: hydrated,
    };
  },

  toSectionDto: (section: SectionRow) => ({
    id: section.id,
    sectionType: section.sectionType,
    title: section.title,
    subtitle: section.subtitle,
    config: section.config ?? {},
    sortOrder: section.sortOrder,
    isActive: section.isActive,
  }),

  async loadSectionData(section: SectionRow, userId?: number): Promise<unknown> {
    const limit = section.config?.limit ?? DEFAULT_SECTION_LIMIT;
    switch (section.sectionType) {
      case 'hero':
        return { banners: await cmsRepository.listBanners(true, 'hero') };
      case 'promo_banner':
        return { banners: await cmsRepository.listBanners(true, 'promo') };
      case 'featured_products': {
        const picked = section.config?.productIds ?? [];
        return { products: picked.length ? (await productRepository.findPublishedByIds(picked)).map(toProductCard) : await productService.featured(limit) };
      }
      case 'featured_destinations': {
        const picked = section.config?.destinationIds ?? [];
        return { destinations: picked.length ? await destinationService.byIds(picked) : await destinationService.featured(limit) };
      }
      case 'popular_tours':
        return { products: await productService.popular(limit) };
      case 'recommended':
        return productService.recommended(limit, userId).then(({ personalised, items }) => ({ personalised, products: items }));
      case 'trending_destinations':
        return { destinations: await destinationService.trending(limit) };
      case 'season_finder':
        return { index: await destinationService.index() };
      case 'destination_marquee': {
        // Trending and featured places lead; the rest of the list fills the strip.
        const all = (await destinationService.index()).filter((d) => d.imageUrl);
        const rank = (d: (typeof all)[number]) => Number(Boolean(d.isTrending)) * 2 + Number(Boolean(d.isFeatured));
        return { index: [...all].sort((a, b) => rank(b) - rank(a) || (a.id % 13) - (b.id % 13)).slice(0, limit) };
      }
      case 'offers':
        return { offers: await offerService.featuredPublic(limit) };
      case 'testimonials':
        return reviewService.featured(limit);
      case 'events_spotlight':
        return cmsService.spotlight('events', limit);
      case 'mice_spotlight':
        return cmsService.spotlight('mice', limit);
      case 'charters_spotlight':
        return cmsService.spotlight('charters', limit);
      case 'gallery_preview':
        return { photos: (await galleryService.listPublic({ pageSize: Math.min(limit, 24) })).items };
      case 'categories':
        return { categories: await categoryService.listPublic() };
      case 'featured_itineraries':
        return { itineraries: await itineraryService.featuredPublic(limit) };
      case 'collection': {
        const collection = section.config?.collectionId ? await cmsRepository.findCollectionById(section.config.collectionId) : null;
        if (!collection || !collection.isActive) return { collection: null, products: [] };
        return { collection, products: await cmsService.collectionProducts(collection.id) };
      }
      default:
        return {};
    }
  },

  async collectionProducts(collectionId: number) {
    const ids = await cmsRepository.listCollectionProductIds(collectionId);
    return (await productRepository.findPublishedByIds(ids)).map(toProductCard);
  },

  async getPublicCollection(slug: string) {
    const collection = await cmsRepository.findActiveCollectionBySlug(slug);
    if (!collection) throw new ResourceNotFoundException('Collection', slug);
    return { ...collection, products: await cmsService.collectionProducts(collection.id) };
  },

  async listPublicCollections() {
    return cmsRepository.listCollections(true);
  },

  /** Service types plus a few inspiration photos for the Events, MICE or Charters block. */
  async spotlight(module: 'events' | 'mice' | 'charters', limit: number) {
    const [offerings, showcase] = await Promise.all([
      offeringService.listPublic({ module }),
      offeringService.listShowcasePublic({ module, limit: Math.min(limit, 12) }),
    ]);
    return { offerings, showcase };
  },

  async getMenus() {
    const items = await cmsRepository.listMenuItems(true);
    return {
      header: items.filter((item) => item.location === 'header'),
      footer: items.filter((item) => item.location === 'footer'),
    };
  },

  async getSettings() {
    const stored = await cmsRepository.listSettings();
    // Only listed keys are public; internal settings such as email routing stay private.
    return Object.fromEntries(SETTING_KEYS.map((key) => [key, stored[key] || (SETTING_DEFAULTS[key] ?? '')]));
  },

  async getPublicPage(slug: string) {
    const page = slug === HOME_PAGE_SLUG ? null : await cmsRepository.findPublishedPageBySlug(slug);
    if (!page) throw new PageNotFoundException(slug);
    return page;
  },

  // ===========================================================================
  // Admin: banners
  // ===========================================================================
  listBanners: () => cmsRepository.listBanners(false),

  async createBanner(body: BannerBody, adminId: number) {
    const id = await cmsRepository.insertBanner(body);
    await adminActivityService.log(adminId, 'create', 'banner', id, `Created ${body.placement} banner "${body.title}"`);
    return (await cmsRepository.findBanner(id))!;
  },

  async updateBanner(id: number, body: BannerBody, adminId: number) {
    if (!(await cmsRepository.findBanner(id))) throw new ResourceNotFoundException('Banner', id);
    await cmsRepository.updateBanner(id, body);
    await adminActivityService.log(adminId, 'update', 'banner', id, `Updated banner "${body.title}"`);
    return (await cmsRepository.findBanner(id))!;
  },

  async removeBanner(id: number, adminId: number) {
    const banner = await cmsRepository.findBanner(id);
    if (!banner) throw new ResourceNotFoundException('Banner', id);
    await cmsRepository.removeBanner(id);
    await adminActivityService.log(adminId, 'delete', 'banner', id, `Deleted banner "${banner.title}"`);
  },

  // ===========================================================================
  // Admin: home sections
  // ===========================================================================
  async listSections() {
    return (await cmsRepository.listSections(false)).map(cmsService.toSectionDto);
  },

  async createSection(body: SectionBody, adminId: number) {
    cmsService.assertCollectionConfig(body);
    const id = await cmsRepository.insertSection(body, await cmsRepository.nextSectionOrder());
    await adminActivityService.log(adminId, 'create', 'section', id, `Added home section "${body.title ?? body.sectionType}"`);
    return cmsService.toSectionDto((await cmsRepository.findSection(id))!);
  },

  async updateSection(id: number, body: SectionBody, adminId: number) {
    if (!(await cmsRepository.findSection(id))) throw new ResourceNotFoundException('Section', id);
    cmsService.assertCollectionConfig(body);
    await cmsRepository.updateSection(id, body);
    await adminActivityService.log(adminId, 'update', 'section', id, `Updated home section "${body.title ?? body.sectionType}"`);
    return cmsService.toSectionDto((await cmsRepository.findSection(id))!);
  },

  async reorderSections(ids: number[], adminId: number) {
    const existing = (await cmsRepository.listSections(false)).map((section) => section.id);
    if (ids.length !== existing.length || !ids.every((id) => existing.includes(id))) {
      throw new ValidationException([{ field: 'ids', code: 'INVALID_ORDER', message: 'The order must list every section exactly once.' }]);
    }
    await withTransaction((tx) => cmsRepository.reorderSections(ids, tx));
    await adminActivityService.log(adminId, 'update', 'section', null, 'Reordered home page sections');
    return cmsService.listSections();
  },

  async removeSection(id: number, adminId: number) {
    const section = await cmsRepository.findSection(id);
    if (!section) throw new ResourceNotFoundException('Section', id);
    await cmsRepository.removeSection(id);
    await adminActivityService.log(adminId, 'delete', 'section', id, `Removed home section "${section.title ?? section.sectionType}"`);
  },

  assertCollectionConfig(body: SectionBody) {
    if (body.sectionType === 'collection' && !body.config.collectionId) {
      throw new ValidationException([{ field: 'config.collectionId', code: 'REQUIRED', message: 'Select a collection for this section.' }]);
    }
  },

  // ===========================================================================
  // Admin: pages
  // ===========================================================================
  async listPages(filters: { search?: string; status?: string; page?: number; pageSize?: number }) {
    const page = toPageRequest(filters.page, filters.pageSize ?? 20);
    const { rows, total } = await cmsRepository.listPages(filters, page);
    return buildPagedResult(rows, page.page, page.pageSize, total);
  },

  async getPage(id: number) {
    const page = await cmsRepository.findPageById(id);
    if (!page) throw new PageNotFoundException(id);
    return page;
  },

  async createPage(body: PageBody, adminId: number) {
    const slug = await resolveSlug('cms_pages', { provided: body.slug, title: body.title, resource: 'page' });
    const id = await cmsRepository.insertPage(body, slug);
    await adminActivityService.log(adminId, 'create', 'page', id, `Created page "${body.title}"`);
    return cmsService.getPage(id);
  },

  async updatePage(id: number, body: PageBody, adminId: number) {
    const existing = await cmsService.getPage(id);
    const slug = await resolveSlug('cms_pages', { provided: body.slug ?? existing.slug, title: body.title, excludeId: id, resource: 'page' });
    await cmsRepository.updatePage(id, body, slug);
    await adminActivityService.log(adminId, 'update', 'page', id, `Updated page "${body.title}"`);
    return cmsService.getPage(id);
  },

  async removePage(id: number, adminId: number) {
    const existing = await cmsService.getPage(id);
    if (existing.slug === HOME_PAGE_SLUG) {
      throw new ValidationException([{ field: 'slug', code: 'RESERVED', message: 'The home page record holds SEO settings and cannot be deleted.' }]);
    }
    await cmsRepository.removePage(id);
    await adminActivityService.log(adminId, 'delete', 'page', id, `Deleted page "${existing.title}"`);
  },

  // ===========================================================================
  // Admin: collections
  // ===========================================================================
  listCollections: () => cmsRepository.listCollections(false),

  async getCollection(id: number) {
    const collection = await cmsRepository.findCollectionById(id);
    if (!collection) throw new ResourceNotFoundException('Collection', id);
    return { ...collection, productIds: await cmsRepository.listCollectionProductIds(id) };
  },

  async createCollection(body: CollectionBody, adminId: number) {
    const id = await withTransaction(async (tx) => {
      const slug = await resolveSlug('cms_collections', { provided: body.slug, title: body.title, resource: 'collection' }, tx);
      const collectionId = await cmsRepository.insertCollection(body, slug, tx);
      await cmsRepository.replaceCollectionProducts(collectionId, body.productIds, tx);
      return collectionId;
    });
    await adminActivityService.log(adminId, 'create', 'collection', id, `Created collection "${body.title}"`);
    return cmsService.getCollection(id);
  },

  async updateCollection(id: number, body: CollectionBody, adminId: number) {
    const existing = await cmsService.getCollection(id);
    await withTransaction(async (tx) => {
      const slug = await resolveSlug('cms_collections', { provided: body.slug ?? existing.slug, title: body.title, excludeId: id, resource: 'collection' }, tx);
      await cmsRepository.updateCollection(id, body, slug, tx);
      await cmsRepository.replaceCollectionProducts(id, body.productIds, tx);
    });
    await adminActivityService.log(adminId, 'update', 'collection', id, `Updated collection "${body.title}"`);
    return cmsService.getCollection(id);
  },

  async removeCollection(id: number, adminId: number) {
    const existing = await cmsService.getCollection(id);
    await cmsRepository.removeCollection(id);
    await adminActivityService.log(adminId, 'delete', 'collection', id, `Deleted collection "${existing.title}"`);
  },

  // ===========================================================================
  // Admin: menus and settings
  // ===========================================================================
  listMenuItems: () => cmsRepository.listMenuItems(false),

  async createMenuItem(body: MenuItemBody, adminId: number) {
    const id = await cmsRepository.insertMenuItem(body);
    await adminActivityService.log(adminId, 'create', 'menu', id, `Added ${body.location} menu item "${body.label}"`);
    return (await cmsRepository.findMenuItem(id))!;
  },

  async updateMenuItem(id: number, body: MenuItemBody, adminId: number) {
    if (!(await cmsRepository.findMenuItem(id))) throw new ResourceNotFoundException('Menu item', id);
    await cmsRepository.updateMenuItem(id, body);
    await adminActivityService.log(adminId, 'update', 'menu', id, `Updated menu item "${body.label}"`);
    return (await cmsRepository.findMenuItem(id))!;
  },

  async removeMenuItem(id: number, adminId: number) {
    const item = await cmsRepository.findMenuItem(id);
    if (!item) throw new ResourceNotFoundException('Menu item', id);
    await cmsRepository.removeMenuItem(id);
    await adminActivityService.log(adminId, 'delete', 'menu', id, `Removed menu item "${item.label}"`);
  },

  async saveSettings(body: SettingsBody, adminId: number) {
    await cmsRepository.saveSettings(body);
    siteSettings.invalidate();
    await adminActivityService.log(adminId, 'update', 'settings', null, 'Updated site settings');
    return cmsService.getSettings();
  },
};
