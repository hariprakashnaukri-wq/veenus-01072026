import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierWiseFilter } from './supplier-wise-filter';

describe('SupplierWiseFilter', () => {
  let component: SupplierWiseFilter;
  let fixture: ComponentFixture<SupplierWiseFilter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierWiseFilter]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierWiseFilter);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
