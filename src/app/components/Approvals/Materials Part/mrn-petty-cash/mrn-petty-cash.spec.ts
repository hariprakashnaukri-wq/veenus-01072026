import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnPettyCash } from './mrn-petty-cash';

describe('MrnPettyCash', () => {
  let component: MrnPettyCash;
  let fixture: ComponentFixture<MrnPettyCash>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnPettyCash]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MrnPettyCash);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
