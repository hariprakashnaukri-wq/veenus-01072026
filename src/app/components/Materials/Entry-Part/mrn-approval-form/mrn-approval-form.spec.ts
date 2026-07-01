import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnFinalApprovalRequestComponent } from './mrn-approval-form';

describe('MrnFinalApprovalRequestComponent', () => {
  let component: MrnFinalApprovalRequestComponent;
  let fixture: ComponentFixture<MrnFinalApprovalRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnFinalApprovalRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MrnFinalApprovalRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
