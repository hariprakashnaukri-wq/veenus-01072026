import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialQtyFixingComparisonComponent } from './material-qty-fixing-comparison-report';

describe('MaterialQtyFixingComparisonReport', () => {
  let component: MaterialQtyFixingComparisonComponent;
  let fixture: ComponentFixture<MaterialQtyFixingComparisonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialQtyFixingComparisonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MaterialQtyFixingComparisonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
