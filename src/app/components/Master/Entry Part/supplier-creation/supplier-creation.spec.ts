import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierCreation } from './supplier-creation';

describe('SupplierCreation', () => {
  let component: SupplierCreation;
  let fixture: ComponentFixture<SupplierCreation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierCreation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierCreation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
