import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  assessmentDefinitions,
  calculateAssessmentScore,
  getAssessmentDefinition,
  type AssessmentAnswers,
} from './assessments';

export function AssessmentHub() {
  return (
    <div className="assessments-page">
      <div className="assessment-intro">
        <Link className="assessment-back" to="/"><ArrowLeft size={15} /> OPENDORA HOME</Link>
        <span className="assessment-kicker">OPENDORA / SELF-ASSESSMENT STUDIO</span>
        <h1>Know your position.<br /><em>Choose your next move.</em></h1>
        <p>Build your opportunity profile first, then use focused checks for eligibility, skills readiness, application preparation and payment terms.</p>
        <div className="assessment-note"><span>PRIVATE BY DESIGN</span><p>Focused self-check answers stay in this browser session. Your opportunity profile can be saved to your Opendora account when you choose to sign in. These are guidance tools, not employer assessments or hiring guarantees.</p></div>
      </div>

      <Link className="assessment-profile-card" to="/intelligence/opportunity-profile"><div><span>PERSONALISED OPPORTUNITY PROFILE</span><h2>Tell us what work fits your world.</h2><p>Country eligibility, language, education, experience, payout access, work preferences and a short skills example combine into your profile.</p></div><strong>Build my profile <ArrowUpRight size={16}/></strong></Link>
      <div className="assessment-grid">
        {assessmentDefinitions.map((assessment, index) => (
          <Link
            className={`assessment-card assessment-card-${assessment.accent}`}
            key={assessment.id}
            to={`/intelligence/${assessment.id}`}
          >
            <div className="assessment-card-top">
              <span>{assessment.eyebrow}</span>
              <span>{assessment.time}</span>
            </div>
            <div className="assessment-card-main">
              <span className="assessment-number">0{index + 1}</span>
              <h2>{assessment.title}</h2>
              <p>{assessment.description}</p>
            </div>
            <span className="assessment-card-link">START SELF-CHECK <ArrowUpRight size={15} /></span>
          </Link>
        ))}
      </div>
      <div className="assessment-footnote">
        <strong>A useful check, not a verdict.</strong>
        <p>Only the original employer or platform can confirm its eligibility rules, screening outcome, work availability and payment conditions.</p>
        <Link to="/jobs">Browse source-linked opportunities <ArrowUpRight size={15} /></Link>
      </div>
    </div>
  );
}

export function AssessmentRunner() {
  const { assessmentId } = useParams();
  const assessment = getAssessmentDefinition(assessmentId);
  const [answers, setAnswers] = useState<AssessmentAnswers>({});
  const [step, setStep] = useState(0);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    setAnswers({});
    setStep(0);
    setShowResult(false);
  }, [assessmentId]);

  const score = useMemo(
    () => assessment ? calculateAssessmentScore(assessment.id, answers) : null,
    [assessment, answers],
  );

  if (!assessment || !score) {
    return (
      <div className="assessments-page">
        <div className="assessment-empty">
          <span className="assessment-kicker">ASSESSMENT / NOT FOUND</span>
          <h1>This check<br /><em>is not available.</em></h1>
          <Link className="assessment-main-link" to="/intelligence">Return to assessments <ArrowRight size={15} /></Link>
        </div>
      </div>
    );
  }

  const question = assessment.questions[step];
  const selected = answers[question.id];
  const progress = Math.round((score.answered / score.total) * 100);
  const resultCopy = {
    ready: {
      title: 'A strong starting position.',
      copy: 'Your answers suggest the main checks are in place. Confirm every important detail with the original provider before acting.',
      recommendations: assessment.recommendations.ready,
    },
    prepare: {
      title: 'A few useful checks remain.',
      copy: 'You have a foundation, but some details deserve attention before you commit time or submit an application.',
      recommendations: assessment.recommendations.prepare,
    },
    verify: {
      title: 'Pause and verify the basics.',
      copy: 'Several important details are not yet confirmed. Resolve those first rather than treating an uncertain opportunity as ready.',
      recommendations: assessment.recommendations.verify,
    },
  } as const;

  function selectAnswer(value: number) {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  function resetAssessment() {
    setAnswers({});
    setStep(0);
    setShowResult(false);
  }

  return (
    <div className="assessments-page">
      <div className="assessment-runner-head">
        <Link className="assessment-back" to="/assessments"><ArrowLeft size={15} /> ALL ASSESSMENTS</Link>
        <span className="assessment-kicker">{assessment.eyebrow}</span>
      </div>

      {!showResult ? (
        <section className="assessment-runner" aria-labelledby="assessment-title">
          <div className="assessment-runner-summary">
            <h1 id="assessment-title">{assessment.title}</h1>
            <p>{assessment.description}</p>
            <div className="assessment-progress-copy">
              <span>QUESTION {step + 1} OF {assessment.questions.length}</span>
              <span>{progress}% COMPLETE</span>
            </div>
            <div className="assessment-progress"><span style={{ width: `${progress}%` }} /></div>
          </div>

          <div className="assessment-question">
            <span className="assessment-kicker">CHECK {String(step + 1).padStart(2, '0')}</span>
            <h2>{question.prompt}</h2>
            <p>{question.context}</p>
            <fieldset className="assessment-options">
              <legend>Choose the statement that best describes your position.</legend>
              {question.options.map((option) => (
                <label className={`assessment-option ${selected === option.score ? 'is-selected' : ''}`} key={option.score}>
                  <input
                    type="radio"
                    name={question.id}
                    value={option.score}
                    checked={selected === option.score}
                    onChange={() => selectAnswer(option.score)}
                  />
                  <span className="assessment-option-copy">
                    <strong>{option.label}</strong>
                    <small>{option.detail}</small>
                  </span>
                  <span className="assessment-option-mark" aria-hidden="true"><CheckCircle2 size={17} /></span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="assessment-runner-actions">
            <button className="assessment-secondary" type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
              <ArrowLeft size={15} /> Back
            </button>
            {step < assessment.questions.length - 1 ? (
              <button className="assessment-primary" type="button" onClick={() => setStep((value) => Math.min(assessment.questions.length - 1, value + 1))} disabled={selected === undefined}>
                Next question <ArrowRight size={15} />
              </button>
            ) : (
              <button className="assessment-primary" type="button" onClick={() => setShowResult(true)} disabled={!score.complete}>
                See my guidance <ArrowRight size={15} />
              </button>
            )}
          </div>
        </section>
      ) : score.band ? (
        <section className="assessment-result" aria-live="polite">
          <span className="assessment-kicker">YOUR SELF-CHECK / COMPLETE</span>
          <div className="assessment-result-score">{score.percent}<small>/100</small></div>
          <h1>{resultCopy[score.band].title}</h1>
          <p>{resultCopy[score.band].copy}</p>
          <div className="assessment-result-list">
            <span>WHAT TO DO NEXT</span>
            {resultCopy[score.band].recommendations.map((item) => <div key={item}><CheckCircle2 size={16} />{item}</div>)}
          </div>
          <div className="assessment-result-caution">
            This score reflects only your answers to this self-check. It is not a qualification, a verified eligibility decision, a hiring prediction or an earnings estimate.
          </div>
          <div className="assessment-runner-actions">
            <button className="assessment-secondary" type="button" onClick={resetAssessment}><RotateCcw size={15} /> Retake</button>
            <Link className="assessment-primary" to="/jobs">Explore opportunities <ArrowUpRight size={15} /></Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
