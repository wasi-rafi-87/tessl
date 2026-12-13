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

  it('returns null for an unknown assessment', () => {
    expect(calculateAssessmentScore('unknown', {})).toBeNull();
  });
});
