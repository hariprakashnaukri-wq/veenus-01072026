import { TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillGenerationListService } from './subcontractor-nmr-bill-generation-list-service';

describe('SubcontractorNmrBillGenerationListService', () => {
  let service: SubcontractorNmrBillGenerationListService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SubcontractorNmrBillGenerationListService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
