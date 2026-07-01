import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BoqExcelUpload } from './boq-excel-upload';

describe('BoqExcelUpload', () => {
  let component: BoqExcelUpload;
  let fixture: ComponentFixture<BoqExcelUpload>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BoqExcelUpload]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BoqExcelUpload);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
