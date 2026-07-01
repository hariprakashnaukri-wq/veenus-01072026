import { TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillGenerationService } from './subcontractor-nmr-bill-generation-service';

describe('SubcontractorNmrBillGenerationService', () => {
  let service: SubcontractorNmrBillGenerationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SubcontractorNmrBillGenerationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
