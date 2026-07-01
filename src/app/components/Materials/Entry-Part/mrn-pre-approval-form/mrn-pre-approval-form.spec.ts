import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnPreApprovalRequestComponent } from './mrn-pre-approval-form';

describe('MrnPreApprovalRequestComponent', () => {
  let component: MrnPreApprovalRequestComponent;
  let fixture: ComponentFixture<MrnPreApprovalRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnPreApprovalRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MrnPreApprovalRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
