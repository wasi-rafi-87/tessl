import { describe, expect, it } from 'vitest';
import {
  assessmentDefinitions,
  calculateAssessmentScore,
  getAssessmentDefinition,
} from './assessments';

describe('Opendora self-assessments', () => {
  it('provides four focused assessments with four questions each', () => {
    expect(assessmentDefinitions).toHaveLength(4);
    for (const assessment of assessmentDefinitions) {
      expect(assessment.questions).toHaveLength(4);
    }
  });

  it('returns the selected assessment by id and safely handles unknown ids', () => {
    expect(getAssessmentDefinition('eligibility')?.title).toBe('Eligibility check');
    expect(getAssessmentDefinition('unknown')).toBeUndefined();
  });

  it('scores a complete set of strong answers at 100%', () => {
    const assessment = getAssessmentDefinition('skills')!;
    const answers = Object.fromEntries(assessment.questions.map((question) => [question.id, 2]));
    expect(calculateAssessmentScore(assessment.id, answers)).toEqual({
      answered: 4,
      total: 4,
      percent: 100,
      complete: true,
      hasBlocker: false,
      band: 'ready',
    });
  });

  it('does not produce a verdict before every question is answered', () => {
    const assessment = getAssessmentDefinition('payment')!;
    const answers = { unit: 2, approval: 1 };
    const result = calculateAssessmentScore(assessment.id, answers);
    expect(result?.answered).toBe(2);
    expect(result?.complete).toBe(false);
    expect(result?.band).toBeNull();
  });

  it('ignores unknown question ids and out-of-range scores', () => {
    const assessment = getAssessmentDefinition('application')!;
    const result = calculateAssessmentScore(assessment.id, {
      source: 2,
      profile: 8,
      not_a_question: 2,
    });
    expect(result?.answered).toBe(1);
    expect(result?.percent).toBe(25);
    expect(result?.band).toBeNull();
  });


  it('forces a verification stop when a hard eligibility blocker is selected', () => {
    const assessment = getAssessmentDefinition('eligibility')!;
    const answers = Object.fromEntries(assessment.questions.map((question) => [question.id, 2]));
    answers.country = 0;
    const result = calculateAssessmentScore(assessment.id, answers);
    expect(result?.complete).toBe(true);
    expect(result?.hasBlocker).toBe(true);
    expect(result?.band).toBe('verify');
  });

  it('does not label a partially confirmed result as ready', () => {
    const assessment = getAssessmentDefinition('payment')!;
    const answers = Object.fromEntries(assessment.questions.map((question) => [question.id, 2]));
    answers.approval = 1;
    const result = calculateAssessmentScore(assessment.id, answers);
    expect(result?.percent).toBe(88);
    expect(result?.hasBlocker).toBe(false);
    expect(result?.band).toBe('prepare');
  });

  it('returns null for an unknown assessment', () => {
    expect(calculateAssessmentScore('unknown', {})).toBeNull();
  });
});
