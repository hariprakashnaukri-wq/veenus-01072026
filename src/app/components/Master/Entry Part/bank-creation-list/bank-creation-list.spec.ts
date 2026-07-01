import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankCreationList } from './bank-creation-list';

describe('BankCreationList', () => {
  let component: BankCreationList;
  let fixture: ComponentFixture<BankCreationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BankCreationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BankCreationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
