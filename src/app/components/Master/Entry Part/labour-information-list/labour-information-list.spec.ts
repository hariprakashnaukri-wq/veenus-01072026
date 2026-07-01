import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LabourInformationList } from './labour-information-list';

describe('LabourInformationList', () => {
  let component: LabourInformationList;
  let fixture: ComponentFixture<LabourInformationList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabourInformationList],
    }).compileComponents();

    fixture = TestBed.createComponent(LabourInformationList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
