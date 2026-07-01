import { TestBed } from '@angular/core/testing';

import { Projectinfoservice } from './projectinfoservice';

describe('Projectinfoservice', () => {
  let service: Projectinfoservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Projectinfoservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
