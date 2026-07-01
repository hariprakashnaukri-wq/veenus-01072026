import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoQtyAmendmentApprovalPendingComponent } from './po-qty-amendment';

describe('PoQtyAmendment', () => {
  let component: PoQtyAmendmentApprovalPendingComponent;
  let fixture: ComponentFixture<PoQtyAmendmentApprovalPendingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoQtyAmendmentApprovalPendingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoQtyAmendmentApprovalPendingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
