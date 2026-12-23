import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-empty-state icon="lock" title="You don’t have access to this area" message="Your role doesn’t include this module. Ask a Super Admin if you need access.">
      <a routerLink="/admin" class="btn-primary">Back to dashboard</a>
    </app-empty-state>
  `,
})
export class ForbiddenComponent {}
