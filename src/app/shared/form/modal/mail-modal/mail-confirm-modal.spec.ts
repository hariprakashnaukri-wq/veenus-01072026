import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MailConfirmModalComponent } from './mail-confirm-modal';

MailConfirmModalComponent

describe('MailModal', () => {
  let component: MailConfirmModalComponent;
  let fixture: ComponentFixture<MailConfirmModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailConfirmModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MailConfirmModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
