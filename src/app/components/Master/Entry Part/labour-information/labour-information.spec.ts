import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LabourInformation } from './labour-information';

describe('LabourInformation', () => {
  let component: LabourInformation;
  let fixture: ComponentFixture<LabourInformation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LabourInformation],
    }).compileComponents();

    fixture = TestBed.createComponent(LabourInformation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
