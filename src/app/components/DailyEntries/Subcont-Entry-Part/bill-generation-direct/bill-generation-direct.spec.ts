import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BillGenerationDirect } from './bill-generation-direct';

describe('BillGenerationDirect', () => {
  let component: BillGenerationDirect;
  let fixture: ComponentFixture<BillGenerationDirect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillGenerationDirect]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BillGenerationDirect);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
