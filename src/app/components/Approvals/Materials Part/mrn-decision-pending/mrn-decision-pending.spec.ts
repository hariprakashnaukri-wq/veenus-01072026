import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnDecisionPending } from './mrn-decision-pending';

describe('MrnDecisionPending', () => {
  let component: MrnDecisionPending;
  let fixture: ComponentFixture<MrnDecisionPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnDecisionPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MrnDecisionPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
