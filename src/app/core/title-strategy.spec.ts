import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppTitleStrategy } from './title-strategy';

@Component({ template: '' })
class BlankScreen {}

describe('AppTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sign-in', title: 'Sign in', component: BlankScreen },
          { path: 'untitled', component: BlankScreen },
        ]),
        { provide: TitleStrategy, useClass: AppTitleStrategy },
      ],
    });
  });

  it('adds the app name after the screen title', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/sign-in');

    expect(TestBed.inject(Title).getTitle()).toBe('Sign in | Monster Arrivals');
  });

  it('uses the app name alone for a screen without a title', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe('Monster Arrivals');
  });
});
