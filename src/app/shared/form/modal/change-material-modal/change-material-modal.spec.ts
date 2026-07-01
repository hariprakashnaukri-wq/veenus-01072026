import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChangeMaterialModal } from './change-material-modal';

describe('ChangeMaterialModal', () => {
  let component: ChangeMaterialModal;
  let fixture: ComponentFixture<ChangeMaterialModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChangeMaterialModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ChangeMaterialModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
