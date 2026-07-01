import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HolidayEntryList } from './holiday-entry-list';

describe('HolidayEntryList', () => {
  let component: HolidayEntryList;
  let fixture: ComponentFixture<HolidayEntryList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HolidayEntryList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HolidayEntryList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
