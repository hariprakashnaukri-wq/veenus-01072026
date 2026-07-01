import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RentalWorkorderApproval } from './rental-workorder-approval';

describe('RentalWorkorderApproval', () => {
  let component: RentalWorkorderApproval;
  let fixture: ComponentFixture<RentalWorkorderApproval>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RentalWorkorderApproval]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RentalWorkorderApproval);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
