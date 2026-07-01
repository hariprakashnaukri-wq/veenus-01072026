import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoVsBillComponent } from './po-vs-bill.component';

describe('PoVsBillComponent', () => {
  let component: PoVsBillComponent;
  let fixture: ComponentFixture<PoVsBillComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoVsBillComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PoVsBillComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
