import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideFocusOnNavigation } from './focus-on-navigation';

@Component({ template: '<main><h1>First screen</h1><button>Continue</button></main>' })
class FirstScreen {}

@Component({ template: '<main><h1>Second screen</h1></main>' })
class SecondScreen {}

describe('provideFocusOnNavigation', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'first', component: FirstScreen },
          { path: 'second', component: SecondScreen },
        ]),
        provideFocusOnNavigation(),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('leaves focus where it is after the first load', async () => {
    await harness.navigateByUrl('/first');
    await harness.fixture.whenStable();

    expect(document.activeElement).toBe(document.body);
  });

  it("moves focus to the new screen's heading after a later navigation", async () => {
    await harness.navigateByUrl('/first');
    document.querySelector<HTMLButtonElement>('button')?.focus();

    await harness.navigateByUrl('/second');
    await harness.fixture.whenStable();

    const heading = document.querySelector('h1');
    expect(heading?.textContent).toBe('Second screen');
    expect(document.activeElement).toBe(heading);
  });
});
