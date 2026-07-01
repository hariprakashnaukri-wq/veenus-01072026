import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppTimePicker } from './app-time-picker';

describe('AppTimePicker', () => {
  let component: AppTimePicker;
  let fixture: ComponentFixture<AppTimePicker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppTimePicker]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppTimePicker);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
