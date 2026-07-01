import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MailSetupList } from './mail-setup-list';

describe('MailSetupList', () => {
  let component: MailSetupList;
  let fixture: ComponentFixture<MailSetupList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MailSetupList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MailSetupList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
