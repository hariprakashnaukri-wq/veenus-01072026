import { TestBed } from '@angular/core/testing';

import { SubcontractorattendanceService } from './subcontractorattendance-service';

describe('SubcontractorattendanceService', () => {
  let service: SubcontractorattendanceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SubcontractorattendanceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
