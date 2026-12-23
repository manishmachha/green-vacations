import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Offering, OfferingDetail, OfferingModule, OfferingPayload, ShowcaseItem, ShowcasePayload } from '../models/offerings.models';
import { ApiService } from './api.service';

/** Public Events and MICE content. */
@Injectable({ providedIn: 'root' })
export class OfferingsService {
  private readonly api = inject(ApiService);

  list(module: OfferingModule): Observable<Offering[]> {
    return this.api.get('/offerings', { module });
  }
  detail(slug: string): Observable<OfferingDetail> {
    return this.api.get(`/offerings/${slug}`);
  }
  showcase(module: OfferingModule, limit = 12, offering?: string): Observable<ShowcaseItem[]> {
    return this.api.get('/offerings/showcase', { module, limit, offering });
  }
}

/** Admin side: the same portal manages services and inspiration photos for every module. */
@Injectable({ providedIn: 'root' })
export class AdminOfferingsService {
  private readonly api = inject(ApiService);

  list(module?: OfferingModule): Observable<Offering[]> {
    return this.api.get('/admin/offerings', { module });
  }
  save(payload: OfferingPayload, id?: number): Observable<Offering> {
    return id ? this.api.put(`/admin/offerings/${id}`, payload) : this.api.post('/admin/offerings', payload);
  }
  delete(id: number): Observable<null> {
    return this.api.delete(`/admin/offerings/${id}`);
  }

  showcase(module?: OfferingModule): Observable<ShowcaseItem[]> {
    return this.api.get('/admin/offerings/showcase', { module });
  }
  saveShowcase(payload: ShowcasePayload, id?: number): Observable<ShowcaseItem> {
    return id ? this.api.put(`/admin/offerings/showcase/${id}`, payload) : this.api.post('/admin/offerings/showcase', payload);
  }
  deleteShowcase(id: number): Observable<null> {
    return this.api.delete(`/admin/offerings/showcase/${id}`);
  }
}
