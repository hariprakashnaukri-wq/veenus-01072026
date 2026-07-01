import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StageWiseBillGeneration } from './stage-wise-bill-generation';

describe('StageWiseBillGeneration', () => {
  let component: StageWiseBillGeneration;
  let fixture: ComponentFixture<StageWiseBillGeneration>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StageWiseBillGeneration]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StageWiseBillGeneration);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
