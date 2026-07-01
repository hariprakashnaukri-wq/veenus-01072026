import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorStageWiseVerificationPending } from './subcontractor-stage-wise-verification-pending';

describe('SubcontractorStageWiseVerificationPending', () => {
  let component: SubcontractorStageWiseVerificationPending;
  let fixture: ComponentFixture<SubcontractorStageWiseVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorStageWiseVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorStageWiseVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
