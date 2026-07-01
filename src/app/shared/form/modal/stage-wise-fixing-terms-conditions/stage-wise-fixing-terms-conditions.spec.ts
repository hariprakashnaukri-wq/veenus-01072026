import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StageWiseFixingTermsConditions } from './stage-wise-fixing-terms-conditions';

describe('StageWiseFixingTermsConditions', () => {
  let component: StageWiseFixingTermsConditions;
  let fixture: ComponentFixture<StageWiseFixingTermsConditions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StageWiseFixingTermsConditions]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StageWiseFixingTermsConditions);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
