import { TestBed } from '@angular/core/testing';

import { Materialheadinfoservice } from './materialheadinfoservice';

describe('Materialheadinfoservice', () => {
  let service: Materialheadinfoservice;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Materialheadinfoservice);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
