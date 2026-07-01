import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoRateAmendmentApprovalPendingComponent } from './po-rate-amendment';

describe('PoRateAmendment', () => {
  let component: PoRateAmendmentApprovalPendingComponent;
  let fixture: ComponentFixture<PoRateAmendmentApprovalPendingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoRateAmendmentApprovalPendingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoRateAmendmentApprovalPendingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
