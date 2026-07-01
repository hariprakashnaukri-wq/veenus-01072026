import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnApprovalComponent } from './mrn-approval.component';

describe('MrnApprovalComponent', () => {
  let component: MrnApprovalComponent;
  let fixture: ComponentFixture<MrnApprovalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnApprovalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MrnApprovalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
