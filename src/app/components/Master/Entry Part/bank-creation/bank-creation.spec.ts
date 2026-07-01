import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankCreation } from './bank-creation';

describe('BankCreation', () => {
  let component: BankCreation;
  let fixture: ComponentFixture<BankCreation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BankCreation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BankCreation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
