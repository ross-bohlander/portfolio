import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ResolveFn, RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { PROJECTS } from '../data/projects.data';

const SITE_NAME = 'Ross Bohlander';

@Injectable()
export class SiteTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page && page !== SITE_NAME ? `${page} | ${SITE_NAME}` : SITE_NAME);
  }
}

export const projectTitle: ResolveFn<string> = (route) =>
  PROJECTS.find((project) => project.slug === route.paramMap.get('slug'))?.name ?? 'Project not found';
