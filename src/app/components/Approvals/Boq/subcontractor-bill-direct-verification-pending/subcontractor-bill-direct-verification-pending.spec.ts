import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorBillDirectVerificationPending } from './subcontractor-bill-direct-verification-pending';

describe('SubcontractorBillDirectVerificationPending', () => {
  let component: SubcontractorBillDirectVerificationPending;
  let fixture: ComponentFixture<SubcontractorBillDirectVerificationPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorBillDirectVerificationPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorBillDirectVerificationPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
