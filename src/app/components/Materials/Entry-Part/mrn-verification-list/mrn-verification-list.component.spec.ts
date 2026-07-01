import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnVerificationListComponent } from './mrn-verification-list.component';

describe('MrnVerificationListComponent', () => {
  let component: MrnVerificationListComponent;
  let fixture: ComponentFixture<MrnVerificationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnVerificationListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MrnVerificationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
