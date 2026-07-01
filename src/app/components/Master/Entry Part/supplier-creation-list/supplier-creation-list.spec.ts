import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierCreationList } from './supplier-creation-list';

describe('SupplierCreationList', () => {
  let component: SupplierCreationList;
  let fixture: ComponentFixture<SupplierCreationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierCreationList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierCreationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
