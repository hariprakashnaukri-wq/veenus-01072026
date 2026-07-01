import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailSetupComponent } from './mail-setup.component';

describe('MailSetupComponent', () => {
  let component: MailSetupComponent;
  let fixture: ComponentFixture<MailSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailSetupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MailSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
