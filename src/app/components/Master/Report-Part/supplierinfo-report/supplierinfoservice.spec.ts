import { TestBed } from '@angular/core/testing';

import { Supplierinfoservice } from './supplierinfoservice';

describe('Supplierinfoservice', () => {
  let service: Supplierinfoservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Supplierinfoservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
