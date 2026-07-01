import { TestBed } from '@angular/core/testing';

import { Subcontractorlistservice } from './subcontractorlistservice';

describe('Subcontractorlistservice', () => {
  let service: Subcontractorlistservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Subcontractorlistservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
