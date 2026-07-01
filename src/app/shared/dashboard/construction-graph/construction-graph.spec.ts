import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConstructionGraph } from './construction-graph';

describe('ConstructionGraph', () => {
  let component: ConstructionGraph;
  let fixture: ComponentFixture<ConstructionGraph>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConstructionGraph]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConstructionGraph);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
