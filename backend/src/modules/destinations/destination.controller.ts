import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../core/responses/api-response';
import { destinationService } from './destination.service';
import { DestinationBody } from './destination.validator';

export const destinationController = {
  async listPublic(req: Request, res: Response) {
    sendSuccess(res, await destinationService.listPublic(req.query as any), 'Destinations retrieved successfully.');
  },
  async countries(_req: Request, res: Response) {
    sendSuccess(res, await destinationService.listCountries(), 'Countries retrieved successfully.');
  },
  async index(_req: Request, res: Response) {
    sendSuccess(res, await destinationService.index(), 'Destinations retrieved successfully.');
  },
  async getPublic(req: Request, res: Response) {
    sendSuccess(res, await destinationService.getPublic(String(req.params['slug'])), 'Destination retrieved successfully.');
  },
  async adminList(req: Request, res: Response) {
    sendSuccess(res, await destinationService.adminList(req.query as any), 'Destinations retrieved successfully.');
  },
  async adminOptions(_req: Request, res: Response) {
    sendSuccess(res, await destinationService.adminOptions(), 'Destination options retrieved successfully.');
  },
  async adminGet(req: Request, res: Response) {
    sendSuccess(res, await destinationService.adminGet(Number(req.params['id'])), 'Destination retrieved successfully.');
  },
  async create(req: Request, res: Response) {
    sendCreated(res, await destinationService.create(req.body as DestinationBody, req.user!.id), 'Destination created successfully.');
  },
  async update(req: Request, res: Response) {
    sendSuccess(res, await destinationService.update(Number(req.params['id']), req.body as DestinationBody, req.user!.id), 'Destination updated successfully.');
  },
  async remove(req: Request, res: Response) {
    await destinationService.remove(Number(req.params['id']), req.user!.id);
    sendSuccess(res, null, 'Destination deleted successfully.');
  },
};
