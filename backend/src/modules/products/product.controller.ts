import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { productService } from './product.service';
import { AdminProductFilters, ProductListFilters } from './product.types';
import { ProductBody } from './product.validator';

/** HTTP layer for products: reads the request, calls the service, shapes the response. */
export const productController = {
  async list(req: Request, res: Response) {
    const result = await productService.list(req.query as unknown as ProductListFilters, req.user?.id);
    sendSuccess(res, result, 'Products retrieved successfully.');
  },

  async filterOptions(_req: Request, res: Response) {
    sendSuccess(res, await productService.filterOptions(), 'Filter options retrieved successfully.');
  },

  async featured(req: Request, res: Response) {
    sendSuccess(res, await productService.featured(Number(req.query['limit'])), 'Featured products retrieved successfully.');
  },

  async trending(req: Request, res: Response) {
    sendSuccess(res, await productService.trending(Number(req.query['limit'])), 'Trending products retrieved successfully.');
  },

  async popular(req: Request, res: Response) {
    sendSuccess(res, await productService.popular(Number(req.query['limit'])), 'Popular products retrieved successfully.');
  },

  async recommended(req: Request, res: Response) {
    sendSuccess(res, await productService.recommended(Number(req.query['limit']), req.user?.id), 'Recommendations retrieved successfully.');
  },

  async getBySlug(req: Request, res: Response) {
    sendSuccess(res, await productService.getBySlug(String(req.params['slug']), req.user?.id), 'Product retrieved successfully.');
  },

  async related(req: Request, res: Response) {
    sendSuccess(res, await productService.related(String(req.params['slug']), Number(req.query['limit'])), 'Related products retrieved successfully.');
  },

  // -- Admin ----------------------------------------------------------------
  async adminList(req: Request, res: Response) {
    sendSuccess(res, await productService.adminList(req.query as unknown as AdminProductFilters), 'Products retrieved successfully.');
  },

  async adminGet(req: Request, res: Response) {
    sendSuccess(res, await productService.adminGet(Number(req.params['id'])), 'Product retrieved successfully.');
  },

  async create(req: Request, res: Response) {
    sendCreated(res, await productService.create(req.body as ProductBody, req.user!.id), 'Product created successfully.');
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await productService.update(Number(req.params['id']), req.body as ProductBody, req.user!.id), 'Product updated successfully.');
  },

  async changeStatus(req: Request, res: Response) {
    sendSuccess(res, await productService.changeStatus(Number(req.params['id']), req.body.status, req.user!.id), 'Product status updated successfully.');
  },

  async remove(req: Request, res: Response) {
    await productService.remove(Number(req.params['id']), req.user!.id);
    sendSuccess(res, null, 'Product deleted successfully.');
  },
};
