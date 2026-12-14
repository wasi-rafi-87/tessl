import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from './auth/AuthProvider';
import { supabase } from './lib/supabase';
import { trackEvent } from './lib/analytics';

type FitAnswers = {
  country: string;
  ageEligible: string;
  language: string;
  education: string;
  experience: string;
  payout: string;
  profileType: string;
  domain: string;
  workType: string;
  availability: string;
  skillEvidence: string;
};
type Opportunity = {
  id: string; slug: string; title: string; organisation: string; category: string; description?: string;
  work_type: string; arrangement: string; summary: string; eligible_countries: string[];
  skills: string[]; payout_methods?: string[]; currency: string | null; compensation_min: number | null;
  compensation_max: number | null; application_url: string; verification_status: string;
};
const emptyAnswers: FitAnswers = {
  country: 'Bangladesh', ageEligible: '', language: 'Bengali', education: '',
  experience: '', payout: '', profileType: '', domain: '', workType: '', availability: '', skillEvidence: '',
};
const questions: { key: keyof FitAnswers; group: string; title: string; note: string; options: string[] }[] = [
  { key: 'country', group: 'YOUR PROFILE', title: 'Where do you currently live and plan to work from?', note: 'Eligibility is location-specific. We use your current country, not your nationality.', options: ['Bangladesh','India','Pakistan','Nepal','Sri Lanka','United Arab Emirates','United Kingdom','United States','Canada','Other'] },
  { key: 'ageEligible', group: 'YOUR PROFILE', title: 'Do you meet the minimum age requirement for the roles you apply to?', note: 'Most international AI-work platforms require contributors to be at least 18. This is not a request for your date of birth.', options: ['Yes','No','I need to check'] },
  { key: 'language', group: 'YOUR PROFILE', title: 'Which language can you work in most confidently?', note: 'Choose the language in which you can understand instructions and deliver accurate work.', options: ['Bengali','English','Hindi','Urdu','Arabic','Other / multiple languages'] },
  { key: 'education', group: 'YOUR PROFILE', title: 'What best describes your education?', note: 'This helps separate open-entry tasks from roles that require specialist credentials.', options: ['Secondary / school','Diploma or vocational','Undergraduate student','Bachelor’s degree','Master’s degree','Doctorate or professional qualification'] },
  { key: 'experience', group: 'YOUR PROFILE', title: 'How much relevant professional or project experience do you have?', note: 'Include freelance, part-time, research, volunteer and project work where it is genuinely relevant.', options: ['New to paid projects','Under 1 year','1–2 years','3–5 years','6–10 years','10+ years'] },
  { key: 'payout', group: 'YOUR PROFILE', title: 'Which international payout routes can you actually receive?', note: 'Choose the methods you can access and withdraw locally. Never assume a provider supports every country.', options: ['Payoneer to local bank','Direct bank transfer / SWIFT','Wise','Airtm','Mobile money (bKash / Nagad)','More than one of these','Not sure yet'] },
  { key: 'profileType', group: 'YOUR WORK STYLE', title: 'Which professional profile describes you best?', note: 'Think about the kind of judgement you can reliably bring to a project.', options: ['Generalist: adaptable across different tasks','Specialist: deep expertise in one profession or domain','Hybrid: broad capability with one strong specialism','Early-career: building my first professional track'] },
  { key: 'domain', group: 'YOUR WORK STYLE', title: 'Where is your strongest domain knowledge?', note: 'Choose the area where your experience, education or demonstrated ability is strongest.', options: ['Language, writing & localisation','AI evaluation, data annotation & QA','Business, marketing, HR & operations','Finance, accounting & economics','Research, analytics & policy','Design, media & creative work','Engineering, IT & software','Science, healthcare & regulated fields','Law, compliance & governance','Education, training & tutoring','Other / still exploring'] },
  { key: 'workType', group: 'YOUR WORK STYLE', title: 'What kind of work would you most like to do?', note: 'This preference helps prioritise relevant opportunities, not exclude you from everything else.', options: ['AI training, evaluation & human feedback','Data annotation, transcription & language tasks','Research, analysis & fact-checking','Business operations, strategy & coordination','Creative, writing & content work','Specialist expert review','Open to several types'] },
  { key: 'availability', group: 'YOUR WORK STYLE', title: 'How much time can you realistically commit each week?', note: 'A realistic schedule is more useful than an ambitious one. You can update this later.', options: ['Under 5 hours','5–10 hours','10–20 hours','20–30 hours','30+ hours','Flexible / project-based'] },
  { key: 'skillEvidence', group: 'YOUR WORK STYLE', title: 'Which skills or tools can you demonstrate today?', note: 'Short answer. Name up to three practical skills, tools or task types, then add one concise example of work you can do confidently. Avoid passwords, client details or confidential work.', options: [] },
];
const categoryTerms: Record<string, string[]> = {
  'Language, writing & localisation': ['language','localisation','translation','transcription','bengali','writing'],
  'AI evaluation, data annotation & QA': ['ai evaluation','annotation','quality','rlhf','data'],
  'Business, marketing, HR & operations': ['business','marketing','hr','operations','project','strategy'],
  'Finance, accounting & economics': ['finance','accounting','economics','financial'],
  'Research, analytics & policy': ['research','analytics','policy','analyst'],
  'Design, media & creative work': ['design','media','creative','content'],
  'Engineering, IT & software': ['engineering','software','it','developer','technical'],
  'Science, healthcare & regulated fields': ['science','health','medical','regulatory'],
  'Law, compliance & governance': ['law','legal','compliance','governance'],
  'Education, training & tutoring': ['education','training','tutor','teaching'],
};
const storageKey = 'opendora-fit-assessment-v1';

export function FitAssessment() {
  const { user, profile, refreshProfile } = useAuth();
  const [answers, setAnswers] = useState<FitAnswers>(emptyAnswers);
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoSaveAttempted, setAutoSaveAttempted] = useState(false);
  const [message, setMessage] = useState('');
  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);

  useEffect(() => {
    try {
      const savedProfile = profile?.work_preferences?.opportunity_fit as Partial<FitAnswers> | undefined;
      if (savedProfile && savedProfile.country) {
        setAnswers({ ...emptyAnswers, ...savedProfile });
        setComplete(Boolean((savedProfile as Record<string, unknown>).completed_at));
        return;
      }
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as { answers?: Partial<FitAnswers>; complete?: boolean };
        setAnswers({ ...emptyAnswers, ...(parsed.answers || {}) });
        setComplete(Boolean(parsed.complete));
      } else if (profile) {
        setAnswers((current) => ({ ...current, country: profile.country || current.country, language: profile.languages?.[0] || current.language, experience: profile.experience || current.experience }));
      }
    } catch { /* Ignore invalid local draft and start clean. */ }
  }, [profile]);

  useEffect(() => {
    if (!complete || !supabase) return;
    let active = true;
    setJobsLoading(true);
    supabase.from('opportunities').select('id,slug,title,organisation,category,description,work_type,arrangement,summary,eligible_countries,skills,payout_methods,currency,compensation_min,compensation_max,application_url,verification_status').eq('publication_status','published').then(({ data }) => {
      if (active) setJobs((data as Opportunity[]) || []);
      if (active) setJobsLoading(false);
    });
    return () => { active = false; };
  }, [complete]);

  const question = questions[step];
  const answered = questions.filter((item) => Boolean(answers[item.key])).length;
  const progress = Math.round((answered / questions.length) * 100);
  const matches = useMemo(() => {
    const country = answers.country.trim().toLowerCase();
    const terms = categoryTerms[answers.domain] || [];
    return jobs.map((job) => {
      const eligible = answers.ageEligible === 'Yes' && (job.eligible_countries || []).some((name) => name.toLowerCase() === country);
      const category = [job.category, job.title, job.summary, job.description, ...(job.skills || [])].join(' ').toLowerCase();
      const domainMatch = terms.some((term) => category.includes(term));
      const evidenceTerms = answers.skillEvidence.toLowerCase().split(/[,;]+/).map((term) => term.trim()).filter((term) => term.length > 2);
      const skillEvidenceMatch = evidenceTerms.some((term) => category.includes(term));
      const preferenceMatch = answers.workType === 'Open to several types' || answers.workType === 'AI training, evaluation & human feedback'
        ? /ai|evaluation|annotation|data|language|training/i.test(category)
        : answers.workType === 'Data annotation, transcription & language tasks'
          ? /annotation|transcription|language|data/i.test(category)
          : answers.workType === 'Research, analysis & fact-checking'
            ? /research|analysis|analyst|fact/i.test(category)
            : answers.workType === 'Business operations, strategy & coordination'
              ? /business|operation|strategy|project|coordinat/i.test(category)
              : answers.workType === 'Creative, writing & content work'
                ? /creative|writing|content|media/i.test(category)
                : answers.workType === 'Specialist expert review' ? /expert|specialist|subject matter/i.test(category) : true;
      const profileText = [job.title, job.category, job.summary, job.work_type, ...(job.skills || [])].join(' ').toLowerCase();
      const profileMatch = answers.profileType === 'Specialist: deep expertise in one profession or domain'
        ? /specialist|expert|subject matter|domain expert|professional/i.test(profileText)
        : answers.profileType === 'Generalist: adaptable across different tasks'
          ? !/licensed professional|board-certified|specialist-only/i.test(profileText)
          : answers.profileType === 'Early-career: building my first professional track'
            ? /entry|junior|beginner|contributor|annotation|transcription|task/i.test(profileText)
            : true;
      const workDetails = [job.work_type, job.summary, job.description].join(' ').toLowerCase();
      const hoursRequired = workDetails.match(/(?:minimum|at least)?\s*(\d{1,2})\s*(?:hours?|hrs?)\s*(?:per|\/)\s*week/i);
      const capacityHours = answers.availability === 'Under 5 hours' ? 4
        : answers.availability === '5–10 hours' ? 10
          : answers.availability === '10–20 hours' ? 20
            : answers.availability === '20–30 hours' ? 30 : Number.POSITIVE_INFINITY;
      const availabilityMatch = !hoursRequired || Number(hoursRequired[1]) <= capacityHours || answers.availability === 'Flexible / project-based';
      const payoutTerms: Record<string, string[]> = {
        'Payoneer to local bank': ['payoneer'],
        'Direct bank transfer / SWIFT': ['bank transfer', 'swift', 'bank'],
        'Wise': ['wise'],
        'Airtm': ['airtm'],
        'Mobile money (bKash / Nagad)': ['bkash', 'nagad', 'mobile money'],
      };
      const requestedPayouts = payoutTerms[answers.payout] || [];
      const payoutMatch = requestedPayouts.length === 0 || !(job.payout_methods || []).length || (job.payout_methods || []).some((method) =>
        requestedPayouts.some((term) => method.toLowerCase().includes(term)),
      );
      return { job, eligible, domainMatch, skillEvidenceMatch, preferenceMatch, profileMatch, availabilityMatch, payoutMatch, score: Number(eligible) * 4 + Number(domainMatch) * 2 + Number(skillEvidenceMatch) + Number(preferenceMatch) + Number(profileMatch) + Number(availabilityMatch) + Number(payoutMatch) };
    }).filter((entry) => entry.eligible && entry.payoutMatch).sort((a,b) => b.score-a.score);
  }, [jobs, answers]);

  function choose(value: string) {
    setAnswers((current) => ({ ...current, [question.key]: value }));
    setMessage('');
  }
  function next() {
    if (!answers[question.key]) return;
    if (step === questions.length - 1) {
      void trackEvent('assessment_completed','/intelligence/opportunity-profile');
      setComplete(true);
      localStorage.setItem(storageKey, JSON.stringify({ answers: { ...answers, [question.key]: answers[question.key] }, complete: true }));
    } else setStep((current) => current + 1);
  }
  function back() { setStep((current) => Math.max(0, current - 1)); }
  async function saveProfile() {
    if (!user || !supabase) { setMessage('Create a free account or sign in to save this profile and keep your matches across devices.'); return; }
    setSaving(true); setMessage('');
    const existing = (profile?.work_preferences || {}) as Record<string, unknown>;
    const { error } = await supabase.from('profiles').update({
      country: answers.country,
      languages: [answers.language],
      experience: answers.experience,
      work_preferences: { ...existing, opportunity_fit: { ...answers, completed_at: new Date().toISOString(), version: 1 } },
    }).eq('id', user.id);
    setSaving(false);
    if (error) { setMessage('Your answers are complete, but Opendora could not save them yet. Please retry.'); return; }
    await refreshProfile();
    setMessage('Your opportunity profile is saved to your Opendora account.');
  }
  useEffect(() => {
    const savedAssessment = profile?.work_preferences?.opportunity_fit as (Partial<FitAnswers> & { completed_at?: string }) | undefined;
    if (complete && user && profile && !savedAssessment?.completed_at && !autoSaveAttempted) {
      setAutoSaveAttempted(true);
      void saveProfile();
    }
  }, [complete, user, profile, autoSaveAttempted]);

  function editAnswers() {
    setStep(0);
    setComplete(false);
    setMessage('Update your choices, then review the refreshed matches. Save again to keep the changes on your account.');
  }

  function restart() {
    setAnswers(emptyAnswers); setStep(0); setComplete(false); setMessage('');
    setAutoSaveAttempted(false);
    localStorage.removeItem(storageKey);
  }

  return <div className="fit-page">
    <div className="fit-hero">
      <Link to="/" className="fit-back"><ArrowLeft size={15}/> OPENDORA HOME</Link>
      <span className="fit-kicker">OPENDORA / PERSONAL OPPORTUNITY MATCHING</span>
      <h1>Check how<br/><em>fit you are.</em></h1>
      <p>A short guided profile. A clearer picture of the work that fits your location, strengths and schedule.</p>
      <div className="fit-dora" aria-live="polite"><span className="fit-dora-orb"><span>◈</span></span><div><strong>Dora says</strong><p>{complete ? 'Your profile is taking shape. Let’s find opportunities that fit.' : step < 6 ? 'First, a few details so I can avoid showing you work you cannot actually access.' : 'Now let’s find the kind of work where your strengths belong.'}</p></div><Sparkles size={18}/></div>
    </div>

    {!complete ? <section className="fit-card" aria-labelledby="fit-question">
      <div className="fit-progress-head"><span>{question.group} · {String(step + 1).padStart(2,'0')} / {questions.length}</span><span>{progress}%</span></div>
      <div className="fit-progress"><span style={{width: progress + '%'}}/></div>
      <div className="fit-question-body"><span className="fit-question-index">QUESTION {String(step + 1).padStart(2,'0')}</span><h2 id="fit-question">{question.title}</h2><p>{question.note}</p>
        {question.key === 'skillEvidence' ? <textarea className="fit-short-answer" rows={4} value={answers.skillEvidence} onChange={(event) => setAnswers((current) => ({ ...current, skillEvidence: event.target.value }))} placeholder="Example: Bengali-English language review, spreadsheet analysis, structured research, and one example of work you can complete…"/> : <div className="fit-options">{question.options.map((option) => <button type="button" key={option} className={'fit-option ' + (answers[question.key] === option ? 'selected' : '')} onClick={() => choose(option)}><span>{option}</span>{answers[question.key] === option && <CheckCircle2 size={18}/>}</button>)}</div>}
      </div>
      <div className="fit-actions"><button type="button" className="fit-ghost" onClick={back} disabled={step===0}><ArrowLeft size={15}/> Back</button><span>{questions.length-step-1} left</span><button type="button" className="fit-next" onClick={next} disabled={!answers[question.key]}>{step===questions.length-1 ? 'Reveal my matches' : 'Next'} <ArrowRight size={15}/></button></div>
    </section> : <section className="fit-result">
      <div className="fit-complete-mark"><Check size={26}/></div><span className="fit-kicker">PROFILE COMPLETE · 10 / 10</span><h2>Your next move<br/><em>starts here.</em></h2><p className="fit-result-copy">We’ll prioritise opportunities that match your country, professional profile and preferred work. This is a relevance guide, not a hiring prediction.</p>
      <div className="fit-summary">{questions.map((item) => <div key={item.key}><span>{item.title}</span><strong>{answers[item.key]}</strong></div>)}</div>
      <div className="fit-save-row"><Link className="fit-next" to="/jobs?matched=true">Jobs for You <ArrowRight size={15}/></Link>{user ? <button className="fit-next" type="button" onClick={saveProfile} disabled={saving}>{saving ? 'Saving…' : 'Save to my account'} <Check size={16}/></button> : <Link className="fit-next" to="/join">Sign in to save your profile <ArrowRight size={15}/></Link>}<button className="fit-ghost" type="button" onClick={editAnswers}><ArrowLeft size={15}/> Edit answers</button><button className="fit-ghost" type="button" onClick={restart}><RotateCcw size={15}/> Start over</button></div>
      {message && <p className="fit-message" role="status">{message}</p>}
      <div className="fit-matches"><div className="fit-matches-head"><span className="fit-kicker">YOUR MATCHED OPPORTUNITIES</span><Link to="/jobs?matched=true">Jobs for You <ArrowRight size={14}/></Link></div>
        {answers.ageEligible !== 'Yes' ? <p>We have not shown matched listings because the minimum-age requirement is not confirmed. Check each provider’s age rules before applying. You can update this answer by retaking the assessment.</p> : jobsLoading ? <p>Finding opportunities for your profile…</p> : matches.length ? matches.map(({job,domainMatch,skillEvidenceMatch,preferenceMatch,profileMatch,availabilityMatch}) => <article className="fit-match" key={job.id}><div><span>{job.organisation} · {job.category}</span><h3>{job.title}</h3><p>{domainMatch ? 'Relevant to your domain' : 'Country-eligible'}{preferenceMatch ? ' · preferred work type' : ''}{profileMatch ? ' · professional profile fit' : ''}{skillEvidenceMatch ? ' · skills align with your example' : ''}{availabilityMatch ? ' · schedule fits stated availability' : ' · check weekly time commitment'} · {job.payout_methods?.length ? job.payout_methods.join(', ') : 'Payout not confirmed'}</p></div><Link to={'/jobs/' + job.slug} aria-label={'View ' + job.title}><ArrowRight size={17}/></Link></article>) : <p>No published listings currently satisfy your country and confirmed payout preference. Keep your profile saved and check again as the catalogue grows.</p>}
      </div>
    </section>}
  </div>;
}

const currencies = ['USD','BDT','INR','GBP','EUR','AED'];
export function SalaryConverter({ amount, currency }: { amount: number; currency: string }) {
  const [target, setTarget] = useState('BDT');
  const [rates, setRates] = useState<Record<string,number> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    fetch('https://open.er-api.com/v6/latest/USD').then((response) => {
      if (!response.ok) throw new Error('Rate request failed');
      return response.json();
    }).then((data) => {
      if (!active) return;
      if (data.result !== 'success' || !data.rates) throw new Error('Rate data unavailable');
      setRates(data.rates as Record<string,number>);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  const from = currency.toUpperCase();
  const converted = rates && rates[from] && rates[target] ? amount / rates[from] * rates[target] : null;
  return <div className="salary-converter">
    <div><span className="fit-kicker">CURRENCY VIEW</span><strong>See this amount in your currency</strong><small>Indicative live mid-market conversion. Provider payout rates and fees may differ.</small></div>
    <label><span className="sr-only">Convert salary to</span><select value={target} onChange={(event) => setTarget(event.target.value)}>{currencies.map((code) => <option key={code} value={code}>{code}</option>)}</select></label>
    <output>{converted === null ? (error ? 'Rate unavailable' : 'Loading rate…') : new Intl.NumberFormat('en', {style:'currency',currency:target,maximumFractionDigits:2}).format(converted)}</output>
  </div>;
}
