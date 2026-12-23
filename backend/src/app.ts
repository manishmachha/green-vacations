import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { Express, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { apiNotFound, errorHandler } from './core/middleware/error-handler';
import { apiRateLimiter } from './core/middleware/rate-limiters';
import { priceVisibility } from './core/middleware/price-visibility';
import { requestLogger } from './core/middleware/request-logger';
import { pingDatabase } from './database/connection';
import { adminRouter } from './modules/admin/admin.routes';
import { authRouter } from './modules/auth/auth.routes';
import { categoryAdminRouter, categoryPublicRouter } from './modules/categories/category.routes';
import { cmsAdminRouter, cmsPublicRouter } from './modules/cms/cms.routes';
import { destinationAdminRouter, destinationPublicRouter } from './modules/destinations/destination.routes';
import { itineraryAdminRouter, itineraryPublicRouter } from './modules/itineraries/itinerary.routes';
import { mediaAdminRouter, mediaPublicRouter } from './modules/media/media.routes';
import { offerAdminRouter, offerPublicRouter } from './modules/offers/offer.routes';
import { productAdminRouter, productPublicRouter } from './modules/products/product.routes';
import { bookingAdminRouter, bookingRouter } from './modules/bookings/booking.routes';
import { enquiryAdminRouter, enquiryPublicRouter } from './modules/enquiries/enquiry.routes';
import { galleryAdminRouter, galleryRouter } from './modules/gallery/gallery.routes';
import { mailAdminRouter } from './modules/mail/mail.routes';
import { robotsHandler, sitemapHandler } from './core/seo/sitemap';
import { renderPage } from './core/seo/page-meta';
import { offeringAdminRouter, offeringPublicRouter } from './modules/offerings/offering.routes';
import { reviewAdminRouter, reviewFeaturedRouter, reviewPublicRouter } from './modules/reviews/review.routes';
import { searchRouter } from './modules/search/search.routes';
import { monitoringAdminRouter } from './modules/monitoring/monitoring.routes';
import { customerAdminRouter, staffAdminRouter, userRouter } from './modules/users/user.routes';

/** Angular application builder output: dist/<project>/browser */
const clientDir = path.resolve(__dirname, '..', '..', 'dist', 'greenvacations', 'browser');

/** Reports database connectivity; 503 when the database cannot be reached. */
async function healthHandler(_req: Request, res: Response): Promise<void> {
  const database = await pingDatabase();
  res.status(database.ok ? 200 : 503).json({ status: database.ok ? 'ok' : 'degraded', database });
}

/** Remembers which mount point handled the request, so monitoring can label it by route pattern. */
function trackMount(req: Request, res: Response, next: NextFunction): void {
  res.locals['mountPath'] = req.baseUrl;
  next();
}

function buildApiRouter() {
  const api = express.Router();
  // The logger runs first so rate-limited (429) requests are counted too.
  api.use(requestLogger, apiRateLimiter, priceVisibility);

  api.get('/health', healthHandler);

  api.use('/auth', trackMount, authRouter);
  api.use('/users/me', trackMount, userRouter);
  api.use('/products', trackMount, productPublicRouter);
  api.use('/products', trackMount, reviewPublicRouter);
  api.use('/reviews', trackMount, reviewFeaturedRouter);
  api.use('/enquiries', trackMount, enquiryPublicRouter);
  api.use('/offerings', trackMount, offeringPublicRouter);
  api.use('/bookings', trackMount, bookingRouter);
  api.use('/gallery', trackMount, galleryRouter);
  api.use('/categories', trackMount, categoryPublicRouter);
  api.use('/destinations', trackMount, destinationPublicRouter);
  api.use('/itineraries', trackMount, itineraryPublicRouter);
  api.use('/offers', trackMount, offerPublicRouter);
  api.use('/cms', trackMount, cmsPublicRouter);
  api.use('/media', trackMount, mediaPublicRouter);
  api.use('/search', trackMount, searchRouter);

  // Administrative APIs. Each router authenticates and checks permissions itself.
  api.use('/admin', trackMount, adminRouter);
  api.use('/admin/products', trackMount, productAdminRouter);
  api.use('/admin/categories', trackMount, categoryAdminRouter);
  api.use('/admin/destinations', trackMount, destinationAdminRouter);
  api.use('/admin/itineraries', trackMount, itineraryAdminRouter);
  api.use('/admin/offers', trackMount, offerAdminRouter);
  api.use('/admin/cms', trackMount, cmsAdminRouter);
  api.use('/admin/media', trackMount, mediaAdminRouter);
  api.use('/admin/bookings', trackMount, bookingAdminRouter);
  api.use('/admin/enquiries', trackMount, enquiryAdminRouter);
  api.use('/admin/offerings', trackMount, offeringAdminRouter);
  api.use('/admin/reviews', trackMount, reviewAdminRouter);
  api.use('/admin/gallery', trackMount, galleryAdminRouter);
  api.use('/admin/mail', trackMount, mailAdminRouter);
  api.use('/admin/customers', trackMount, customerAdminRouter);
  api.use('/admin/staff', trackMount, staffAdminRouter);
  api.use('/admin/monitoring', trackMount, monitoringAdminRouter);

  api.use(apiNotFound);
  return api;
}

function serveClient(app: Express): void {
  if (!fs.existsSync(path.join(clientDir, 'index.html'))) {
    console.warn(`Angular build not found at ${clientDir}; serving the API only.`);
    return;
  }
  // Hashed assets are immutable; index.html must always revalidate.
  app.use(
    express.static(clientDir, {
      index: false,
      setHeaders(res, file) {
        if (/-[0-9A-Z]{8}\.(js|css)$/.test(file)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  // SPA fallback so Angular router deep links work on refresh. Each page is sent with its own
  // title, description, social tags and structured data for search engines and link previews.
  const template = fs.readFileSync(path.join(clientDir, 'index.html'), 'utf8');
  app.use(async (req: Request, res: Response, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    // A missing file must be a 404, not the app shell.
    if (/\.[a-z0-9]{2,5}$/i.test(req.path)) {
      res.status(404).type('text').send('Not found');
      return;
    }
    const page = await renderPage(template, req.path);
    res.setHeader('Cache-Control', 'no-cache');
    res.status(page.status).type('html').send(page.html);
  });
}

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  // The platform terminates TLS in front of the app; trust one proxy hop for client IPs.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          // Catalogue imagery may be hosted on any HTTPS image host.
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
          // Only meaningful behind HTTPS; on http://localhost it would break asset loading.
          upgradeInsecureRequests: env.isProduction ? [] : null,
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  if (env.corsOrigins.length > 0) {
    app.use(cors({ origin: env.corsOrigins, credentials: false }));
  }
  app.use(express.json({ limit: '2mb' }));

  // Liveness only: never touches the database.
  app.get('/healthz', (_req, res) => res.type('text').send('ok'));
  app.get('/api/health', healthHandler);
  app.use('/api/v1', buildApiRouter());
  app.use('/api', apiNotFound);

  app.get('/robots.txt', robotsHandler);
  app.get('/sitemap.xml', sitemapHandler);

  serveClient(app);
  app.use(errorHandler);
  return app;
}

