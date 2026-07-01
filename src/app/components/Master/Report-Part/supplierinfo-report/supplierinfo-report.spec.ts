import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierinfoReport } from './supplierinfo-report';

describe('SupplierinfoReport', () => {
  let component: SupplierinfoReport;
  let fixture: ComponentFixture<SupplierinfoReport>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierinfoReport]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierinfoReport);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
