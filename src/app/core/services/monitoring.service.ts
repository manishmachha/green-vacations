import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paged } from '../models/api.models';
import { AggregateRow, BreakdownQuery, HealthHistory, MonitoringFilters, MonitoringOverview, RequestLogEntry, RequestLogQuery } from '../models/monitoring.models';
import { ApiService } from './api.service';

type PageParams = { page: number; pageSize: number };

/** Admin system monitoring: request statistics, request log and health history. */
@Injectable({ providedIn: 'root' })
export class AdminMonitoringService {
  private readonly api = inject(ApiService);

  overview(filters: MonitoringFilters): Observable<MonitoringOverview> {
    return this.api.get('/admin/monitoring/overview', { ...filters });
  }
  breakdown(query: BreakdownQuery & PageParams): Observable<Paged<AggregateRow>> {
    return this.api.get('/admin/monitoring/breakdown', { ...query });
  }
  requests(query: RequestLogQuery & PageParams): Observable<Paged<RequestLogEntry>> {
    return this.api.get('/admin/monitoring/requests', { ...query });
  }
  health(range: MonitoringFilters['range']): Observable<HealthHistory> {
    return this.api.get('/admin/monitoring/health', { range });
  }
}
