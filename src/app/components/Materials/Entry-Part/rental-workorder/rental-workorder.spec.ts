import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RentalWorkorder } from './rental-workorder';

describe('RentalWorkorder', () => {
  let component: RentalWorkorder;
  let fixture: ComponentFixture<RentalWorkorder>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RentalWorkorder]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RentalWorkorder);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
