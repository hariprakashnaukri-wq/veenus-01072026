import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RentalWorkorderList } from './rental-workorder-list';

describe('RentalWorkorderList', () => {
  let component: RentalWorkorderList;
  let fixture: ComponentFixture<RentalWorkorderList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RentalWorkorderList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RentalWorkorderList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
