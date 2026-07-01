import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubcontractorNmrBillVerificationList } from './subcontractor-nmr-bill-verification-list';

describe('SubcontractorNmrBillVerificationList', () => {
  let component: SubcontractorNmrBillVerificationList;
  let fixture: ComponentFixture<SubcontractorNmrBillVerificationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubcontractorNmrBillVerificationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubcontractorNmrBillVerificationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
