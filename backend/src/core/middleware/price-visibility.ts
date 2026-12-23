import { NextFunction, Request, Response } from 'express';
import { siteSettings } from '../site/site-settings';

/** Every response field that reveals what something costs. */
const PRICE_KEYS = new Set([
  'price', 'discountPrice', 'finalPrice', 'discountPercent', 'discountValue', 'discountType', 'offerTitle',
  'pricePerPerson', 'totalPrice', 'minPrice', 'maxPrice',
]);

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  // Plain objects only: dates, buffers and primitives pass through untouched.
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).filter(([key]) => !PRICE_KEYS.has(key)).map(([key, child]) => [key, strip(child)]),
    );
  }
  return value;
}

/**
 * Enforces the global price switch on the server. When prices are hidden, no public
 * endpoint returns them, so they cannot be read from the network either. Admin
 * endpoints are unaffected.
 */
export async function priceVisibility(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.path.startsWith('/admin') || (await siteSettings.showPrices())) {
    next();
    return;
  }
  res.locals['pricesHidden'] = true;
  const send = res.json.bind(res);
  res.json = (body: unknown) => send(strip(body));
  next();
}
