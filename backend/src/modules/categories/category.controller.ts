import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { categoryService } from './category.service';
import { CategoryBody } from './category.validator';

export const categoryController = {
  async listPublic(req: Request, res: Response) {
    sendSuccess(res, await categoryService.listPublic(req.query['type'] as 'category' | 'theme' | 'style' | undefined), 'Categories retrieved successfully.');
  },
  async getPublic(req: Request, res: Response) {
    sendSuccess(res, await categoryService.getPublic(String(req.params['slug'])), 'Category retrieved successfully.');
  },
  async adminList(req: Request, res: Response) {
    sendSuccess(res, await categoryService.adminList(req.query as any), 'Categories retrieved successfully.');
  },
  async adminGet(req: Request, res: Response) {
    sendSuccess(res, await categoryService.adminGet(Number(req.params['id'])), 'Category retrieved successfully.');
  },
  async create(req: Request, res: Response) {
    sendCreated(res, await categoryService.create(req.body as CategoryBody, req.user!.id), 'Category created successfully.');
  },
  async update(req: Request, res: Response) {
    sendSuccess(res, await categoryService.update(Number(req.params['id']), req.body as CategoryBody, req.user!.id), 'Category updated successfully.');
  },
  async remove(req: Request, res: Response) {
    await categoryService.remove(Number(req.params['id']), req.user!.id);
    sendSuccess(res, null, 'Category deleted successfully.');
  },
};
