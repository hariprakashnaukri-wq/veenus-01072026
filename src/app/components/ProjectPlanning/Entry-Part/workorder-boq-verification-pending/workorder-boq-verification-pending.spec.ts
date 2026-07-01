import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkorderBoqVerificationPending } from './workorder-boq-verification-pending';

describe('WorkorderBoqVerificationPending', () => {
  let component: WorkorderBoqVerificationPending;
  let fixture: ComponentFixture<WorkorderBoqVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkorderBoqVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkorderBoqVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
