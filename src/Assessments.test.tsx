import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AssessmentHub, AssessmentRunner } from './Assessments';

const mounted: Array<{ root: Root; container: HTMLDivElement }> = [];

function renderAssessment(path: string, Component: typeof AssessmentHub | typeof AssessmentRunner) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        Component === AssessmentRunner
          ? createElement(
              Routes,
              null,
              createElement(Route, {
                path: '/intelligence/:assessmentId',
                element: createElement(AssessmentRunner),
              }),
            )
          : createElement(Component),
      ),
    );
  });
  mounted.push({ root, container });
  return container;
}

function click(element: HTMLElement) {
  act(() => element.click());
}

afterEach(() => {
  for (const item of mounted.splice(0)) {
    act(() => item.root.unmount());
    item.container.remove();
  }
});

describe('Opendora assessment screens', () => {
  it('renders the four assessment entry points', () => {
    const container = renderAssessment('/intelligence', AssessmentHub);
    const links = container.querySelectorAll('a[href^="/intelligence/"]');
    expect(links).toHaveLength(5);
    expect(container.textContent).toContain('Eligibility check');
    expect(container.textContent).toContain('Skills readiness');
    expect(container.textContent).toContain('Application readiness');
    expect(container.textContent).toContain('Payment readiness');
    expect(container.textContent).toContain('Tell us what work fits your world.');
  });

  it('requires an answer before enabling the next question', () => {
    const container = renderAssessment('/intelligence/eligibility', AssessmentRunner);
    const next = Array.from(container.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Next question'),
    );
    expect(next).toBeTruthy();
    expect((next as HTMLButtonElement).disabled).toBe(true);

    const firstAnswer = container.querySelector('input[type="radio"]') as HTMLInputElement;
    click(firstAnswer);
    expect((next as HTMLButtonElement).disabled).toBe(false);

    click(next as HTMLButtonElement);
    expect(container.textContent).toContain('Have you checked that the provider is currently onboarding people from that country?');
  });

  it('shows verification guidance when a hard country blocker is selected', () => {
    const container = renderAssessment('/intelligence/eligibility', AssessmentRunner);

    const radios = () => Array.from(container.querySelectorAll('input[type="radio"]')) as HTMLInputElement[];
    const choose = (index: number) => click(radios()[index]);
    const next = () => {
      const button = Array.from(container.querySelectorAll('button')).find((item) =>
        item.textContent?.includes('Next question'),
      );
      expect(button).toBeTruthy();
      click(button as HTMLButtonElement);
    };

    choose(2);
    next();
    choose(0);
    next();
    choose(0);
    next();
    choose(0);

    const finish = Array.from(container.querySelectorAll('button')).find((item) =>
      item.textContent?.includes('See my guidance'),
    );
    expect(finish).toBeTruthy();
    click(finish as HTMLButtonElement);

    expect(container.textContent).toContain('Pause and verify the basics.');
    expect(container.textContent).toContain('Treat an explicit country exclusion as a stop condition.');
    expect(container.textContent).toContain('not a qualification');
  });
});
