import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { offerService } from './offer.service';
import { OfferBody } from './offer.validator';

export const offerController = {
  async listPublic(req: Request, res: Response) {
    sendSuccess(res, await offerService.listPublicWithProducts(Number(req.query['limit'])), 'Offers retrieved successfully.');
  },
  async getPublic(req: Request, res: Response) {
    sendSuccess(res, await offerService.getPublic(String(req.params['slug'])), 'Offer retrieved successfully.');
  },
  async adminList(req: Request, res: Response) {
    sendSuccess(res, await offerService.adminList(req.query as any), 'Offers retrieved successfully.');
  },
  async adminGet(req: Request, res: Response) {
    sendSuccess(res, await offerService.adminGet(Number(req.params['id'])), 'Offer retrieved successfully.');
  },
  async create(req: Request, res: Response) {
    sendCreated(res, await offerService.create(req.body as OfferBody, req.user!.id), 'Offer created successfully.');
  },
  async update(req: Request, res: Response) {
    sendSuccess(res, await offerService.update(Number(req.params['id']), req.body as OfferBody, req.user!.id), 'Offer updated successfully.');
  },
  async setActive(req: Request, res: Response) {
    sendSuccess(res, await offerService.setActive(Number(req.params['id']), req.body.isActive, req.user!.id), 'Offer status updated successfully.');
  },
  async remove(req: Request, res: Response) {
    await offerService.remove(Number(req.params['id']), req.user!.id);
    sendSuccess(res, null, 'Offer deleted successfully.');
  },
};
