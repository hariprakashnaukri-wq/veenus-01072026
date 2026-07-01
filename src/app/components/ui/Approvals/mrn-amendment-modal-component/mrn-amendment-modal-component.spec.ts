import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MrnAmendmentModalComponent } from './mrn-amendment-modal-component';

describe('MrnAmendmentModalComponent', () => {
  let component: MrnAmendmentModalComponent;
  let fixture: ComponentFixture<MrnAmendmentModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MrnAmendmentModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MrnAmendmentModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
