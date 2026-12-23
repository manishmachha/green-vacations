import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { cmsService } from './cms.service';

const id = (req: Request) => Number(req.params['id']);

export const cmsController = {
  // -- Public -------------------------------------------------------------------
  async home(req: Request, res: Response) {
    sendSuccess(res, await cmsService.getHome(req.user?.id), 'Home page retrieved successfully.');
  },
  async menus(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.getMenus(), 'Menus retrieved successfully.');
  },
  async settings(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.getSettings(), 'Settings retrieved successfully.');
  },
  async page(req: Request, res: Response) {
    sendSuccess(res, await cmsService.getPublicPage(String(req.params['slug'])), 'Page retrieved successfully.');
  },
  async collections(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.listPublicCollections(), 'Collections retrieved successfully.');
  },
  async collection(req: Request, res: Response) {
    sendSuccess(res, await cmsService.getPublicCollection(String(req.params['slug'])), 'Collection retrieved successfully.');
  },

  // -- Admin: banners -------------------------------------------------------------
  async listBanners(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.listBanners(), 'Banners retrieved successfully.');
  },
  async createBanner(req: Request, res: Response) {
    sendCreated(res, await cmsService.createBanner(req.body, req.user!.id), 'Banner created successfully.');
  },
  async updateBanner(req: Request, res: Response) {
    sendSuccess(res, await cmsService.updateBanner(id(req), req.body, req.user!.id), 'Banner updated successfully.');
  },
  async removeBanner(req: Request, res: Response) {
    await cmsService.removeBanner(id(req), req.user!.id);
    sendSuccess(res, null, 'Banner deleted successfully.');
  },

  // -- Admin: sections -------------------------------------------------------------
  async listSections(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.listSections(), 'Sections retrieved successfully.');
  },
  async createSection(req: Request, res: Response) {
    sendCreated(res, await cmsService.createSection(req.body, req.user!.id), 'Section created successfully.');
  },
  async updateSection(req: Request, res: Response) {
    sendSuccess(res, await cmsService.updateSection(id(req), req.body, req.user!.id), 'Section updated successfully.');
  },
  async reorderSections(req: Request, res: Response) {
    sendSuccess(res, await cmsService.reorderSections(req.body.ids, req.user!.id), 'Sections reordered successfully.');
  },
  async removeSection(req: Request, res: Response) {
    await cmsService.removeSection(id(req), req.user!.id);
    sendSuccess(res, null, 'Section deleted successfully.');
  },

  // -- Admin: pages ----------------------------------------------------------------
  async listPages(req: Request, res: Response) {
    sendSuccess(res, await cmsService.listPages(req.query as any), 'Pages retrieved successfully.');
  },
  async getPage(req: Request, res: Response) {
    sendSuccess(res, await cmsService.getPage(id(req)), 'Page retrieved successfully.');
  },
  async createPage(req: Request, res: Response) {
    sendCreated(res, await cmsService.createPage(req.body, req.user!.id), 'Page created successfully.');
  },
  async updatePage(req: Request, res: Response) {
    sendSuccess(res, await cmsService.updatePage(id(req), req.body, req.user!.id), 'Page updated successfully.');
  },
  async removePage(req: Request, res: Response) {
    await cmsService.removePage(id(req), req.user!.id);
    sendSuccess(res, null, 'Page deleted successfully.');
  },

  // -- Admin: collections ------------------------------------------------------------
  async listCollections(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.listCollections(), 'Collections retrieved successfully.');
  },
  async getCollection(req: Request, res: Response) {
    sendSuccess(res, await cmsService.getCollection(id(req)), 'Collection retrieved successfully.');
  },
  async createCollection(req: Request, res: Response) {
    sendCreated(res, await cmsService.createCollection(req.body, req.user!.id), 'Collection created successfully.');
  },
  async updateCollection(req: Request, res: Response) {
    sendSuccess(res, await cmsService.updateCollection(id(req), req.body, req.user!.id), 'Collection updated successfully.');
  },
  async removeCollection(req: Request, res: Response) {
    await cmsService.removeCollection(id(req), req.user!.id);
    sendSuccess(res, null, 'Collection deleted successfully.');
  },

  // -- Admin: menus and settings -------------------------------------------------------
  async listMenuItems(_req: Request, res: Response) {
    sendSuccess(res, await cmsService.listMenuItems(), 'Menu items retrieved successfully.');
  },
  async createMenuItem(req: Request, res: Response) {
    sendCreated(res, await cmsService.createMenuItem(req.body, req.user!.id), 'Menu item created successfully.');
  },
  async updateMenuItem(req: Request, res: Response) {
    sendSuccess(res, await cmsService.updateMenuItem(id(req), req.body, req.user!.id), 'Menu item updated successfully.');
  },
  async removeMenuItem(req: Request, res: Response) {
    await cmsService.removeMenuItem(id(req), req.user!.id);
    sendSuccess(res, null, 'Menu item deleted successfully.');
  },
  async saveSettings(req: Request, res: Response) {
    sendSuccess(res, await cmsService.saveSettings(req.body, req.user!.id), 'Settings saved successfully.');
  },
};
