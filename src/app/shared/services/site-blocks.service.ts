import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { HomeSection, SectionType } from '../../core/models/cms.models';
import { CatalogService } from '../../core/services/catalog.service';

/**
 * Home page blocks that inner pages repeat (the planning steps, the reasons to choose us and the closing
 * invitation), so that an edit in the admin portal shows up everywhere. Read once per visit.
 */
@Injectable({ providedIn: 'root' })
export class SiteBlocksService {
  private readonly sections = toSignal(
    inject(CatalogService).home().pipe(
      map((home) => home.sections),
      catchError(() => of([] as HomeSection[])),
    ),
    { initialValue: [] as HomeSection[] },
  );

  section(type: SectionType): HomeSection | undefined {
    return this.sections().find((section) => section.sectionType === type);
  }
}
