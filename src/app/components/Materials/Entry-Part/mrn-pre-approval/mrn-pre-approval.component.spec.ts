import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnPreApprovalComponent } from './mrn-pre-approval.component';

describe('MrnPreApprovalComponent', () => {
  let component: MrnPreApprovalComponent;
  let fixture: ComponentFixture<MrnPreApprovalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnPreApprovalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MrnPreApprovalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
