import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoWoApprovalPending } from './po-wo-approval-pending';

describe('PoWoApprovalPending', () => {
  let component: PoWoApprovalPending;
  let fixture: ComponentFixture<PoWoApprovalPending>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoWoApprovalPending]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PoWoApprovalPending);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
