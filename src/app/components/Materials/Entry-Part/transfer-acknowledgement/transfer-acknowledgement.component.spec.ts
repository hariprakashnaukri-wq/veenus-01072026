import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferAcknowledgementComponent } from './transfer-acknowledgement.component';

describe('TransferAcknowledgementComponent', () => {
  let component: TransferAcknowledgementComponent;
  let fixture: ComponentFixture<TransferAcknowledgementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferAcknowledgementComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferAcknowledgementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
