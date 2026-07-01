import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageBillVerificationPending } from './subcontractor-stage-bill-verification-pending';

describe('SubcontractorStageBillVerificationPending', () => {
  let component: SubcontractorStageBillVerificationPending;
  let fixture: ComponentFixture<SubcontractorStageBillVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageBillVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageBillVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
