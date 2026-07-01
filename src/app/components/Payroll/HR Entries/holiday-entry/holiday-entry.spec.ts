import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HolidayEntry } from './holiday-entry';

describe('HolidayEntry', () => {
  let component: HolidayEntry;
  let fixture: ComponentFixture<HolidayEntry>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HolidayEntry]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HolidayEntry);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
