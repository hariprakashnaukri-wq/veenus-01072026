import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BillDirectApprovalList } from './bill-direct-approval-list';

describe('BillDirectApprovalList', () => {
  let component: BillDirectApprovalList;
  let fixture: ComponentFixture<BillDirectApprovalList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillDirectApprovalList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BillDirectApprovalList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
