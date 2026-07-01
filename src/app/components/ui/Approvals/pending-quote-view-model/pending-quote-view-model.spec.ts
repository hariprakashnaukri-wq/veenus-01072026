import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingQuoteViewModel } from './pending-quote-view-model';

describe('PendingQuoteViewModel', () => {
  let component: PendingQuoteViewModel;
  let fixture: ComponentFixture<PendingQuoteViewModel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingQuoteViewModel]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingQuoteViewModel);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
