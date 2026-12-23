import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { itineraryService } from './itinerary.service';
import { ItineraryBody } from './itinerary.validator';

export const itineraryController = {
  async featured(req: Request, res: Response) {
    sendSuccess(res, await itineraryService.featuredPublic(Number(req.query['limit'])), 'Featured itineraries retrieved successfully.');
  },
  async adminList(req: Request, res: Response) {
    sendSuccess(res, await itineraryService.adminList(req.query as any), 'Itineraries retrieved successfully.');
  },
  async productOptions(_req: Request, res: Response) {
    sendSuccess(res, await itineraryService.adminProductOptions(), 'Product options retrieved successfully.');
  },
  async adminGet(req: Request, res: Response) {
    sendSuccess(res, await itineraryService.adminGet(Number(req.params['id'])), 'Itinerary retrieved successfully.');
  },
  async create(req: Request, res: Response) {
    sendCreated(res, await itineraryService.create(req.body as ItineraryBody, req.user!.id), 'Itinerary created successfully.');
  },
  async update(req: Request, res: Response) {
    sendSuccess(res, await itineraryService.update(Number(req.params['id']), req.body as ItineraryBody, req.user!.id), 'Itinerary updated successfully.');
  },
  async remove(req: Request, res: Response) {
    await itineraryService.remove(Number(req.params['id']), req.user!.id);
    sendSuccess(res, null, 'Itinerary deleted successfully.');
  },
};
