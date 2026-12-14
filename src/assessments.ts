export type AssessmentOption = {
  label: string;
  detail: string;
  score: 0 | 1 | 2;
  blocker?: boolean;
};

export type AssessmentQuestion = {
  id: string;
  prompt: string;
  context: string;,
  options: AssessmentOption[];
};

export type AssessmentDefinition = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  time: string;
  accent: 'red' | 'ink' | 'paper' | 'rose';
  questions: AssessmentQuestion[];
  recommendations: {
    ready: string[];
    prepare: string[];
    verify: string[];
  };
};

const options = (
  strong: string,
  partial: string,
  missing: string,
  missingIsBlocker = false,
): AssessmentOption[] => [
  { label: strong, detail: 'I have checked this and can support it.', score: 2 },
  { label: partial, detail: 'I have started, but one or more details need checking.', score: 1 },
  { label: missing, detail: 'I have not confirmed this yet.', score: 0, blocker: missingIsBlocker },
];

export const assessmentDefinitions: AssessmentDefinition[] = [
  {
    id: 'eligibility',
    title: 'Eligibility check',
    eyebrow: '01 / COUNTRY & CONDITIONS',
    description: 'Check whether the opportunity’s location, language and work conditions line up with your situation.',
    time: '2 minutes',
    accent: 'red',
    questions: [
      {
        id: 'country',
        prompt: 'A listing says “remote”, but your country is not named in its eligible-country list. What is your next step?',
        context: 'Remote describes the work arrangement, not global eligibility. Use the provider’s own country terms or official support route to resolve the gap.',
        options: [
          { label: 'Check the provider’s official country policy or obtain confirmation through its support route.', detail: 'The original provider is the authority for eligibility.', score: 2 },
          { label: 'Compare recent contributor reports, then verify with the provider.', detail: 'Community reports can guide your question but are not final confirmation.', score: 1 },
          { label: 'Apply because “remote” should mean worldwide.', detail: 'Remote describes arrangement, not the eligible-country list.', score: 0, blocker: true },
        ],
      },
      {
        id: 'onboarding',
        prompt: 'Have you checked that the provider is currently onboarding people from that country?',
        context: 'A country may be eligible while a particular project or intake is closed.',
        options: options('Yes, current intake is confirmed', 'I found the country rule, not current intake', 'I have not checked'),
      },
      {
        id: 'requirements',
        prompt: 'Do you meet the stated language, age, device and experience requirements?',
        context: 'Separate mandatory conditions from preferences. Do not assume a preferred skill is compulsory.',
        options: options('Yes, I meet the mandatory requirements', 'Some requirements need clarification', 'I do not meet one or more mandatory requirements', true),
      },
      {
        id: 'schedule',
        prompt: 'Can you meet the stated schedule, time-zone and work-arrangement conditions?',
        context: 'Check availability expectations, minimum hours, location restrictions and any on-site requirements.',
        options: options('Yes, the arrangement works for me', 'I need to confirm my availability', 'No, the conditions do not fit', true),
      },
    ],
    recommendations: {
      ready: ['Save the original listing and the date you checked it.', 'Keep a screenshot or note of the provider’s country requirements.', 'Recheck eligibility before submitting an application.'],
      prepare: ['Find the provider’s official country and onboarding rules.', 'Clarify any unclear mandatory requirement before investing time.', 'Check the time-zone and weekly availability expectation.'],
      verify: ['Do not apply on the assumption that remote means worldwide.', 'Compare your country and mandatory requirements with the original source.', 'Treat an explicit country exclusion as a stop condition.'],
    },
  },
  {
    id: 'skills',
    title: 'Skills readiness',
    eyebrow: '02 / CAPABILITY & EVIDENCE',
    description: 'Review your ability to perform the work, follow quality rules and demonstrate relevant skills.',
    time: '3 minutes',
    accent: 'ink',
    questions: [
      {
        id: 'task',
        prompt: 'A task rubric says not to infer a label when a sample is unclear. What is the strongest response?',
        context: 'This checks applied judgement: follow the rubric, preserve uncertainty and avoid inventing information to make an output look complete.',
        options: [
          { label: 'Use the rubric’s unclear/unknown convention and document the ambiguity.', detail: 'Preserves evidence and makes the output auditable.', score: 2 },
          { label: 'Pause the item and ask for clarification before submitting.', detail: 'Safe when the rubric does not explain how to handle ambiguity.', score: 1 },
          { label: 'Guess from context so the task has no blank fields.', detail: 'Completeness is not a reason to fabricate a label.', score: 0 },
        ],
      },
      {
        id: 'guidelines',
        prompt: 'Can you follow detailed instructions and apply a quality rubric consistently?',
        context: 'Many projects reward careful instruction-following more than speed or broad claims about expertise.',
        options: options('Yes, I can apply a rubric reliably', 'I can do it with examples or support', 'I need to learn how the rubric works'),
      },
      {
        id: 'evidence',
        prompt: 'Do you have a relevant example, work sample or experience you can describe honestly?',
        context: 'A small, accurate sample is more useful than an exaggerated skill claim.',
        options: options('Yes, I can show or explain relevant evidence', 'I have experience but no clear example yet', 'I have no relevant evidence yet'),
      },
      {
        id: 'quality',
        prompt: 'Can you check your own work for accuracy before submitting it?',
        context: 'Think about spelling, completeness, factual checks, labels, timestamps and consistency where relevant.',
        options: options('Yes, I have a repeatable review habit', 'I review work, but not systematically', 'I need a quality-check routine'),
      },
    ],
    recommendations: {
      ready: ['Prepare one concise example that demonstrates the relevant skill.', 'Read the project rubric again before any assessment.', 'Keep a quality checklist beside the task.'],
      prepare: ['Practise on a small sample task before applying.', 'Build one example that demonstrates the skill without confidential material.', 'Turn the provider’s rubric into a short self-review checklist.'],
      verify: ['Start with a beginner-friendly practice task.', 'Learn the required output format and quality standard.', 'Avoid claiming experience you cannot demonstrate.'],
    },
  },
  {
    id: 'application',
    title: 'Application readiness',
    eyebrow: '03 / PREPARATION & NEXT STEPS',
    description: 'Check whether your application materials, assessment plan and availability are ready.',
    time: '2 minutes',
    accent: 'paper',
    questions: [
      {
        id: 'source',
        prompt: 'A job board repost is open, but the employer page gives no current intake status. What should happen before you submit?',
        context: 'A repost can lag behind the employer. Confirm the live opening and correct application route at the original source.',
        options: [
          { label: 'Check the original employer page and confirm intake through its official channel.', detail: 'Uses the primary source before sharing personal information.', score: 2 },
          { label: 'Compare the repost date with the employer page and seek clarification.', detail: 'Useful triage, but the opening remains unconfirmed.', score: 1 },
          { label: 'Apply through the repost without checking the employer page.', detail: 'Risks applying to a closed or altered listing.', score: 0 },
        ],
      },
      {
        id: 'profile',
        prompt: 'Does your CV or profile accurately reflect the most relevant experience?',
        context: 'Make the relevant details easy to find. Do not add skills, dates or outcomes you cannot support.',
        options: options('Yes, it is accurate and tailored', 'It is accurate but needs tailoring', 'It is outdated or incomplete'),
      },
      {
        id: 'assessment',
        prompt: 'Do you understand the screening task, rules and tools you are allowed to use?',
        context: 'Check time limits, whether the assessment is paid, permitted assistance and confidentiality rules.',
        options: options('Yes, I have read the assessment instructions', 'I know the general format, but have questions', 'I have not checked the assessment rules'),
      },
      {
        id: 'capacity',
        prompt: 'Can you realistically make time for onboarding and the expected workload?',
        context: 'Account for training, qualification tasks, task availability and unpaid waiting time.',
        options: options('Yes, I have a realistic time plan', 'I need to adjust my schedule', 'I cannot commit to the stated workload', true),
      },
    ],
    recommendations: {
      ready: ['Keep the source link with your application notes.', 'Tailor the opening lines of your CV to the role.', 'Record the assessment date and any follow-up action.'],
      prepare: ['Update your CV and remove unsupported claims.', 'Read assessment instructions before starting a timed task.', 'Set aside a realistic onboarding and work schedule.'],
      verify: ['Confirm the opening is live on the official provider page.', 'Prepare your application materials before beginning a screening task.', 'Do not start an assessment until you understand its rules.'],
    },
  },
  {
    id: 'payment',
    title: 'Payment readiness',
    eyebrow: '04 / RATE & PAYOUT TERMS',
    description: 'Understand what a quoted rate means, how money is paid and what conditions affect the real value.',
    time: '2 minutes',
    accent: 'rose',
    questions: [
      {
        id: 'unit',
        prompt: 'A listing quotes a rate per hour of accepted audio. What must you clarify before estimating your earnings?',
        context: 'A unit of accepted output is not the same as an hour of your elapsed work. Acceptance rules and unpaid rework can change the effective rate.',
        options: [
          { label: 'Confirm whether the amount is per accepted audio hour or time worked, plus review and rejection rules.', detail: 'Clarifies the unit and the conditions that determine payable output.', score: 2 },
          { label: 'Ask how the platform measures accepted output, but leave rework rules open.', detail: 'Clarifies part of the payment basis.', score: 1 },
          { label: 'Treat it as an hourly wage for every hour spent working.', detail: 'Assumes a payment basis the listing does not promise.', score: 0, blocker: true },
        ],
      },
      {
        id: 'approval',
        prompt: 'Have you checked how rejected, corrected or incomplete work is treated?',
        context: 'A headline rate may apply only to accepted work. Confirm review, rework and dispute rules.',
        options: options('Yes, acceptance and rejection rules are clear', 'I found some rules but not all', 'I have not checked'),
      },
      {
        id: 'payout',
        prompt: 'Can you receive payouts through a supported method in your country?',
        context: 'Confirm provider availability, withdrawal thresholds, fees, currency conversion and payout frequency.',
        options: options('Yes, a supported method is confirmed', 'I need to verify fees or availability', 'I do not have a confirmed payout method', true),
      },
      {
        id: 'volume',
        prompt: 'Do you understand whether work volume and earnings are guaranteed?',
        context: 'A contractor or task marketplace may offer variable work, qualification queues or no minimum volume.',
        options: options('Yes, the work-volume conditions are clear', 'I know availability can vary, but not the details', 'I assumed the displayed rate guarantees income', true),
      },
    ],
    recommendations: {
      ready: ['Keep the rate unit and payout schedule beside the source link.', 'Calculate fees and currency conversion before accepting work.', 'Track accepted work and payment dates independently.'],
      prepare: ['Ask whether the amount is per hour worked or per accepted unit.', 'Confirm withdrawal limits, provider fees and supported local payout routes.', 'Check how rejected or corrected work is paid.'],
      verify: ['Do not treat a rate as a guaranteed income.', 'Confirm the payment unit and payout method before investing time.', 'Assume work volume may vary unless a written agreement says otherwise.'],
    },
  },
];

export type AssessmentAnswers = Record<string, number>;

export type AssessmentScore = {
  answered: number;
  total: number;
  percent: number;
  complete: boolean;
  hasBlocker: boolean;
  band: 'ready' | 'prepare' | 'verify' | null;
};

export function getAssessmentDefinition(id: string | undefined): AssessmentDefinition | undefined {
  return assessmentDefinitions.find((assessment) => assessment.id === id);
}

export function calculateAssessmentScore(
  assessmentId: string,
  answers: AssessmentAnswers,
): AssessmentScore | null {
  const assessment = getAssessmentDefinition(assessmentId);
  if (!assessment) return null;

  const validQuestionIds = new Set(assessment.questions.map((question) => question.id));
  const validAnswers = Object.entries(answers).filter(
    ([questionId, score]) =>
      validQuestionIds.has(questionId) &&
      (score === 0 || score === 1 || score === 2),
  );
  const scoreTotal = validAnswers.reduce((sum, [, score]) => sum + score, 0);
  const answered = validAnswers.length;
  const total = assessment.questions.length;
  const complete = answered === total;
  const percent = total === 0 ? 0 : Math.round((scoreTotal / (total * 2)) * 100);
  const hasBlocker = assessment.questions.some((question) =>
    question.options.some((option) => option.score === answers[question.id] && option.blocker),
  );

  return {
    answered,
    total,
    percent,
    complete,
    hasBlocker,
    band: complete ? (hasBlocker || percent < 50 ? 'verify' : percent === 100 ? 'ready' : 'prepare') : null,
  };
}
