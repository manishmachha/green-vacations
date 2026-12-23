import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface EmailSwitch {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface EmailGroup {
  id: string;
  title: string;
  description: string;
  items: EmailSwitch[];
}

export interface EmailSettings {
  recipient: string;
  /** False when the server has no mail provider configured, so nothing is sent whatever the switches say. */
  sendingEnabled: boolean;
  groups: EmailGroup[];
}

export interface EmailTestResult {
  sent: boolean;
  error?: string | null;
  reason?: string;
}

/** Admin control over which emails the app sends. */
@Injectable({ providedIn: 'root' })
export class AdminEmailSettingsService {
  private readonly api = inject(ApiService);

  get(): Observable<EmailSettings> {
    return this.api.get('/admin/notifications/preferences');
  }
  save(preferences: Record<string, boolean>): Observable<EmailSettings> {
    return this.api.put('/admin/notifications/preferences', { preferences });
  }
  sendTest(): Observable<EmailTestResult> {
    return this.api.post('/admin/notifications/test', {});
  }
}
