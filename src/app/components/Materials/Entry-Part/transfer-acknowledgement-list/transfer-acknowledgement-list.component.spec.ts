import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TransferAcknowledgementListComponent } from './transfer-acknowledgement-list.component';

describe('TransferAcknowledgementListComponent', () => {
  let component: TransferAcknowledgementListComponent;
  let fixture: ComponentFixture<TransferAcknowledgementListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TransferAcknowledgementListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TransferAcknowledgementListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
