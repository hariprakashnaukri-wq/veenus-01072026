import { TestBed } from '@angular/core/testing';

import { PoReportService } from './po-report-service';

describe('PoReportService', () => {
  let service: PoReportService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PoReportService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
