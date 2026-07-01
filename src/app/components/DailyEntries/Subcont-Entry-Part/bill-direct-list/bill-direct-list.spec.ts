import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BillDirectList } from './bill-direct-list';

describe('BillDirectList', () => {
  let component: BillDirectList;
  let fixture: ComponentFixture<BillDirectList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillDirectList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BillDirectList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
