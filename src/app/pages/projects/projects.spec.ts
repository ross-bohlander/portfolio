import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PROJECTS } from '../../shared/data/projects.data';
import { Projects } from './projects';

describe('Projects', () => {
  let fixture: ComponentFixture<Projects>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Projects],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
  });

  it('links every project to its detail page', () => {
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('h3 a');
    expect([...links].map((link) => link.getAttribute('href'))).toEqual(
      PROJECTS.map((project) => `/projects/${project.slug}`)
    );
  });
});
