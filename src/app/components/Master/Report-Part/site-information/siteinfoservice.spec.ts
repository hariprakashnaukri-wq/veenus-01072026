import { TestBed } from '@angular/core/testing';

import { Siteinfoservice } from './siteinfoservice';

describe('Siteinfoservice', () => {
  let service: Siteinfoservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Siteinfoservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
