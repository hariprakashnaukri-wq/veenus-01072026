import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnRequestVerificationComponent } from './mrn-request-verification.component';

describe('MrnRequestVerificationComponent', () => {
  let component: MrnRequestVerificationComponent;
  let fixture: ComponentFixture<MrnRequestVerificationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnRequestVerificationComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MrnRequestVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
