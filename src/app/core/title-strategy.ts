import { inject, Service } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

const APP_NAME = 'Monster Arrivals';

/** Sets the browser tab title to "<screen title> | Monster Arrivals". */
@Service({ autoProvided: false })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const screenTitle = this.buildTitle(snapshot);
    this.title.setTitle(screenTitle ? `${screenTitle} | ${APP_NAME}` : APP_NAME);
  }
}
