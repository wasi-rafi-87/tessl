import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, BriefcaseBusiness,
  Check, ChevronDown, Compass, ExternalLink, Filter, Layers3, LockKeyhole, LogOut,
  Search, ShieldCheck,
} from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useAuth } from './auth/AuthProvider';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { trackEvent } from './lib/analytics';
import { getAuthRedirectUrl } from './auth/redirect';
import DoraMascot from './DoraMascot';
import { AssessmentHub, AssessmentRunner } from './Assessments';
import { FitAssessment, SalaryConverter } from './FitAssessment';

gsap.registerPlugin(ScrollTrigger);

type Opportunity = {
  id: string;
  slug: string;
  title: string;
  organisation: string;
  category: string;
  work_type: string;
  arrangement: string;
  summary: string;
  description: string;
  region: string;
  eligible_countries: string[];
  excluded_countries?: string[];
  skills: string[];
  payout_methods?: string[];
  compensation_min: number | null;
  compensation_max: number | null;
  currency: string | null;
  payment_unit: string | null;
  deadline: string | null;
  source_url: string;
  application_url: string;
  verification_status: 'verified' | 'needs_recheck' | 'unconfirmed';
  last_verified_at: string | null;
  is_featured?: boolean;
  show_on_homepage?: boolean;
  display_order?: number;
  publication_status?: 'draft' | 'published' | 'archived';
  published_at?: string | null;
};

const initialOpportunities: Opportunity[] = [
  {
    id: 'seed-crowdgen-poliwag-bn-bd', slug: 'crowdgen-poliwag-bengali-bangladesh',
    title: 'Project Poliwag – Bengali Transcription Specialist', organisation: 'CrowdGen by Appen',
    category: 'Language & localisation', work_type: 'Project-based', arrangement: 'Remote',
    summary: 'Transcribe Bengali-Bangladesh audio with exact wording, timestamps, speaker labels and non-speech markers.',
    description: 'CrowdGen lists this project for contributors currently residing in Bangladesh. The source states USD 24.50 per hour of accepted audio, not per hour of elapsed contributor work. Tasks include verbatim transcription with hesitations, repetitions and incomplete speech, plus timestamps, speaker labels and non-speech markers. The source asks for Bengali fluency and accurate spelling, previous transcription or audio-data experience, English reading comprehension, a PC, laptop or iPad, and reliable internet. Confirm current intake, qualification access, actual task volume and available payout methods in your CrowdGen account before relying on the opportunity.',
    region: 'Bangladesh residents only', eligible_countries: ['Bangladesh'],
    skills: ['Bengali transcription','Accurate Bengali spelling','Audio annotation','Timestamping','Speaker identification','English reading comprehension'],
    compensation_min: 24.50, compensation_max: 24.50, currency: 'USD',
    payment_unit: 'Per hour of accepted audio; not per hour worked', deadline: null,
    source_url: 'https://crowdgen.com/poliwag-bn-bd/', application_url: 'https://crowdgen.com/poliwag-bn-bd/',
    verification_status: 'needs_recheck', last_verified_at: '2026-12-13T00:00:00Z',
  },
  {
    id: 'seed-lilt-ai-training-bengali-bd', slug: 'lilt-ai-training-contributor-bengali-bangladesh',
    title: 'AI Training Contributor – Bengali (Bangladesh)', organisation: 'LILT',
    category: 'AI evaluation & RLHF', work_type: 'Contract', arrangement: 'Remote',
    summary: 'Review and improve AI-generated text and multimedia using native Bengali judgement and strong English.',
    description: 'LILT lists this contract contributor opportunity as Bangladesh remote. Tasks may include evaluating prompts and AI-generated outputs, reviewing and correcting text, assessing multimedia, contributing voice recordings and producing structured annotations. The listing asks for native Bengali fluency, strong English, consistent guideline-following and attention to detail; previous AI review or annotation experience is preferred. Task availability fluctuates. Most assignments require at least 2 hours per day or 10 hours per week. No numeric rate is stated on the source. Confirm current intake, project-specific pay, schedule and contract terms before accepting.',
    region: 'Bangladesh (remote; project availability varies)', eligible_countries: ['Bangladesh'],
    skills: ['Native Bengali','Professional English','AI response evaluation','Text review','Multimedia annotation','Quality assurance'],
    compensation_min: null, compensation_max: null, currency: null,
    payment_unit: 'Rate not stated; request project-specific terms', deadline: null,
    source_url: 'https://jobs.ashbyhq.com/lilt-production/39468a5c-f1c3-4423-8272-de9e9cc1f2ab?departmentId=156e4322-f88d-4973-beb8-a8d6799f0926',
    application_url: 'https://jobs.ashbyhq.com/lilt-production/39468a5c-f1c3-4423-8272-de9e9cc1f2ab?departmentId=156e4322-f88d-4973-beb8-a8d6799f0926',
    verification_status: 'needs_recheck', last_verified_at: '2026-12-13T00:00:00Z',
  },
  {
    id: 'seed-lilt-bengali-sme', slug: 'lilt-bengali-subject-matter-expert-remote',
    title: 'Subject Matter Expert – Quantative, Scientific or Corporate Domains (Bengali)', organisation: 'LILT',
    category: 'Expert projects', work_type: 'Contract', arrangement: 'Remote',
    summary: 'Bengali-language AI benchmarking and response-review work for experienced domain specialists.',
    description: 'LILT lists Bangladesh and India as remote locations. The opportunity seeks native-level Bengali and professional English plus 5+ years of demonstrable experience in a relevant specialist domain. Areas listed include quantitative and technical work (software engineering, mathematics, robotics), scientific and regulatory domains (healthcare, natural sciences, manufacturing), and corporate or creative work (finance, media and office workflows). Assignments may involve scenario design, evaluation-rubric adaptation and factual or operational review of AI and human responses. The source describes a specialised SME profile and sandbox or code-verification capability where relevant. Confirm your exact domain fit, current project availability and rate directly with LILT. No numeric rate is stated.',
    region: 'Bangladesh and India (remote; onboarding is location-specific)', eligible_countries: ['Bangladesh','India'],
    skills: ['Native Bengali','Professional English','5+ years relevant domain experience','AI benchmarking','Rubric design','Subject-matter review','Sandbox or code verification where required'],
    compensation_min: null, compensation_max: null, currency: null,
    payment_unit: 'Rate not stated; confirm before accepting a project', deadline: null,
    source_url: 'https://jobs.ashbyhq.com/lilt-production/07ad59fe-bbdd-451d-8b51-754fb274c036',
    application_url: 'https://jobs.ashbyhq.com/lilt-production/07ad59fe-bbdd-451d-8b51-754fb274c036',
    verification_status: 'needs_recheck', last_verified_at: '2026-12-13T00:00:00Z',
  },
  {
    id: 'seed-welo-bengali-talent-network', slug: 'welo-data-ai-trainers-network-bengali',
    title: 'AI Trainers Network – Bengali (Talent Pool)', organisation: 'Welo Data (Welocalize)',
    category: 'Language & localisation', work_type: 'Freelance talent network (not an active vacancy)', arrangement: 'Remote',
    summary: 'Join Welo Data’s Bengali contributor network for possible future annotation, evaluation and prompt-creation projects.',
    description: 'This is a general contributor-network application, not an active job opening. The source states that applicants may be based in Bangladesh or India and should have native or near-native Bengali and English proficiency. Potential work includes text, image and audio annotation, search or chatbot evaluation, prompt creation and cultural-language review. Project scope, timeline, compensation and availability are provided only if a specific project matches your profile. Registration does not guarantee work.',
    region: 'Bangladesh and India (talent-network registration)', eligible_countries: ['Bangladesh','India'],
    skills: ['Native or near-native Bengali','English proficiency','Text and audio annotation','AI response evaluation','Prompt creation','Cultural localisation'],
    compensation_min: null, compensation_max: null, currency: null,
    payment_unit: 'Not stated; project terms and pay are provided only if matched', deadline: null,
    source_url: 'https://jobs.lever.co/weloglobal/622bd924-7c24-42dc-9f31-8a4c54d84138',
    application_url: 'https://jobs.lever.co/weloglobal/622bd924-7c24-42dc-9f31-8a4c54d84138',
    verification_status: 'needs_recheck', last_verified_at: '2026-12-13T00:00:00Z',
  },
];

const categories = [
  { name: 'AI evaluation & RLHF', number: '01', descriptor: 'Preference ranking, safety review and human feedback', icon: '◌' },
  { name: 'Data annotation', number: '02', descriptor: 'Labelling, classification, transcription and data quality', icon: '▤' },
  { name: 'Language & localisation', number: '03', descriptor: 'Multilingual review, localisation and language quality', icon: '文' },
  { name: 'Expert projects', number: '04', descriptor: 'Professional judgement and specialist domain work', icon: '✳' },
  { name: 'AI research & operations', number: '05', descriptor: 'Research support, workflow quality and operations', icon: '⌘' },
  { name: 'Remote AI work', number: '06', descriptor: 'Remote-first projects with clear country conditions', icon: '↗' },
];

const editorial = [
  { slug: 'understand-ai-work', category: 'START HERE', title: 'AI work is not one kind of job.', excerpt: 'Understand employment, contracting, task marketplaces and project queues before applying.', body: 'AI work spans employment, contracting, project-based work and task marketplaces. Each has different eligibility, screening, payment and availability conditions.\n\nStart with the original source. Identify the organisation, work arrangement, eligible countries, assessment process, compensation unit and payout conditions. Treat missing terms as questions, not assumptions.' },
  { slug: 'read-the-terms', category: 'INCOME & CONDITIONS', title: 'Read the terms behind the rate.', excerpt: 'Currency, payout unit, rejected work and payment thresholds change the real value of an opportunity.', body: 'A headline hourly rate is only one part of compensation. Confirm currency, payment unit, minimum payout, payment schedule, platform fees, taxes and dispute process.\n\nFor project work, establish whether the rate is per hour, task, accepted item or milestone. Ask how rejected work is handled and whether review time is paid.' },
  { slug: 'assessments', category: 'ASSESSMENTS', title: 'A screening task is still work.', excerpt: 'Time limits, rubrics, sample tasks and confidentiality deserve attention before you begin.', body: 'An assessment can test instruction following, language judgement, factual review, reasoning or domain knowledge. Read the rubric carefully and identify the requested output before beginning.\n\nCheck how long the task should take, whether it is paid, what resources are permitted and whether it contains confidential material.' },
  { slug: 'live-vacancy-or-talent-pool', category: 'ELIGIBILITY & TRUST', title: 'A talent pool is not a job offer.', excerpt: 'Learn the difference between an active vacancy, a contributor network and a project that may open later.', body: 'A company may invite people to join a contributor network without offering an active project. Registration can put your profile in a talent database, but it does not guarantee tasks, hours, selection or payment. Opendora labels these opportunities separately so that a talent pool is not mistaken for a live vacancy.\n\nBefore you apply, check the original source for the exact country list, work arrangement, project status and any required screening. If the page says that project details and compensation are shared only after matching, treat the rate and workload as unknown. Do not fill those gaps with estimates.\n\nFor an active vacancy, look for a named role or project, an application route, current eligibility and clear next steps. For a talent network, look for explicit wording that registration is only an expression of interest. Both can be useful, but they are not interchangeable.\n\nNever pay someone to secure an AI-work placement. Keep the employer or platform link, confirm the terms before accepting work, and save a copy of the scope and payment unit. Opendora does not guarantee hiring, task volume or earnings.' },
];

function useReveal(pathname: string) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 38, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
      });
    });
    return () => {
      ctx.revert();
      lenis.destroy();
      gsap.ticker.remove(tick);
    };
  }, [pathname]);
}

function App() {
  const location = useLocation();
  useReveal(location.pathname);
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [assessmentMenuOpen, setAssessmentMenuOpen] = useState(false);
  const assessmentMenuRef = useRef<HTMLDivElement>(null);
  const [clock, setClock] = useState('');
  useEffect(() => {
    window.scrollTo(0, 0);
    void trackEvent('page_view', location.pathname);
    if (location.pathname.startsWith('/jobs/')) void trackEvent('opportunity_view', location.pathname);
    setMenuOpen(false);
    setAssessmentMenuOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const pages: Record<string, { title: string; description: string }> = {
      '/': { title: 'Opendora | AI work, made clearer', description: 'Discover AI-work opportunities with sources, eligibility and working conditions clearly set out.' },
      '/jobs': { title: 'Explore opportunities | Opendora', description: 'Search source-linked opportunities by country, work arrangement, skills, compensation and verification status.' },
      '/fit': { title: 'Check your fit | Opendora', description: 'Complete a 10-question work profile and discover opportunities aligned with your location, skills and preferences.' },
      '/passport': { title: 'Eligibility passport | Opendora', description: 'Manage your private location, language, skills, experience and work preferences.' },
      '/saved': { title: 'Your workspace | Opendora', description: 'Manage saved opportunities, application stages, private notes and follow-up dates.' },
      '/explore': { title: 'Explore work categories | Opendora', description: 'Explore AI work categories, tasks and professional pathways.' },
      '/intelligence': { title: 'Guides and insights | Opendora', description: 'Read practical guides for evaluating AI-work opportunities and preparing applications.' },
      '/trust': { title: 'Trust and verification | Opendora', description: 'Understand Opendora’s source checks, eligibility evidence and opportunity verification process.' },
      '/contact': { title: 'Contact Opendora', description: 'Contact Opendora about support, partnerships and opportunity information.' },
      '/join': { title: 'Sign in or create an account | Opendora', description: 'Create your private Opendora workspace or sign in to manage your opportunities.' },
      '/reset-password': { title: 'Reset your password | Opendora', description: 'Securely update your Opendora account password.' },
      '/admin': { title: 'Opendora operations', description: 'Manage opportunity records, publication, placement and incoming enquiries.' },
      '/privacy': { title: 'Privacy notice | Opendora', description: 'Read how Opendora handles account information and personal data.' },
      '/terms': { title: 'Terms of use | Opendora', description: 'Read the terms that apply when using Opendora.' },
    };
    const meta = pages[location.pathname] || { title: 'Opportunity details | Opendora', description: 'Review opportunity details, eligibility, source information and application conditions.' };
    const canonical = new URL(location.pathname, window.location.origin).toString();
    document.title = meta.title;
    const setMeta = (selector: string, attribute: string, value: string) => {
      const element = document.querySelector(selector);
      if (element) element.setAttribute(attribute, value);
    };
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
    setMeta('meta[property="og:url"]', 'content', canonical);
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.description);
    setMeta('link[rel="canonical"]', 'href', canonical);
  }, [location.pathname]);

  useEffect(() => {
    if (!assessmentMenuOpen) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !assessmentMenuRef.current?.contains(event.target)) {
        setAssessmentMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAssessmentMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [assessmentMenuOpen]);
  useEffect(() => {
    const update = () => setClock(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()) + ' · DHAKA UTC+6');
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="site-shell">
      <header className="topbar">
        <div className="brand-assessment-wrap" ref={assessmentMenuRef}>
          <button
            type="button"
            className="brand brand-assessment-trigger"
            aria-label="Open Opendora assessment options"
            aria-expanded={assessmentMenuOpen}
            aria-controls="opendora-assessment-menu"
            onClick={() => setAssessmentMenuOpen((open) => !open)}
          >
            <span className="brand-mark"><img src="/brand/upscaled_max_4x.png" alt="" /></span>
            <span className="brand-word">OPENDORA</span>
            <span className="brand-divider" />
            <span className="brand-current">AI WORK INTELLIGENCE</span>
            <ChevronDown size={13} className={assessmentMenuOpen ? 'brand-menu-chevron is-open' : 'brand-menu-chevron'} />
          </button>
          {assessmentMenuOpen && (
            <nav className="brand-assessment-menu" id="opendora-assessment-menu" aria-label="Opendora assessment options">
              <span className="brand-assessment-menu-kicker">ASSESSMENT STUDIO / 04 QUICK CHECKS</span>
              <Link to="/assessments" onClick={() => setAssessmentMenuOpen(false)} className="brand-assessment-menu-all">
                View all assessments <ArrowUpRight size={14} />
              </Link>
              <Link to="/assessments/eligibility" onClick={() => setAssessmentMenuOpen(false)}>01 <span>Eligibility check</span><ArrowUpRight size={13} /></Link>
              <Link to="/assessments/skills" onClick={() => setAssessmentMenuOpen(false)}>02 <span>Skills readiness</span><ArrowUpRight size={13} /></Link>
              <Link to="/assessments/application" onClick={() => setAssessmentMenuOpen(false)}>03 <span>Application readiness</span><ArrowUpRight size={13} /></Link>
              <Link to="/assessments/payment" onClick={() => setAssessmentMenuOpen(false)}>04 <span>Payment readiness</span><ArrowUpRight size={13} /></Link>
            </nav>
          )}
        </div>
        <nav className="top-navigation" aria-label="Main navigation">
          {[['Home', '/'], ['Opportunities', '/jobs'], ['Explore', '/explore'], ['Blogs', '/intelligence'], ['Check your fit', '/fit']].map(([label, href]) => <Link key={href} to={href} className={location.pathname === href || (href !== '/' && location.pathname.startsWith(href)) ? 'active' : ''}>{label}</Link>)}
        </nav>
        <div className="topbar-right">
          <span className="online-status" aria-hidden="true"><i /> SOURCE-FIRST INDEX</span>
          <span className="utc-clock">{clock}</span>
          <Link className="topbar-cta" to="/jobs">Explore <ArrowUpRight size={15} /></Link>
          <button className={'menu-trigger ' + (menuOpen ? 'is-open' : '')} onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            <span>{menuOpen ? 'CLOSE' : 'MENU'}</span><i /><i />
          </button>
        </div>
      </header>

      <div className={'menu-layer ' + (menuOpen ? 'menu-layer-open' : '')} aria-hidden={!menuOpen}>
        <div className="menu-layer-bg" />
        <div className="menu-inner">
          <div className="menu-kicker mono">// Navigate Opendora</div>
          <nav className="menu-primary">
            {[
              ['01', 'Home', '/'], ['02', 'Opportunities', '/jobs'], ['03', 'Explore', '/explore'],
              ['04', 'Blogs', '/intelligence'], ['05', 'Check your fit', '/fit'], ['06', 'Your workspace', '/saved'], ['07', 'Eligibility passport', '/passport'],
            ].map(([n, label, href]) => (
              <Link key={href} to={href} onClick={() => setMenuOpen(false)}><span>{n}</span>{label}<ArrowUpRight /></Link>
            ))}
          </nav>
          <div className="menu-bottom">
            <div><span className="mono">YOUR ACCOUNT</span><Link to={user ? '/saved' : '/join'} onClick={() => setMenuOpen(false)}>{user ? 'Open your workspace' : 'Sign in / create an account'}</Link><Link to="/passport" onClick={() => setMenuOpen(false)}>Eligibility passport</Link></div>
            <div><span className="mono">OPENDORA</span><Link to="/trust" onClick={() => setMenuOpen(false)}>Trust & verification</Link><Link to="/contact" onClick={() => setMenuOpen(false)}>Partner enquiries</Link><Link to="/privacy" onClick={() => setMenuOpen(false)}>Privacy</Link><Link to="/terms" onClick={() => setMenuOpen(false)}>Terms</Link></div>
            <div className="menu-note">Find the opportunity.<br />Check the conditions.<br /><em>Choose your next move.</em></div>
          </div>
        </div>
      </div>

      <main className="route-main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:slug" element={<OpportunityDetail />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/intelligence" element={<Intelligence />} />
          <Route path="/intelligence/:slug" element={<ArticleDetail />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/passport" element={<Passport />} />
          <Route path="/fit" element={<FitAssessment />} />
          <Route path="/assessments" element={<AssessmentHub />} />
          <Route path="/assessments/:assessmentId" element={<AssessmentRunner />} />
          <Route path="/trust" element={<Trust />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/join" element={<AuthPage />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <DoraMascot />
      <div className="scroll-indicator" aria-hidden="true"><span /></div>
    </div>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return <div className="kicker mono"><i />{children}</div>;
}

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: ReactNode; copy: string }) {
  return <section className="page-intro"><Kicker>{eyebrow}</Kicker><h1>{title}</h1><p>{copy}</p></section>;
}

function Home() {
  const [heroPanelOpen, setHeroPanelOpen] = useState(false);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!supabase) {
          if (active) setOpportunities(initialOpportunities);
          return;
        }
        const { data, error } = await supabase.from('opportunities').select('*').eq('publication_status', 'published').eq('show_on_homepage', true).order('is_featured', { ascending: false }).order('display_order', { ascending: true }).order('published_at', { ascending: false }).limit(3);
        if (error) throw error;
        if (active) setOpportunities((data as Opportunity[]) || []);
      } catch {
        if (active) setLoadError('The opportunity preview could not be loaded. Please refresh and try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);
  const isLocalCatalogue = !isSupabaseConfigured;
  return (
    <>
      <section className="hero section-pad">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-topline"><Kicker>AI WORK INTELLIGENCE · BANGLADESH FIRST</Kicker><span className="mono hero-index">OP—001 / EST. FOR THE NEXT MOVE</span></div>
        <h1 className="hero-title"><span>AI work,</span><span className="hero-title-offset">made <em>clearer.</em></span></h1>
        <div className="hero-bottom">
          <div className="hero-copy">
            <p>Find AI-work opportunities. Check eligibility, understand the terms and know how payment works before you invest your time.</p>
            <div className="hero-actions"><Link to="/jobs" className="button button-ink">Explore <ArrowUpRight size={17} /></Link><Link to="/intelligence" className="button button-line">Read the intelligence <ArrowRight size={16} /></Link></div>
          </div>
          <div className={'hero-art ' + (heroPanelOpen ? 'hero-art-open' : '')} aria-label="Opendora interactive opportunity compass">
            <div className="hero-art-stage" aria-hidden="true">
              <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-orbit orbit-three" />
              <div className="art-logo-core"><img src="/brand/upscaled_max_4x.png" alt="" /></div>
              <span className="art-cross cross-one">+</span><span className="art-cross cross-two">+</span>
              <span className="art-coordinate mono">23°48' N<br />90°24' E</span>
              <span className="art-caption mono">FIND YOUR SIGNAL</span>
            </div>
            {!heroPanelOpen && <button className="hero-open-trigger" type="button" onClick={() => setHeroPanelOpen(true)} aria-expanded={false} aria-controls="hero-slide-panel"><span className="mono">OPEN THE FIELD GUIDE</span><span className="hero-open-plus">+</span></button>}
            <div id="hero-slide-panel" className={'hero-slide-panel ' + (heroPanelOpen ? 'is-open' : '')} aria-hidden={!heroPanelOpen} inert={!heroPanelOpen}>
              <div className="hero-panel-top"><Kicker>YOUR NEXT MOVE / 01</Kicker><button type="button" className="hero-slide-close" onClick={() => setHeroPanelOpen(false)} aria-label="Close field guide">CLOSE <span>×</span></button></div>
              <h3>Start with what<br /><em>you need next.</em></h3>
              <p>Choose a route. Opendora will keep the source, eligibility and conditions in view.</p>
              <Link to="/jobs" onClick={() => setHeroPanelOpen(false)}>Find opportunities <ArrowUpRight size={17}/></Link>
              <Link to="/explore" onClick={() => setHeroPanelOpen(false)}>Explore types of AI work <ArrowUpRight size={17}/></Link>
              <Link to="/intelligence" onClick={() => setHeroPanelOpen(false)}>Understand the terms <ArrowUpRight size={17}/></Link>
            </div>
          </div>
        </div>
        <div className="hero-bottomline"><span className="mono">01 / DISCOVER</span><span className="mono">SOURCE-FIRST OPPORTUNITY INDEX</span><a href="#how-it-works">SCROLL TO EXPLORE <ArrowDownRight size={15}/></a></div>
      </section>

      <div className="marquee" aria-hidden="true"><div className="marquee-track">{Array.from({ length: 2 }).flatMap((_, i) => ['DISCOVER', 'VERIFY', 'QUALIFY', 'PREPARE', 'TRACK'].map((word, j) => <span key={i + '-' + j}>{word}<i>✳</i></span>))}</div></div>

      <section className="section-pad intro-section" data-reveal>
        <div className="section-label mono">01 — THE IDEA</div>
        <div className="intro-layout"><h2>AI work is growing.<br /><em>Clarity should too.</em></h2><div className="intro-right"><p className="lead">The AI economy is opening new routes to work. Finding credible projects, confirming country eligibility and understanding payment terms should not feel like guesswork.</p><p>Opendora brings discovery, useful intelligence and practical application tools into one considered experience. Every listing should have a source. Every condition should be visible. Unknown information stays unknown.</p><Link to="/trust" className="text-link">How Opendora verifies <ArrowUpRight size={15}/></Link></div></div>
      </section>

      <section className="section-pad service-section" id="how-it-works">
        <div className="section-head" data-reveal><div><Kicker>02 — WHAT OPENDORA DOES</Kicker><h2>One place.<br /><em>Four useful moves.</em></h2></div><p>Move from discovery to due diligence, then apply with a clearer view of the trade-offs.</p></div>
        <div className="service-grid">
          <Link to="/jobs" className="service-card service-card-accent" data-reveal><span className="service-no mono">OP—01</span><div className="service-symbol"><BriefcaseBusiness size={31}/></div><div><h3>Discover<br />the work.</h3><p>Find opportunities by category, work type and country eligibility.</p></div><span className="service-arrow"><ArrowUpRight/></span></Link>
          <Link to="/intelligence" className="service-card service-card-dark" data-reveal><span className="service-no mono">OP—02</span><div className="service-symbol"><Layers3 size={31}/></div><div><h3>Understand<br />the terms.</h3><p>Read practical guides on hiring, assessments, eligibility and payout conditions.</p></div><span className="service-arrow"><ArrowUpRight/></span></Link>
          <Link to="/passport" className="service-card service-card-light" data-reveal><span className="service-no mono">OP—03</span><div className="service-symbol"><Compass size={31}/></div><div><h3>Check your<br />position.</h3><p>Keep your languages, skills and work preferences in one private passport.</p></div><span className="service-arrow"><ArrowUpRight/></span></Link>
          <Link to="/saved" className="service-card service-card-line" data-reveal><span className="service-no mono">OP—04</span><div className="service-symbol"><Bookmark size={31}/></div><div><h3>Move with<br />intention.</h3><p>Save opportunities and track your application journey.</p></div><span className="service-arrow"><ArrowUpRight/></span></Link>
        </div>
      </section>

      <section className="section-pad process-section">
        <div className="section-head" data-reveal><div><Kicker>03 — A BETTER WAY TO BEGIN</Kicker><h2>Before you apply,<br /><em>know what comes next.</em></h2></div><p>Every platform sets its own eligibility, assessment and payment rules. Check those gates before you commit.</p></div>
        <div className="process-list">
          {[
            ['01', 'Discover', 'Find a role or project that fits your direction.'],
            ['02', 'Understand', 'Read the original source and the actual engagement terms.'],
            ['03', 'Check eligibility', 'Confirm country, language, skills and work conditions.'],
            ['04', 'Prepare', 'Understand the assessment before you begin.'],
            ['05', 'Apply', 'Continue through the official employer or platform route.'],
            ['06', 'Track', 'Keep your application history and next actions together.'],
          ].map(([n, title, copy]) => <div className="process-row" key={n} data-reveal><span className="mono">{n}</span><h3>{title}</h3><p>{copy}</p></div>)}
        </div>
      </section>

      <section className="section-pad listings-section" data-reveal>
        <div className="section-head"><div><Kicker>04 — THE OPPORTUNITY INDEX</Kicker><h2>Find work worth<br /><em>a closer look.</em></h2></div><Link to="/jobs" className="text-link">Open the index <ArrowUpRight size={15}/></Link></div>
        {isLocalCatalogue && <div className="preview-banner"><span className="mono">LOCAL PREVIEW CATALOGUE</span><p>Preview records are not connected to a live provider database. Confirm current intake and terms with each original source.</p></div>}
        {loadError && <div className="inline-error" role="alert">{loadError}</div>}
        {loading ? <div className="loading-line">Loading the published catalogue…</div> : loadError ? <div className="empty-state"><h2>The index is temporarily unavailable.</h2><p>Your request was not confirmed. Refresh the page to retry the live catalogue.</p></div> : opportunities.length ? <div className="opportunity-grid">{opportunities.map((item) => <OpportunityCard key={item.id} item={item} />)}</div> : <EmptyState title="The first published opportunities are being prepared." copy="The catalogue will show records only after they are added to the live index and meet the publication checks." action="Explore the work categories" href="/explore" />}
      </section>

      <section className="section-pad trust-band" data-reveal>
        <div className="trust-band-left"><Kicker>05 — TRUST IS A PROCESS</Kicker><h2>Source first.<br /><em>Always.</em></h2></div>
        <div className="trust-band-right"><p>We never invent pay details, infer country eligibility or treat “remote” as “worldwide”. Missing information is clearly identified, not quietly filled with assumptions.</p><Link to="/trust" className="button button-paper">How verification works <ArrowUpRight size={16}/></Link></div>
        <div className="trust-stamp"><ShieldCheck size={43}/><span className="mono">NO GUARANTEES.<br/>NO GUESSWORK.</span></div>
      </section>

      <section className="section-pad editorial-section">
        <div className="section-head" data-reveal><div><Kicker>06 — OPENDORA INTELLIGENCE</Kicker><h2>Understand the<br /><em>fine print.</em></h2></div><Link to="/intelligence" className="text-link">Browse all briefings <ArrowUpRight size={15}/></Link></div>
        <div className="editorial-grid">{editorial.slice(0, 2).map((a, i) => <Link to={'/intelligence/' + a.slug} className={'editorial-card editorial-card-' + i} key={a.slug} data-reveal><span className="mono">{a.category} · 0{i + 1}</span><h3>{a.title}</h3><p>{a.excerpt}</p><b>READ BRIEFING <ArrowUpRight size={15}/></b></Link>)}</div>
      </section>

      <section className="closing-cta section-pad" data-reveal><Kicker>07 — YOUR NEXT MOVE</Kicker><h2>Find the work.<br /><em>Know the terms.</em></h2><div className="closing-bottom"><p>Start with the work. Stay for the clarity.</p><Link to="/jobs" className="button button-ink">Explore Opendora <ArrowUpRight size={16}/></Link></div></section>
    </>
  );
}

function Verification({ status }: { status: Opportunity['verification_status'] }) {
  const label = status === 'verified' ? 'Verified' : status === 'needs_recheck' ? 'Needs rechecking' : 'Unconfirmed';
  return <span className={'verification verification-' + status}><i />{label}</span>;
}

function OpportunityCard({ item }: { item: Opportunity }) {
  const preview = false;
  return <article className="opportunity-card" data-reveal>
    <div className="opportunity-card-top"><span className="mono">{item.category}</span><div className="opportunity-card-badges">{item.is_featured&&<span className="mono opportunity-featured-label">FEATURED</span>}<Verification status={item.verification_status}/></div></div>
    <div className="opportunity-card-main"><span className="mono card-org">{item.organisation}</span><Link to={'/jobs/' + item.slug} className="opportunity-title">{item.title}</Link><p>{item.summary}</p></div>
    <div className="opportunity-card-bottom"><span>{item.work_type}</span><span>{item.arrangement}</span><span>{preview ? 'Example record' : item.region}</span></div>
    <Link className="card-open" to={'/jobs/' + item.slug} aria-label={'Open ' + item.title}><ArrowUpRight size={18}/></Link>
  </article>;
}

function useCatalogue() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!supabase) {
          if (active) setItems(initialOpportunities);
          return;
        }
        const { data, error: queryError } = await supabase.from('opportunities').select('*').eq('publication_status', 'published').order('is_featured', { ascending: false }).order('display_order', { ascending: true }).order('published_at', { ascending: false });
        if (queryError) throw queryError;
        if (active) setItems((data as Opportunity[]) || []);
      } catch {
        if (active) setError('The catalogue could not be loaded. Please refresh and try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);
  return { items, loading, error };
}

function Jobs() {
  const { items, loading, error } = useCatalogue();
  const [query, setQuery] = useState('');
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [country, setCountry] = useState('');
  const [arrangement, setArrangement] = useState('');
  const [experience, setExperience] = useState('');
  const [compensation, setCompensation] = useState('');
  const [verification, setVerification] = useState('');
  const [sort, setSort] = useState('relevance');
  const [showFilters, setShowFilters] = useState(true);
  const availableCategories = useMemo(
    () => Array.from(new Set([...categories.map((item) => item.name), ...items.map((item) => item.category).filter(Boolean)])).sort(),
    [items],
  );
  const results = useMemo(() => {
    const filtered = items.filter((x) => {
      const text = [x.title, x.organisation, x.summary, x.description, x.category, x.work_type, x.arrangement, x.region, ...(x.eligible_countries || []), ...(x.skills || [])].join(' ').toLowerCase();
      const matchesText = !query || text.includes(query.trim().toLowerCase());
      const matchesCategory = !category || x.category === category;
      const matchesCountry = !country || (x.eligible_countries || []).some((name) => name.toLowerCase() === country.toLowerCase());
      const matchesArrangement = !arrangement || String(x.arrangement || '').toLowerCase().includes(arrangement.toLowerCase());
      const details = [x.work_type, x.summary, x.description, ...(x.skills || [])].join(' ').toLowerCase();
      const entryLevel = /entry.level|junior|beginner|no experience|without experience|open to newcomers|new contributor/.test(details);
      const experienced = /[3-9]\+? years|[3-9]–[0-9]+ years|experienced professional|senior|specialist|subject matter expert|domain expert/.test(details);
      const matchesExperience = !experience || (experience === 'entry' ? entryLevel : experience === 'experienced' ? experienced : !entryLevel && !experienced);
      const hasCompensation = x.compensation_min !== null || x.compensation_max !== null;
      const matchesCompensation = !compensation || (compensation === 'stated' ? hasCompensation : !hasCompensation);
      const matchesVerification = !verification || x.verification_status === verification;
      return matchesText && matchesCategory && matchesCountry && matchesArrangement && matchesExperience && matchesCompensation && matchesVerification;
    });
    if (sort === 'newest') filtered.sort((a,b) => new Date(b.published_at || b.last_verified_at || 0).getTime() - new Date(a.published_at || a.last_verified_at || 0).getTime());
    if (sort === 'compensation') filtered.sort((a,b) => (Number(b.compensation_max ?? b.compensation_min ?? -1) - Number(a.compensation_max ?? a.compensation_min ?? -1)));
    if (sort === 'verified') filtered.sort((a,b) => Number(b.verification_status === 'verified') - Number(a.verification_status === 'verified'));
    return filtered;
  }, [items, query, category, country, arrangement, experience, compensation, verification, sort]);
  function clearFilters() {
    setQuery(''); setCategory(''); setCountry(''); setArrangement('');
    setExperience(''); setCompensation(''); setVerification(''); setSort('relevance');
  }
  return <div className="page-wrap">
    <PageIntro eyebrow="THE OPPORTUNITY INDEX / 01" title={<>An open view<br/><em>of AI work.</em></>} copy="Explore with their sources and conditions attached. Country eligibility is shown only when the original terms support it." />
    <div className="catalogue-toolbar"><div className="catalogue-result mono">{loading ? 'CHECKING THE INDEX…' : results.length + ' RECORDS IN THIS VIEW'}</div><button className="filter-toggle" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}><Filter size={16}/> {showFilters ? 'Hide filters' : 'Show filters'}</button></div>
    {showFilters && <div className="filter-panel">
      <label className="search-control"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search roles, skills, organisations…"/></label>
      <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{availableCategories.map((name) => <option key={name}>{name}</option>)}</select>
      <select aria-label="Eligible country" value={country} onChange={(e) => setCountry(e.target.value)}><option value="">Any country</option><option>Bangladesh</option><option>India</option><option>Pakistan</option><option>United States</option><option>United Kingdom</option></select>
      <select aria-label="Work arrangement" value={arrangement} onChange={(e) => setArrangement(e.target.value)}><option value="">Any arrangement</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="on-site">On-site</option></select>
      <select aria-label="Experience requirement" value={experience} onChange={(e) => setExperience(e.target.value)}><option value="">Any experience</option><option value="entry">Entry / beginner-friendly</option><option value="experienced">Experienced / specialist</option><option value="unstated">Not clearly stated</option></select>
      <select aria-label="Compensation" value={compensation} onChange={(e) => setCompensation(e.target.value)}><option value="">Any compensation</option><option value="stated">Rate stated</option><option value="unstated">Rate not stated</option></select>
      <select aria-label="Verification status" value={verification} onChange={(e) => setVerification(e.target.value)}><option value="">Any verification</option><option value="verified">Verified</option><option value="needs_recheck">Needs rechecking</option><option value="unconfirmed">Unconfirmed</option></select>
      <select aria-label="Sort opportunities" value={sort} onChange={(e) => setSort(e.target.value)}><option value="relevance">Sort: Relevance</option><option value="newest">Newest</option><option value="compensation">Highest compensation</option><option value="verified">Verified first</option></select>
      <button className="clear-button" onClick={clearFilters}>Clear all</button>
    </div>}
    {!isSupabaseConfigured && <div className="preview-banner"><span className="mono">CURATED FIRST RELEASE · LIVE INTAKE NOT GUARANTEED</span><p>These are real source-linked listings and a clearly labelled talent network, not mock openings. “Needs rechecking” means you must confirm current intake and terms with the original provider before applying.</p></div>}
    {error && <div className="inline-error" role="alert">{error}</div>}
    {loading ? <div className="loading-line">Loading opportunities…</div> : results.length ? <div className="opportunity-grid">{results.map((item) => <OpportunityCard key={item.id} item={item}/>)}</div> : <EmptyState title="No published opportunities match these filters." copy="Try a broader search or clear your filters. We publish only opportunities with a traceable source." action="Clear filters" href="/jobs" />}
  </div>;
}

function OpportunityDetail() {
  const { slug } = useParams();
  const [item, setItem] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [open, setOpen] = useState('eligibility');
  const [isSaved, setIsSaved] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoadError('');
        if (!supabase) {
          const found = initialOpportunities.find((x) => x.slug === slug) || null;
          if (active) setItem(found);
          return;
        }
        const { data, error } = await supabase.from('opportunities').select('*').eq('slug', slug).eq('publication_status', 'published').maybeSingle();
        if (error) throw error;
        if (active) setItem((data as Opportunity | null) || null);
      } catch {
        if (active) setLoadError('The opportunity could not be retrieved. Refresh the page to retry.');
      } finally {
        if (active) setLoading(false);
      }
    }
    setLoading(true);
    load();
    return () => { active = false; };
  }, [slug]);
  async function save() {
    if (!supabase || !item) { setActionMessage('Account storage is not connected yet. You can still open the original source and apply directly.'); return; }
    if (!user) { navigate('/join'); return; }
    const { data: existing } = await supabase.from('saved_opportunities').select('id').eq('user_id',user.id).eq('opportunity_id', item.id).maybeSingle();
    if (existing) {
      const { error } = await supabase.from('saved_opportunities').delete().eq('id', existing.id);
      if (error) { setActionMessage('Could not update your saved list. Please retry.'); return; }
      setIsSaved(false); setActionMessage('Removed from your saved opportunities.');
    } else {
      const { error } = await supabase.from('saved_opportunities').insert({ opportunity_id: item.id });
      if (error) { setActionMessage('Could not save this opportunity. Please retry.'); return; }
      setIsSaved(true); setActionMessage('Saved to your workspace.');
    }
  }
  useEffect(() => {
    if (!supabase || !user || !item) return;
    supabase.from('saved_opportunities').select('id').eq('user_id',user.id).eq('opportunity_id',item.id).maybeSingle().then(({data})=>setIsSaved(Boolean(data)));
  }, [user,item]);
  if (loading) return <div className="page-wrap"><div className="loading-line">Opening the opportunity…</div></div>;
  if (loadError) return <div className="page-wrap"><div className="inline-error" role="alert">{loadError}</div><Link to="/jobs" className="text-link">Return to opportunities <ArrowUpRight size={14}/></Link></div>;
  if (!item) return <div className="page-wrap"><EmptyState title="This opportunity is not available." copy="It may have expired, been archived or moved. Return to the index for current published records." action="Back to opportunities" href="/jobs"/></div>;
  const preview = false;
  async function trackApplication() {
    if (!user) { navigate('/join'); return; }
    if (!supabase || preview || !item) return;
    const { error } = await supabase.from('applications').upsert({ opportunity_id:item.id, status:'interested' }, { onConflict:'user_id,opportunity_id', ignoreDuplicates:true });
    setActionMessage(error ? 'Could not add this opportunity to your tracker.' : 'Added to your application tracker.');
  }
  const applyUrl = item.application_url;
  return <div className="detail-page">
    <div className="detail-topline"><Link to="/jobs"><ArrowLeft size={16}/> ALL OPPORTUNITIES</Link><span className="mono">OPPORTUNITY / {item.category.toUpperCase()}</span></div>
    <section className="detail-hero section-pad"><Kicker>{item.organisation} · {item.work_type}</Kicker><h1>{item.title}</h1><p>{item.summary}</p><div className="detail-hero-meta"><Verification status={item.verification_status}/><span>{item.arrangement}</span><span>{item.region}</span></div><div className="detail-action-row"><button className="button button-ink" onClick={save}><Bookmark size={16}/> {user ? (isSaved ? 'Remove from saved' : 'Save to workspace') : 'Sign in to save'}</button>{!preview && supabase && <button className="button button-line" onClick={trackApplication}>Add to tracker <ArrowRight size={15}/></button>}{applyUrl && !preview ? <a className="button button-line" href={applyUrl} target="_blank" rel="noopener noreferrer" onClick={()=>void trackEvent('apply_click',window.location.pathname)}>Apply <ExternalLink size={15}/></a> : <span className="no-apply mono">APPLICATION LINK NOT AVAILABLE</span>}</div>{actionMessage&&<p className="form-message">{actionMessage}</p>}</section>
    {item.currency && (item.compensation_min !== null || item.compensation_max !== null) && <SalaryConverter amount={item.compensation_min ?? item.compensation_max ?? 0} currency={item.currency} />}
    {preview && <div className="preview-banner detail-preview"><span className="mono">ILLUSTRATIVE EXAMPLE</span><p>This is not a real vacancy. No employer or application route has been verified.</p></div>}
    <section className="detail-info section-pad"><div className="detail-info-heading"><Kicker>THE INFORMATION THAT MATTERS</Kicker><h2>Know before<br/><em>you commit.</em></h2></div><div className="detail-accordions">
      {[
        ['overview','About the opportunity',item.description || 'The source description has not been added.'],
        ['eligibility','Country eligibility',(item.eligible_countries || []).length ? item.eligible_countries.join(', ') : 'Not confirmed. Do not assume that remote work means applications are accepted from every country.'],
        ['compensation','Compensation',item.compensation_min || item.compensation_max ? [item.compensation_min,item.compensation_max].filter(Boolean).join('–') + ' ' + (item.currency || '') + ' / ' + (item.payment_unit || 'unit not stated') : 'Not stated by the source or not yet verified.'],
        ['payout','Payout methods',(item.payout_methods || []).length ? (item.payout_methods || []).join(', ') : 'Not confirmed for this specific opportunity. Confirm that the method is available in your country before accepting work.'],
        ['skills','Skills and requirements',(item.skills || []).join(', ') || 'Requirements have not been confirmed.'],
        ['source','Source and verification',item.source_url ? 'Original source: ' + item.source_url + '. Last checked: ' + (item.last_verified_at || 'Not recorded') : 'No source record is available for this preview.'],
      ].map(([id,title,copy]) => <div className="detail-accordion" key={id}><button onClick={() => setOpen(open === id ? '' : id)}><span>{title}</span><ChevronDown className={open === id ? 'rotate' : ''}/></button>{open === id && <div className="accordion-copy">{copy}</div>}</div>)}
    </div></section>
    <section className="related-section section-pad"><Kicker>KEEP EXPLORING</Kicker><h2>More ways<br/><em>to move forward.</em></h2><Link to="/jobs" className="button button-ink">Back to the index <ArrowRight size={16}/></Link></section>
  </div>;
}

function Explore() {
  const [intent, setIntent] = useState<'discover' | 'qualify' | 'prepare'>('discover');
  const [query, setQuery] = useState('');
  const pathways = [
    { id: 'discover', tag: '01 / DISCOVER', title: 'Find work worth a closer look.', copy: 'Browse source-linked opportunities by work type, category and country eligibility.', action: 'Browse opportunities', href: '/jobs' },
    { id: 'qualify', tag: '02 / QUALIFY', title: 'Check whether the terms fit.', copy: 'Set out your location, languages, skills and preferred work arrangements before you shortlist.', action: 'Open your eligibility passport', href: '/passport' },
    { id: 'prepare', tag: '03 / PREPARE', title: 'Understand the work before you apply.', copy: 'Learn how assessments, project queues, payment units and platform rules affect the real opportunity.', action: 'Read practical briefings', href: '/intelligence' },
  ] as const;
  const activePath = pathways.find((item) => item.id === intent) || pathways[0];
  const filteredCategories = categories.filter((category) => (category.name + ' ' + category.descriptor).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="page-wrap explore-page">
    <PageIntro eyebrow="EXPLORE / THE AI-WORK LANDSCAPE" title={<>Choose your<br/><em>next direction.</em></>} copy="Start with the decision you need to make. Then explore the work categories, requirements and practical guidance that help you make it."/>
    <section className="explore-pathways" aria-labelledby="explore-pathways-title">
      <div className="explore-pathways-head"><span className="mono">A CLEARER WAY IN</span><h2 id="explore-pathways-title">What are you here to do?</h2><p>Choose a starting point. You can move between all three at any time.</p></div>
      <div className="explore-intent-tabs" role="group" aria-label="Choose your starting point">
        {pathways.map((path) => <button key={path.id} type="button" className={intent === path.id ? 'active' : ''} onClick={() => setIntent(path.id)} aria-pressed={intent === path.id}><span className="mono">{path.tag}</span><strong>{path.id === 'discover' ? 'Find opportunities' : path.id === 'qualify' ? 'Check my fit' : 'Get prepared'}</strong></button>)}
      </div>
      <div className="explore-pathway-detail" key={activePath.id}><div><span className="mono">{activePath.tag} / YOUR STARTING POINT</span><h3>{activePath.title}</h3><p>{activePath.copy}</p></div><Link to={activePath.href} className="button button-ink">{activePath.action} <ArrowUpRight size={16}/></Link></div>
    </section>
    <section className="explore-categories" aria-labelledby="explore-categories-title">
      <div className="explore-category-head"><div><Kicker>THE WORK, BROKEN DOWN</Kicker><h2 id="explore-categories-title">Explore by <em>category.</em></h2></div><label className="explore-search"><Search size={17}/><input aria-label="Search work categories" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search skills, tasks or categories"/></label></div>
      <div className="explore-grid">{filteredCategories.map((category) => <article className="explore-card" key={category.name}>
        <span className="mono">{category.number} / WORK CATEGORY</span><div className="explore-icon">{category.icon}</div><h3>{category.name}</h3><p>{category.descriptor}</p>
        <Link to={'/jobs?category=' + encodeURIComponent(category.name)} className="explore-card-link">View matching opportunities <ArrowUpRight size={15}/></Link>
      </article>)}</div>
      {!filteredCategories.length && <div className="explore-empty"><strong>No category matches “{query}”.</strong><p>Try a broader term such as language, research, data or evaluation.</p><button type="button" className="clear-button" onClick={() => setQuery('')}>Clear search</button></div>}
    </section>
    <div className="explore-bottom-note"><span className="mono">SOURCE BEFORE SIGN-UP</span><p>Use the original employer or platform page to confirm that a project is active, accepts applicants from Bangladesh and explains its payment terms.</p><Link to="/trust" className="text-link">How Opendora checks listings <ArrowUpRight size={15}/></Link></div>
  </div>;
}
function Intelligence() {
  return <div className="page-wrap"><PageIntro eyebrow="OPENDORA INTELLIGENCE / 03" title={<>Understand the<br/><em>conditions.</em></>} copy="Practical briefings on hiring, assessments, eligibility and payment terms. These guides explain what to check, not what to assume."/><div className="editorial-grid editorial-full">{editorial.map((a,i)=><Link to={'/intelligence/'+a.slug} className={'editorial-card editorial-card-'+(i%2)} key={a.slug}><span className="mono">{a.category} · 0{i+1}</span><h3>{a.title}</h3><p>{a.excerpt}</p><b>READ BRIEFING <ArrowUpRight size={15}/></b></Link>)}</div><div className="preview-banner"><span className="mono">EDITORIAL NOTE</span><p>Guides are informational. Platform-specific policies and country eligibility must be rechecked against the original source before acting.</p></div></div>;
}

function ArticleDetail() {
  const { slug } = useParams();
  const article = editorial.find((x) => x.slug === slug);
  if (!article) return <div className="page-wrap"><EmptyState title="Briefing not found." copy="Return to Opendora intelligence to browse available guides." action="Browse intelligence" href="/intelligence"/></div>;
  return <article className="reading-page"><div className="detail-topline"><Link to="/intelligence"><ArrowLeft size={16}/> ALL BRIEFINGS</Link><span className="mono">{article.category}</span></div><div className="reading-inner"><Kicker>OPENDORA / FIELD NOTE</Kicker><h1>{article.title}</h1><p className="reading-excerpt">{article.excerpt}</p>{article.body.split('\n\n').map((p,i)=><p key={i}>{p}</p>)}<Link to="/jobs" className="button button-ink">Explore <ArrowUpRight size={16}/></Link></div></article>;
}

function Saved() {
  const { user, profile } = useAuth();
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState<'saved'|'applications'>('saved');
  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;
    setLoading(true);
    Promise.all([
      supabase.from('saved_opportunities').select('id,created_at,opportunity:opportunities(id,slug,title,organisation,category,summary,verification_status,arrangement,region,deadline)').order('created_at',{ascending:false}),
      supabase.from('applications').select('id,status,notes,applied_at,next_follow_up,updated_at,opportunity:opportunities(id,slug,title,organisation,category,summary,verification_status,arrangement,region,deadline)').order('updated_at',{ascending:false}),
      supabase.from('user_notifications').select('id,title,body,notification_type,read_at,created_at').order('created_at',{ascending:false}).limit(12),
    ]).then(([savedResult, applicationResult, notificationResult]) => {
      if (!active) return;
      setSavedItems(savedResult.data || []);
      setRecords(applicationResult.data || []);
      setNotifications(notificationResult.data || []);
      if (savedResult.error || applicationResult.error || notificationResult.error) setMessage('Some workspace data could not be loaded. Please refresh and try again.');
    }).catch(() => {
      if (active) setMessage('Your workspace could not be reached. Refresh the page to retry.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [user]);
  if (!user) return <div className="page-wrap"><PageIntro eyebrow="YOUR WORKSPACE / 04" title={<>Keep your next<br/><em>moves together.</em></>} copy="Sign in to save opportunities and manage your applications across devices."/><div className="workspace-gate"><LockKeyhole size={36}/><h2>Your Opendora workspace is private.</h2><p>Create an account to keep your saved roles, passport and application history together.</p><Link to="/join" className="button button-ink">Create your account <ArrowUpRight size={16}/></Link></div></div>;
  const stages = ['interested','preparing','applied','assessment','interview','accepted','rejected','closed'];
  const today = new Date(); today.setHours(0,0,0,0);
  const deadlineItems = (profile?.work_preferences?.notification_preferences as Record<string,unknown>|undefined)?.deadline_reminders===false ? [] : [...savedItems,...records]
    .map((entry)=>entry.opportunity)
    .filter((item,index,all)=>item?.deadline && all.findIndex((other)=>other?.id===item.id)===index)
    .map((item)=>({item,days:Math.ceil((new Date(item.deadline+'T00:00:00').getTime()-today.getTime())/86400000)}))
    .filter((entry)=>entry.days>=0&&entry.days<=7)
    .sort((a,b)=>a.days-b.days);
  async function changeStatus(id: string, next: string) {
    if (!supabase) return;
    const { error } = await supabase.from('applications').update({status:next,updated_at:new Date().toISOString()}).eq('id',id);
    if (error) { setMessage('The tracker could not be updated. Please retry.'); return; }
    setRecords((all)=>all.map((x)=>x.id===id?{...x,status:next}:x));
    setMessage('Application stage updated.');
  }
  async function markNotificationRead(id: string) {
    if (!supabase) return;
    const readAt=new Date().toISOString();
    const {error}=await supabase.from('user_notifications').update({read_at:readAt}).eq('id',id);
    if(error){setMessage('Could not update this notification. Please retry.');return;}
    setNotifications((all)=>all.map((item)=>item.id===id?{...item,read_at:readAt}:item));
  }
  async function removeSaved(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('saved_opportunities').delete().eq('id',id);
    if (error) { setMessage('Could not remove this saved opportunity.'); return; }
    setSavedItems((all)=>all.filter((x)=>x.id!==id));
  }
  async function updateApplicationDetails(id: string, field: 'notes'|'applied_at'|'next_follow_up', value: string) {
    if (!supabase) return;
    const payload = { [field]: value || null, updated_at: new Date().toISOString() };
    const { error } = await supabase.from('applications').update(payload).eq('id', id);
    if (error) { setMessage('Could not save your application details. Please retry.'); return; }
    setRecords((all) => all.map((record) => record.id === id ? { ...record, ...payload } : record));
    setMessage('Application details saved.');
  }
  async function startTracking(opportunityId: string) {
    if (!supabase) return;
    const { error } = await supabase.from('applications').upsert(
      {opportunity_id:opportunityId,status:'interested'},
      {onConflict:'user_id,opportunity_id',ignoreDuplicates:true}
    );
    if (error) { setMessage('Could not add this opportunity to your tracker.'); return; }
    const { data } = await supabase.from('applications').select('id,status,notes,applied_at,next_follow_up,updated_at,opportunity:opportunities(id,slug,title,organisation,category,summary,verification_status,arrangement,region)').eq('opportunity_id',opportunityId).maybeSingle();
    if (data) setRecords((all)=>[data,...all.filter(x=>x.id!==data.id)]);
    setTab('applications');
    setMessage('Opportunity added to your application tracker.');
  }
  return <div className="page-wrap">
    <PageIntro eyebrow="YOUR WORKSPACE / 04" title={<>Every next move,<br/><em>in one place.</em></>} copy="Your saved opportunities and application stages are private to your account when account services are enabled."/>
    <div className="workspace-stats"><div><span className="mono">SAVED ROLES</span><strong>{savedItems.length}</strong></div><div><span className="mono">TRACKED ROLES</span><strong>{records.length}</strong></div><div><span className="mono">UNREAD UPDATES</span><strong>{notifications.filter(x=>!x.read_at).length}</strong></div></div>
    {deadlineItems.length>0&&<section className="workspace-deadlines" aria-labelledby="workspace-deadlines-title"><div className="workspace-notifications-head"><div><span className="mono">DEADLINE WATCH</span><h2 id="workspace-deadlines-title">Coming up this week.</h2></div></div>{deadlineItems.map(({item,days})=><article className="workspace-notification" key={item.id}><div><strong>{item.title}</strong><p>{days===0?'Deadline today':days===1?'Deadline tomorrow':days+' days remaining'} · {new Date(item.deadline+'T00:00:00').toLocaleDateString('en-GB')}</p></div><Link to={'/jobs/'+item.slug} className="text-link">Review <ArrowUpRight size={14}/></Link></article>)}</section>}
    <section className="workspace-notifications" aria-labelledby="workspace-notifications-title">
      <div className="workspace-notifications-head"><div><span className="mono">YOUR OPPORTUNITY UPDATES</span><h2 id="workspace-notifications-title">A few things to revisit.</h2></div><Link to="/passport" className="text-link">Manage preferences <ArrowUpRight size={14}/></Link></div>
      {notifications.length?notifications.map(item=><article className={'workspace-notification '+(!item.read_at?'is-unread':'')} key={item.id}><div><span className="mono">{item.notification_type==='new_opportunity'?'NEW MATCH':'LISTING UPDATE'} · {new Date(item.created_at).toLocaleDateString('en-GB')}</span><strong>{item.title}</strong><p>{item.body}</p></div>{!item.read_at&&<button type="button" className="clear-button" onClick={()=>markNotificationRead(item.id)}>Mark read</button>}</article>):<p className="form-small">New eligible opportunities and important listing changes will appear here when they match your location and notification settings.</p>}
    </section>
    {savedItems.length===0&&records.length===0&&<section className="workspace-onboarding" aria-labelledby="workspace-start-title">
      <span className="mono">YOUR FIRST THREE STEPS</span>
      <h2 id="workspace-start-title">Set up your workspace.</h2>
      <div className="workspace-onboarding-grid">
        <Link to="/fit"><span>01 / FIT</span><strong>Check your fit</strong><small>Complete your 10-question profile and see relevant matches.</small><ArrowUpRight size={16}/></Link>
        <Link to="/passport"><span>02 / PROFILE</span><strong>Build your passport</strong><small>Keep your skills, location and work preferences up to date.</small><ArrowUpRight size={16}/></Link>
        <Link to="/jobs"><span>03 / DISCOVER</span><strong>Explore opportunities</strong><small>Search, compare and save opportunities to return to later.</small><ArrowUpRight size={16}/></Link>
      </div>
    </section>}
    <div className="workspace-tabs"><button className={tab==='saved'?'active':''} onClick={()=>setTab('saved')}>Saved opportunities ({savedItems.length})</button><button className={tab==='applications'?'active':''} onClick={()=>setTab('applications')}>Application tracker ({records.length})</button></div>
    {message&&<div className="form-message">{message}</div>}
    {loading?<div className="loading-line">Loading your workspace…</div>:tab==='saved'?(savedItems.length?savedItems.map(x=><div className="tracker-row" key={x.id}><div><span className="mono">{x.opportunity?.organisation||'Opportunity'}</span><h3>{x.opportunity?.title||'Saved opportunity'}</h3><small>{x.opportunity?.category} · {x.opportunity?.verification_status}</small></div><div className="tracker-actions"><Link to={'/jobs/'+x.opportunity?.slug} className="text-link">Open <ArrowUpRight size={14}/></Link><button className="clear-button" onClick={()=>removeSaved(x.id)}>Remove</button><button className="button button-line" onClick={()=>x.opportunity?.id&&startTracking(x.opportunity.id)}>Track application</button></div></div>):<EmptyState title="Your saved list is ready for its first opportunity." copy="Save a role from its detail page and it will stay here across devices." action="Browse opportunities" href="/jobs"/>):(records.length?records.map(x=><div className="tracker-row tracker-application-row" key={x.id}>
      <div><span className="mono">{x.opportunity?.organisation||'Opportunity'}</span><h3>{x.opportunity?.title||'Saved opportunity'}</h3><small>{x.opportunity?.category}</small></div>
      <div className="tracker-detail-fields">
        <label>Status<select aria-label={'Application status for '+(x.opportunity?.title||'opportunity')} value={x.status} onChange={(e)=>changeStatus(x.id,e.target.value)}>{stages.map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></label>
        <label>Applied date<input type="date" aria-label="Application date" value={x.applied_at ? String(x.applied_at).slice(0,10) : ''} onChange={(e)=>updateApplicationDetails(x.id,'applied_at',e.target.value)}/></label>
        <label>Next follow-up<input type="date" aria-label="Next follow-up date" value={x.next_follow_up || ''} onChange={(e)=>updateApplicationDetails(x.id,'next_follow_up',e.target.value)}/></label>
        <label className="tracker-notes">Private notes<textarea maxLength={5000} defaultValue={x.notes||''} placeholder="Add a private note about this application…" onBlur={(e)=>updateApplicationDetails(x.id,'notes',e.target.value)}/></label>
      </div>
    </div>):<EmptyState title="Your tracker is waiting for its first application." copy="Add a saved opportunity to your tracker and keep its progress here." action="Browse opportunities" href="/jobs"/>)}
  </div>;
}

function Passport() {
  const { user, profile, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletionMessage, setDeletionMessage] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !user) return;
    const form = e.currentTarget;
    setSaving(true);setMessage('');
    const fd = new FormData(form);
    const payload = {
      full_name:String(fd.get('full_name')||''),
      country:String(fd.get('country')||''),
      languages:String(fd.get('languages')||'').split(',').map(x=>x.trim()).filter(Boolean),
      skills:String(fd.get('skills')||'').split(',').map(x=>x.trim()).filter(Boolean),
      experience:String(fd.get('experience')||''),
      work_preferences:{
        ...((profile?.work_preferences||{}) as Record<string, unknown>),
        arrangement:String(fd.get('arrangement')||''),
        work_types:String(fd.get('work_types')||''),
        notification_preferences:{
          new_opportunities:fd.get('notify_new_opportunities')==='on',
          opportunity_updates:fd.get('notify_opportunity_updates')==='on',
          deadline_reminders:fd.get('notify_deadline_reminders')==='on',
        },
      },
    };
    try {
      const {error}=await supabase.from('profiles').update(payload).eq('id',user.id);
      if(error) { setMessage('Could not save your passport. Please retry.'); return; }
      setMessage('Passport saved to your account. Your fit-assessment answers are preserved.');
      await refreshProfile();
    } catch {
      setMessage('The service could not be reached. Your passport was not confirmed; please retry.');
    } finally {
      setSaving(false);
    }
  }
  async function requestAccountDeletion() {
    if (!supabase || !user) return;
    const confirmed = window.confirm('Permanently delete your Opendora account and associated personal data? This cannot be undone. A minimal deletion-request audit record will be retained.');
    if (!confirmed) return;
    setDeletionBusy(true);setDeletionMessage('');
    try {
      const {error}=await supabase.functions.invoke('delete-account', { method:'POST' });
      if(error) { setDeletionMessage('Account deletion could not be completed. If your request was recorded, it is queued for administrator review. Your account may still be active; contact support if you cannot sign in.'); return; }
      localStorage.removeItem('opendora-fit-assessment-v1');
      await supabase.auth.signOut({scope:'local'});
      setDeletionMessage('Your Opendora account has been deleted. Redirecting…');
      window.location.assign('/');
    } catch {
      setDeletionMessage('The deletion service could not be reached. No success was confirmed; contact support or retry.');
    } finally {
      setDeletionBusy(false);
    }
  }
  if (!user) return <div className="page-wrap"><PageIntro eyebrow="ELIGIBILITY PASSPORT / 05" title={<>Start with<br/><em>your situation.</em></>} copy="Your passport helps you keep your own location, language, skills and work preferences in one private place."/><div className="workspace-gate"><LockKeyhole size={36}/><p>Sign in to create your private eligibility passport.</p><Link to="/join" className="button button-ink">Sign in / create account <ArrowUpRight size={16}/></Link></div></div>;
  return <div className="page-wrap"><PageIntro eyebrow="ELIGIBILITY PASSPORT / 05" title={<>Make your<br/><em>starting point visible.</em></>} copy="Your details are private to your account. They are not sent to employers by Opendora."/><form className="passport-form" onSubmit={submit}><label>Full name<input name="full_name" defaultValue={profile?.full_name||''} placeholder="Your name"/></label><label>Country of residence<select name="country" defaultValue={profile?.country||'Bangladesh'}><option>Bangladesh</option><option>India</option><option>Pakistan</option><option>Sri Lanka</option><option>Nepal</option><option>Philippines</option><option>Nigeria</option><option>United Kingdom</option><option>United States</option><option>Other</option></select></label><label>Languages<input name="languages" defaultValue={(profile?.languages||[]).join(', ')} placeholder="English, Bengali"/></label><label>Skills and tools<input name="skills" defaultValue={(profile?.skills||[]).join(', ')} placeholder="Research, writing, quality assurance"/></label><label>Experience level<select name="experience" defaultValue={profile?.experience||''}><option value="">Choose level</option><option>New to AI work</option><option>Entry level</option><option>Some project experience</option><option>Experienced professional</option><option>Specialist / expert</option></select></label><label>Preferred arrangement<select name="arrangement" defaultValue={String(profile?.work_preferences?.arrangement||'Remote')}><option>Remote</option><option>Hybrid</option><option>On-site</option><option>Flexible</option></select></label><label className="form-wide">Preferred work types<input name="work_types" defaultValue={String(profile?.work_preferences?.work_types||'')} placeholder="Contract, project-based, part-time"/></label><fieldset className="form-wide notification-preferences"><legend>Opportunity notifications</legend><label><input type="checkbox" name="notify_new_opportunities" defaultChecked={(profile?.work_preferences?.notification_preferences as Record<string,unknown>|undefined)?.new_opportunities!==false}/> New opportunities that match my country</label><label><input type="checkbox" name="notify_opportunity_updates" defaultChecked={(profile?.work_preferences?.notification_preferences as Record<string,unknown>|undefined)?.opportunity_updates!==false}/> Important changes to matching opportunities</label><label><input type="checkbox" name="notify_deadline_reminders" defaultChecked={(profile?.work_preferences?.notification_preferences as Record<string,unknown>|undefined)?.deadline_reminders!==false}/> Deadline reminders for saved opportunities</label><small>New opportunities and important changes appear in your private workspace. Upcoming deadlines are highlighted when you return. You can change these preferences at any time.</small></fieldset><div className="form-actions"><button className="button button-ink" disabled={saving}>{saving?'Saving…':'Save passport'} <Check size={15}/></button>{message&&<span role="status">{message}</span>}</div></form><section className="trust-method account-deletion-panel"><Kicker>ACCOUNT / DATA RIGHTS</Kicker><h2>Keep control<br/><em>of your data.</em></h2><p>Deleting your account permanently removes your profile, saved opportunities, application tracker, consent records, previous privacy requests and contact enquiries. A minimal anonymised audit record remains; provider security logs and backups follow their retention schedules. This action cannot be undone.</p><button type="button" className="button button-line" onClick={requestAccountDeletion} disabled={deletionBusy}>{deletionBusy?'Submitting request…':'Delete account & personal data'} <ArrowUpRight size={15}/></button>{deletionMessage&&<p className="form-message" role="status">{deletionMessage}</p>}</section></div>;
}

function Trust() {
  return <div className="page-wrap"><PageIntro eyebrow="TRUST & VERIFICATION / 06" title={<>Know what<br/><em>Opendora verifies.</em></>} copy="A listing is not an endorsement. Verification states explain what was checked, when it was checked and what still needs confirmation."/><div className="trust-status-grid"><div><Verification status="verified"/><h3>Verified</h3><p>The source and key conditions have been checked against the original employer or platform information. Availability can change; always confirm again before applying.</p></div><div><Verification status="needs_recheck"/><h3>Needs rechecking</h3><p>A record was checked previously, but a key condition may have changed. Treat deadlines and availability cautiously.</p></div><div><Verification status="unconfirmed"/><h3>Unconfirmed</h3><p>The record has not completed the verification process. It should never be described as a confirmed opportunity.</p></div></div><div className="trust-method"><Kicker>OUR REVIEW METHOD</Kicker><h2>Evidence before<br/><em>publication.</em></h2><div className="trust-checks">{['Original employer or platform source','Country eligibility and work authorisation','Work type, arrangement and location','Compensation, currency and payment unit','Deadlines and last verification date','Assessment requirements and sample-work boundaries'].map((x,i)=><div key={x}><span className="mono">0{i+1}</span>{x}<Check size={16}/></div>)}</div></div><div className="trust-disclaimer"><ShieldCheck size={30}/><p>We do not guarantee hiring, platform acceptance, payment or earnings. We do not charge people to apply to an opportunity through Opendora. Always use the original employer or platform application route.</p></div></div>;
}

function Admin() {
  const { profile, user } = useAuth();
  const [rows,setRows]=useState<Opportunity[]>([]);
  const [inquiries,setInquiries]=useState<any[]>([]);
  const [privacyRequests,setPrivacyRequests]=useState<any[]>([]);
  const [analyticsRows,setAnalyticsRows]=useState<Array<{event_name:string;total_events:number;last_7_days:number;unique_network_addresses_7d:number}>>([]);
  const [activeSection,setActiveSection]=useState<'opportunities'|'inquiries'|'privacy'|'analytics'>('opportunities');
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState('');
  const [showForm,setShowForm]=useState(false);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [placementDrafts,setPlacementDrafts]=useState<Record<string,{is_featured:boolean;show_on_homepage:boolean;display_order:number}>>({});
  const editingOpportunity=rows.find((item)=>item.id===editingId)||null;

  async function loadRows() {
    if (!supabase || profile?.role!=='admin') { setLoading(false); return; }
    setLoading(true);
    try {
      const [opportunitiesResult,inquiriesResult,privacyResult,analyticsResult]=await Promise.all([
        supabase.from('opportunities').select('*').order('updated_at',{ascending:false}),
        supabase.from('business_inquiries').select('*').order('created_at',{ascending:false}),
        supabase.from('data_subject_requests').select('*').order('created_at',{ascending:false}),
        supabase.functions.invoke('analytics-summary',{method:'POST'}),
      ]);
      if(opportunitiesResult.error||inquiriesResult.error||privacyResult.error||analyticsResult.error) {
        setMessage('Some operations data could not be loaded. Refresh the workspace and try again.');
      }
      setRows((opportunitiesResult.data as Opportunity[])||[]);
      setInquiries(inquiriesResult.data||[]);
      setPrivacyRequests(privacyResult.data||[]);
      setAnalyticsRows(analyticsResult.data?.metrics||[]);
      setPlacementDrafts({});
    } catch {
      setMessage('The operations workspace could not be reached. Refresh the page to retry.');
    } finally {
      setLoading(false);
    }
  }

  async function updateInquiryStatus(id:string,status:string) {
    if(!supabase)return;
    const {error}=await supabase.from('business_inquiries').update({status}).eq('id',id);
    if(error){setMessage('Could not update this enquiry. Please retry.');return;}
    setInquiries(all=>all.map(item=>item.id===id?{...item,status}:item));
    setMessage('Enquiry status updated.');
  }

  async function updatePrivacyRequest(e:FormEvent<HTMLFormElement>,id:string) {
    e.preventDefault();
    if(!supabase)return;
    const form=e.currentTarget;
    const fd=new FormData(form);
    const status=String(fd.get('status')||'new');
    const responseNotes=String(fd.get('response_notes')||'').trim();
    const identityVerified=fd.get('identity_verified')==='on';
    if(status==='completed'&&(!identityVerified||responseNotes.length<10)){
      setMessage('Before completing a privacy request, verify the requester’s identity and record the action taken in the notes.');
      return;
    }
    const {error}=await supabase.from('data_subject_requests').update({
      status,
      response_notes:responseNotes,
      completed_at:status==='completed'?new Date().toISOString():null,
    }).eq('id',id);
    if(error){setMessage('Could not update this privacy request. Please retry.');return;}
    setPrivacyRequests(all=>all.map(item=>item.id===id?{...item,status,response_notes:responseNotes,completed_at:status==='completed'?new Date().toISOString():null}:item));
    setMessage('Privacy request record updated. Verify the requester’s identity before completing a data-rights action.');
  }

  useEffect(()=>{loadRows();},[profile]);

  function startNewOpportunity() {
    setEditingId(null);
    setShowForm(true);
    setMessage('');
  }

  function startEditOpportunity(item:Opportunity) {
    setEditingId(item.id);
    setShowForm(true);
    setActiveSection('opportunities');
    setMessage('');
    window.scrollTo({top:0,behavior:'smooth'});
  }

  async function saveOpportunity(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!supabase||!user)return;
    const form=e.currentTarget;
    const fd=new FormData(form);
    const title=String(fd.get('title')||'').trim();
    const organisation=String(fd.get('organisation')||'').trim();
    const sourceUrl=String(fd.get('source_url')||'').trim();
    const applicationUrl=String(fd.get('application_url')||'').trim();
    const countries=String(fd.get('eligible_countries')||'').split(',').map(x=>x.trim()).filter(Boolean);
    const skills=String(fd.get('skills')||'').split(',').map(x=>x.trim()).filter(Boolean);
    const verifySource=fd.get('verify_source')==='on';
    const verifyCountry=fd.get('verify_country')==='on';
    const verifyPay=fd.get('verify_pay')==='on';
    const evidenceNotes=String(fd.get('evidence_notes')||'').trim();
    const publicationStatus=String(fd.get('publication_status')||'draft');
    const wantsPublish=publicationStatus==='published';
    const sourceAndEligibilityChecked=verifySource&&verifyCountry&&evidenceNotes.length>=20;
    const fullyChecked=sourceAndEligibilityChecked&&verifyPay;
    if(wantsPublish&&!sourceAndEligibilityChecked&&(!editingId||editingOpportunity?.publication_status!=='published')){
      setMessage('A new public listing requires a checked original source, confirmed country eligibility and review evidence of at least 20 characters. Keep it as a draft until these checks are complete.');
      return;
    }
    const compensationMin=fd.get('compensation_min')?Number(fd.get('compensation_min')):null;
    const compensationMax=fd.get('compensation_max')?Number(fd.get('compensation_max')):null;
    if(compensationMin!==null&&compensationMax!==null&&compensationMax<compensationMin){
      setMessage('Maximum compensation cannot be lower than minimum compensation.');
      return;
    }
    const displayOrder=Number(fd.get('display_order')||1000);
    if(!Number.isInteger(displayOrder)||displayOrder<0||displayOrder>100000){
      setMessage('Display order must be a whole number between 0 and 100000.');
      return;
    }

    setSaving(true);
    setMessage('');
    const now=new Date().toISOString();
    const verificationStatus=fullyChecked?'verified':(sourceAndEligibilityChecked?'needs_recheck':(editingId&&wantsPublish?'needs_recheck':'unconfirmed'));
    const slugInput=String(fd.get('slug')||'').trim();
    const payload={
      slug:(slugInput||title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')).slice(0,180),
      title,
      organisation,
      category:String(fd.get('category')||''),
      work_type:String(fd.get('work_type')||'Not stated'),
      arrangement:String(fd.get('arrangement')||'Not stated'),
      summary:String(fd.get('summary')||''),
      description:String(fd.get('description')||''),
      region:countries.length?countries.join(', '):'Country eligibility not confirmed',
      eligible_countries:countries,
      excluded_countries:String(fd.get('excluded_countries')||'').split(',').map(x=>x.trim()).filter(Boolean),
      skills,
      compensation_min:compensationMin,
      compensation_max:compensationMax,
      currency:String(fd.get('currency')||'')||null,
      payment_unit:String(fd.get('payment_unit')||'')||null,
      payout_methods:String(fd.get('payout_methods')||'').split(',').map(x=>x.trim()).filter(Boolean),
      deadline:String(fd.get('deadline')||'')||null,
      source_url:sourceUrl,
      application_url:applicationUrl||null,
      verification_status:verificationStatus,
      publication_status:publicationStatus,
      last_verified_at:sourceAndEligibilityChecked?now:null,
      published_at:wantsPublish?(editingOpportunity?.published_at||now):null,
      is_featured:fd.get('is_featured')==='on',
      show_on_homepage:fd.get('show_on_homepage')==='on',
      display_order:displayOrder,
    };

    try {
      let savedId=editingId;
      if(editingId){
        const {data,error}=await supabase.from('opportunities').update(payload).eq('id',editingId).select('id').single();
        if(error)throw error;
        savedId=data.id;
      } else {
        const {data,error}=await supabase.from('opportunities').insert({...payload,created_by:user.id}).select('id').single();
        if(error)throw error;
        savedId=data.id;
      }

      if(sourceAndEligibilityChecked&&savedId){
        const {error:verificationError}=await supabase.from('verification_events').insert({
          opportunity_id:savedId,
          reviewer_id:user.id,
          result:verificationStatus,
          checks:{source:verifySource,country_eligibility:verifyCountry,compensation:verifyPay},
          evidence_notes:evidenceNotes,
          evidence_url:sourceUrl,
        });
        if(verificationError){
          await supabase.from('opportunities').update({publication_status:'draft',verification_status:'needs_recheck',published_at:null}).eq('id',savedId);
          setMessage('The opportunity was saved as a draft because its verification evidence could not be recorded.');
          await loadRows();
          return;
        }
      }

      setMessage(editingId
        ? (wantsPublish?'Opportunity updated. Review status: '+verificationStatus+'.':'Opportunity changes saved.')
        : (wantsPublish?(fullyChecked?'Opportunity added and published with source, eligibility and payment checks.':'Opportunity added and published as Needs rechecking because payment has not been confirmed.'):'Draft opportunity added.'));
      setEditingId(null);
      setShowForm(false);
      form.reset();
      await loadRows();
    } catch(error) {
      setMessage(error instanceof Error&&error.message.includes('duplicate')
        ? 'That URL slug is already in use. Choose a different slug.'
        : 'Could not save the opportunity. Check required fields and your connection, then retry.');
    } finally {
      setSaving(false);
    }
  }

  function placementFor(item:Opportunity) {
    return placementDrafts[item.id]||{
      is_featured:Boolean(item.is_featured),
      show_on_homepage:item.show_on_homepage!==false,
      display_order:Number(item.display_order??1000),
    };
  }

  function changePlacement(item:Opportunity,key:'is_featured'|'show_on_homepage'|'display_order',value:boolean|number) {
    setPlacementDrafts(current=>({
      ...current,
      [item.id]:{...placementFor(item),[key]:value},
    }));
  }

  async function savePlacement(item:Opportunity) {
    if(!supabase)return;
    const draft=placementFor(item);
    if(!Number.isInteger(draft.display_order)||draft.display_order<0||draft.display_order>100000){
      setMessage('Display order must be a whole number between 0 and 100000.');
      return;
    }
    const {error}=await supabase.from('opportunities').update(draft).eq('id',item.id);
    if(error){setMessage('Placement settings could not be saved. Please retry.');return;}
    setRows(current=>current.map(row=>row.id===item.id?{...row,...draft}:row));
    setPlacementDrafts(current=>{const next={...current};delete next[item.id];return next;});
    setMessage('Placement settings saved. Public pages use featured status, homepage visibility and display order.');
  }

  async function archiveOpportunity(item:Opportunity) {
    if(!supabase)return;
    if(!window.confirm('Archive this opportunity? It will disappear from the public index but remain available to restore from the admin editor.'))return;
    const {error}=await supabase.from('opportunities').update({publication_status:'archived',show_on_homepage:false,is_featured:false,published_at:null}).eq('id',item.id);
    if(error){setMessage('Could not archive this opportunity. Please retry.');return;}
    setRows(current=>current.map(row=>row.id===item.id?{...row,publication_status:'archived',show_on_homepage:false,is_featured:false,published_at:null}:row));
    setMessage('Opportunity archived. You can edit it later and publish it again.');
  }

  if (!user) return <div className="page-wrap"><PageIntro eyebrow="ADMIN / 07" title={<>Opendora<br/><em>operations.</em></>} copy="Authenticated administrator access is required."/><Link to="/join" className="button button-ink">Sign in <ArrowUpRight size={16}/></Link></div>;
  if (profile?.role !== 'admin') return <div className="page-wrap"><PageIntro eyebrow="ADMIN / 07" title={<>Restricted<br/><em>workspace.</em></>} copy="This area is available to authorised administrators only."/></div>;

  return <div className="page-wrap">
    <PageIntro eyebrow="ADMIN / 07" title={<>Operate the<br/><em>opportunity index.</em></>} copy="Add opportunities, edit existing records, manage their publication status and control exactly where they appear across the public website."/>
    <div className="workspace-stats">
      <div><span className="mono">ALL RECORDS</span><strong>{rows.length}</strong></div>
      <div><span className="mono">PUBLISHED</span><strong>{rows.filter(x=>x.publication_status==='published').length}</strong></div>
      <div><span className="mono">FEATURED</span><strong>{rows.filter(x=>x.is_featured&&x.publication_status==='published').length}</strong></div>
      <div><span className="mono">NEEDS RECHECK</span><strong>{rows.filter(x=>x.verification_status==='needs_recheck').length}</strong></div>
    </div>
    {message&&<div className="form-message" role="status">{message}</div>}

    <div className="admin-operations-tabs" role="tablist" aria-label="Operations sections">
      <button type="button" role="tab" aria-selected={activeSection==='opportunities'} className={activeSection==='opportunities'?'active':''} onClick={()=>{setActiveSection('opportunities');setShowForm(false);setEditingId(null);}}>Opportunity index</button>
      <button type="button" role="tab" aria-selected={activeSection==='inquiries'} className={activeSection==='inquiries'?'active':''} onClick={()=>{setActiveSection('inquiries');setShowForm(false);setEditingId(null);}}>Business enquiries <span>{inquiries.filter(x=>x.status==='new').length}</span></button>
      <button type="button" role="tab" aria-selected={activeSection==='privacy'} className={activeSection==='privacy'?'active':''} onClick={()=>{setActiveSection('privacy');setShowForm(false);setEditingId(null);}}>Privacy requests <span>{privacyRequests.filter(x=>x.status==='new').length}</span></button>
      <button type="button" role="tab" aria-selected={activeSection==='analytics'} className={activeSection==='analytics'?'active':''} onClick={()=>{setActiveSection('analytics');setShowForm(false);setEditingId(null);}}>Analytics</button>
    </div>

    {activeSection==='analytics'&&<section className="admin-analytics" aria-labelledby="admin-analytics-title"><div className="admin-toolbar"><div><span className="mono">PRODUCT PERFORMANCE / LAST 7 DAYS</span><h2 id="admin-analytics-title">What people are doing.</h2></div><button className="button button-line" type="button" onClick={loadRows}>Refresh metrics</button></div><div className="admin-analytics-grid">{[{key:'page_view',label:'Page views'},{key:'signup_started',label:'Registration starts'},{key:'signup_completed',label:'Confirmed registrations'},{key:'opportunity_view',label:'Opportunity views'},{key:'apply_click',label:'Apply clicks'},{key:'assessment_completed',label:'Completed assessments'}].map(metric=>{const row=analyticsRows.find(item=>item.event_name===metric.key);return <article key={metric.key}><span className="mono">{metric.label}</span><strong>{row?.last_7_days||0}</strong><small>{row?.total_events||0} all-time events</small></article>;})}</div><p className="form-small">Approximate unique network addresses over seven days: {analyticsRows[0]?.unique_network_addresses_7d||0}. Event totals are activity counts, not unique people. Registration completion is recorded after an email-confirmation callback.</p></section>}

    {activeSection==='opportunities'&&<div className="admin-toolbar">
      <button className="button button-ink" type="button" onClick={()=>{if(showForm){setShowForm(false);setEditingId(null);}else{startNewOpportunity();}}}>{showForm?'Close editor':'Add opportunity'} <ArrowUpRight size={16}/></button>
      <button className="button button-line" type="button" onClick={loadRows}>Refresh index</button>
      {editingOpportunity&&<span className="mono">EDITING / {editingOpportunity.organisation}</span>}
    </div>}

    {activeSection==='opportunities'&&showForm&&<form key={editingId||'new-opportunity'} className="passport-form admin-form" onSubmit={saveOpportunity}>
      <div className="form-wide admin-editor-heading">
        <span className="mono">{editingOpportunity?'EDIT EXISTING RECORD':'NEW OPPORTUNITY RECORD'}</span>
        <strong>{editingOpportunity?editingOpportunity.title:'Add a sourced opportunity'}</strong>
      </div>
      <label>Opportunity title<input name="title" required minLength={4} maxLength={180} defaultValue={editingOpportunity?.title||''}/></label>
      <label>Organisation / platform<input name="organisation" required minLength={2} maxLength={180} defaultValue={editingOpportunity?.organisation||''}/></label>
      <label>URL slug<input name="slug" maxLength={180} defaultValue={editingOpportunity?.slug||''} placeholder="generated-from-title-if-empty"/></label>
      <label>Category<input name="category" required maxLength={120} defaultValue={editingOpportunity?.category||categories[0].name} placeholder="AI evaluation & RLHF"/></label>
      <label>Work type<input name="work_type" required maxLength={120} defaultValue={editingOpportunity?.work_type||'Project-based'} placeholder="Contract, full-time, project-based…"/></label>
      <label>Work arrangement<input name="arrangement" required maxLength={120} defaultValue={editingOpportunity?.arrangement||'Remote'} placeholder="Remote, hybrid, on-site…"/></label>
      <label>Eligible countries (comma separated)<input name="eligible_countries" defaultValue={editingOpportunity?.eligible_countries?.join(', ')||''} placeholder="Bangladesh, India"/></label>
      <label>Excluded countries (comma separated)<input name="excluded_countries" defaultValue={editingOpportunity?.excluded_countries?.join(', ')||''} placeholder="United States, Canada"/></label>
      <label className="form-wide">Short summary<input name="summary" required maxLength={500} defaultValue={editingOpportunity?.summary||''}/></label>
      <label className="form-wide">Full description<textarea name="description" rows={4} defaultValue={editingOpportunity?.description||''}/></label>
      <label>Skills (comma separated)<input name="skills" defaultValue={editingOpportunity?.skills?.join(', ')||''} placeholder="Research, writing"/></label>
      <label>Deadline<input name="deadline" type="date" defaultValue={editingOpportunity?.deadline||''}/></label>
      <label>Minimum compensation<input name="compensation_min" type="number" min="0" step="0.01" defaultValue={editingOpportunity?.compensation_min??''}/></label>
      <label>Maximum compensation<input name="compensation_max" type="number" min="0" step="0.01" defaultValue={editingOpportunity?.compensation_max??''}/></label>
      <label>Currency<input name="currency" defaultValue={editingOpportunity?.currency||''} placeholder="USD"/></label>
      <label>Payment unit<input name="payment_unit" defaultValue={editingOpportunity?.payment_unit||''} placeholder="hour / task / accepted item"/></label>
      <label className="form-wide">Payout methods confirmed for this listing (comma separated)<input name="payout_methods" defaultValue={editingOpportunity?.payout_methods?.join(', ')||''} placeholder="Payoneer, bank transfer, bKash"/></label>
      <label className="form-wide">Original source URL<input name="source_url" type="url" required defaultValue={editingOpportunity?.source_url||''} placeholder="https://official-platform.example/opportunity"/></label>
      <label className="form-wide">Application URL<input name="application_url" type="url" defaultValue={editingOpportunity?.application_url||''} placeholder="https://official-platform.example/apply"/></label>
      
      <div className="form-wide admin-placement-editor">
        <span className="mono">PUBLIC PLACEMENT CONTROLS</span>
        <label><input name="is_featured" type="checkbox" defaultChecked={Boolean(editingOpportunity?.is_featured)}/> Featured opportunity (sorted above standard listings)</label>
        <label><input name="show_on_homepage" type="checkbox" defaultChecked={editingOpportunity?editingOpportunity.show_on_homepage!==false:true}/> Show in the homepage opportunity section</label>
        <label>Display order<input name="display_order" type="number" min="0" max="100000" step="1" defaultValue={editingOpportunity?.display_order??1000}/><small>Lower numbers appear earlier within a placement group. Featured listings appear before standard listings.</small></label>
      </div>

      <div className="form-wide verification-checklist">
        <span className="mono">VERIFICATION CHECKS / REQUIRED FOR PUBLICATION</span>
        <label><input name="verify_source" type="checkbox"/> Original source checked</label>
        <label><input name="verify_country" type="checkbox"/> Country eligibility checked</label>
        <label><input name="verify_pay" type="checkbox"/> Compensation and payment unit checked</label>
      </div>
      <label className="form-wide">Review evidence / notes (minimum 20 characters to record checks)<textarea name="evidence_notes" rows={3} placeholder="Describe what was checked and what source evidence supports the decision."/></label>
      <label>Publication state<select name="publication_status" defaultValue={editingOpportunity?.publication_status||'draft'}><option value="draft">Draft / hidden</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
      <div className="form-actions">
        <button className="button button-ink" disabled={saving}>{saving?'Saving…':editingOpportunity?'Save changes':'Add opportunity'} <Check size={15}/></button>
        <span>Published records appear in the opportunity index. Homepage and featured placement are controlled separately above.</span>
      </div>
    </form>}

    {activeSection==='opportunities'&&<div className="admin-job-list">
      {loading?<div className="loading-line">Loading opportunity records…</div>:rows.length?rows.map(item=>{
        const placement=placementFor(item);
        return <article className="admin-job-record" key={item.id}>
          <div className="admin-job-record-main">
            <span className="mono">{item.organisation} · {item.category}</span>
            <h3>{item.title}</h3>
            <div className="admin-job-record-meta">
              <span>{item.publication_status||'draft'}</span>
              <span>{item.verification_status}</span>
              <span>{item.is_featured?'Featured':'Standard'}</span>
              <span>{item.show_on_homepage===false?'Off homepage':'Homepage eligible'}</span>
            </div>
          </div>
          <div className="admin-job-placement-controls">
            <label>Homepage<select value={placement.show_on_homepage?'yes':'no'} onChange={e=>changePlacement(item,'show_on_homepage',e.target.value==='yes')}><option value="yes">Show</option><option value="no">Hide</option></select></label>
            <label>Feature<select value={placement.is_featured?'yes':'no'} onChange={e=>changePlacement(item,'is_featured',e.target.value==='yes')}><option value="no">Standard</option><option value="yes">Featured</option></select></label>
            <label>Order<input type="number" min="0" max="100000" step="1" value={placement.display_order} onChange={e=>changePlacement(item,'display_order',Number(e.target.value))}/></label>
            <div className="admin-job-actions">
              <button className="button button-line" type="button" onClick={()=>startEditOpportunity(item)}>Edit details</button>
              <button className="button button-ink" type="button" onClick={()=>savePlacement(item)}>Save placement</button>
              <button className="button button-line" type="button" disabled={item.publication_status==='archived'} onClick={()=>archiveOpportunity(item)}>Archive</button>
              <Link className="text-link" to={'/jobs/'+item.slug}>Preview <ArrowUpRight size={14}/></Link>
            </div>
          </div>
        </article>;
      }):<EmptyState title="No opportunity records yet." copy="Add a sourced opportunity, configure its placement and publish it when the mandatory source and eligibility checks are complete." action="Add an opportunity" href="/admin"/>}
    </div>}

    {activeSection==='inquiries'&&<div className="admin-inbox-list">
      <div className="admin-toolbar"><span className="mono">INBOUND PARTNERSHIPS & SUPPORT</span><button className="button button-line" onClick={loadRows}>Refresh inbox</button></div>
      {loading?<div className="loading-line">Loading enquiries…</div>:inquiries.length?inquiries.map(item=><article className="admin-inbox-card" key={item.id}>
        <div className="admin-inbox-heading"><div><span className="mono">{String(item.inquiry_type||'enquiry').replaceAll('_',' ').toUpperCase()} · {new Date(item.created_at).toLocaleString('en-GB')}</span><h3>{item.name}</h3><p>{item.email}{item.organisation?' · '+item.organisation:''}</p></div>
        <select aria-label={'Status for enquiry from '+item.name} className="admin-status-select" value={item.status} onChange={e=>updateInquiryStatus(item.id,e.target.value)}><option value="new">New</option><option value="in_review">In review</option><option value="responded">Responded</option><option value="closed">Closed</option></select></div>
        <p className="admin-inbox-message">{item.message}</p><a className="text-link" href={'mailto:'+encodeURIComponent(item.email)+'?subject='+encodeURIComponent('Opendora enquiry follow-up')}>Reply by email <ArrowUpRight size={14}/></a>
      </article>):<EmptyState title="No business enquiries yet." copy="New partnership, opportunity and support enquiries will appear here." action="Open the contact page" href="/contact"/>}
    </div>}

    {activeSection==='privacy'&&<div className="admin-inbox-list">
      <div className="admin-toolbar"><span className="mono">DATA RIGHTS / IDENTITY REVIEW REQUIRED</span><button className="button button-line" onClick={loadRows}>Refresh inbox</button></div>
      {loading?<div className="loading-line">Loading privacy requests…</div>:privacyRequests.length?privacyRequests.map(item=><article className="admin-inbox-card" key={item.id+'-'+item.status+'-'+(item.response_notes||'')}>
        <div className="admin-inbox-heading"><div><span className="mono">{String(item.request_type||'request').replaceAll('_',' ').toUpperCase()} · {new Date(item.created_at).toLocaleString('en-GB')}</span><h3>{item.requester_name}</h3><p>{item.email}</p></div></div>
        <p className="admin-inbox-message">{item.message}</p>
        <form className="admin-privacy-update" onSubmit={e=>updatePrivacyRequest(e,item.id)}>
          <label>Status<select className="admin-status-select" name="status" defaultValue={item.status}><option value="new">New</option><option value="in_review">In review</option><option value="completed">Completed</option><option value="declined">Declined</option></select></label>
          <label>Response / action notes<textarea name="response_notes" rows={2} maxLength={3000} defaultValue={item.response_notes||''} placeholder="Record identity verification and the action taken. Do not include passwords or sensitive identifiers."/></label>
          <label className="admin-identity-check"><input type="checkbox" name="identity_verified"/> Requester identity verified through a separate channel</label>
          <button className="button button-ink">Save request update <Check size={14}/></button>
        </form>
        <p className="form-small">Verify the requester’s identity before disclosing, correcting, exporting or deleting personal information.</p>
      </article>):<EmptyState title="No privacy requests yet." copy="User data-access, correction and deletion requests will appear here." action="View privacy notice" href="/privacy"/>}
    </div>}
  </div>;
}

function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [status,setStatus]=useState('Checking your confirmation link…');
  const queryError=new URLSearchParams(window.location.search).get('error_description');
  const hashError=new URLSearchParams(window.location.hash.replace(/^#/,'')).get('error_description');
  const requestedNext=new URLSearchParams(window.location.search).get('next');
  const nextPath=requestedNext && requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/saved';

  useEffect(() => {
    if (loading) return;
    if (user) {
      if(!requestedNext) void trackEvent('signup_completed','/auth/callback');
      setStatus('Your account is confirmed. Opening the requested secure page…');
      navigate(nextPath,{replace:true});
      return;
    }
    if (queryError||hashError) {
      setStatus('This confirmation link could not be completed. It may have expired or already been used. Return to sign in and request a new confirmation email.');
    } else {
      setStatus('No active session was created. Return to sign in after confirming your email. You can request a fresh confirmation link from the sign-up screen.');
    }
  },[user,loading,navigate,queryError,hashError,nextPath]);

  return <div className="page-wrap auth-callback-page">
    <PageIntro eyebrow="ACCOUNT / CONFIRMATION" title={<>One last<br/><em>step.</em></>} copy="Opendora is checking your secure account confirmation."/>
    <div className="workspace-gate" role="status" aria-live="polite">
      {loading?<div className="loading-line">Checking your confirmation…</div>:<Check size={34}/>}
      <h2>{loading?'Checking your link':user?'Confirmation received':'Confirmation not completed'}</h2>
      <p>{status}</p>
      {!loading&&!user&&<Link to="/join" className="button button-ink">Return to sign in <ArrowUpRight size={16}/></Link>}
    </div>
  </div>;
}

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode,setMode]=useState<'signin'|'signup'|'reset'>('signup');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [name,setName]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [confirmationPending,setConfirmationPending]=useState(false);
  const [confirmationEmail,setConfirmationEmail]=useState('');
  if (user) return <Navigate to="/saved" replace/>;

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setConfirmationPending(false);
    if (!supabase) { setMessage('Account access is not configured yet. Please try again later.'); return; }
    const normalizedEmail=email.trim().toLowerCase();
    const formData=new FormData(e.currentTarget);
    if(mode==='signup'&&(formData.get('privacy_consent')!=='on'||formData.get('terms_accepted')!=='on')) {
      setMessage('Please read and accept the Privacy Notice and Terms before creating an account.');
      return;
    }
    setBusy(true);
    try {
      if(mode==='reset') {
        const redirectTo=new URL('/auth/callback?next=%2Freset-password',window.location.origin).toString();
        const {error}=await supabase.auth.resetPasswordForEmail(normalizedEmail,{redirectTo});
        if(error)throw error;
        setMessage('If an account exists for this address, a password-reset link has been sent. Check your inbox and spam folder.');
      } else if(mode==='signup') {
        void trackEvent('signup_started','/join');
        const acceptedAt=new Date().toISOString();
        const {error,data}=await supabase.auth.signUp({
          email:normalizedEmail,
          password,
          options:{
            emailRedirectTo:getAuthRedirectUrl(window.location.origin),
            data:{
              full_name:name.trim(),
              privacy_notice_version:'opendora-privacy-2026-12-13-v1',
              privacy_consent_at:acceptedAt,
              terms_version:'opendora-terms-2026-12-13-v1',
              terms_accepted_at:acceptedAt,
            },
          },
        });
        if(error)throw error;
        if(data.session&&data.user) {
          void trackEvent('signup_completed','/auth/callback');
          const [profileResult,consentResult]=await Promise.all([
            supabase.from('profiles').select('id').eq('id',data.user.id).maybeSingle(),
            supabase.from('consent_records').select('consent_type').eq('user_id',data.user.id),
          ]);
          if(profileResult.error||!profileResult.data||consentResult.error||(consentResult.data||[]).length<2) {
            setMessage('Your account was created. The initial profile and consent records are being checked; contact support if your profile does not appear.');
          } else {
            setMessage('Account created and your profile plus two consent receipts are stored securely.');
          }
          navigate('/saved',{replace:true});
          return;
        }
        setConfirmationEmail(normalizedEmail);
        setConfirmationPending(true);
        setMessage('Your sign-up request was received. Check your inbox and spam folder for a confirmation link. Once confirmed, return here and sign in. Your profile and consent records are created by the secure signup trigger.');
      } else {
        const {data,error}=await supabase.auth.signInWithPassword({email:normalizedEmail,password});
        if(error)throw error;
        if(data.session)navigate('/saved',{replace:true});
      }
    } catch(error) {
      setMessage(error instanceof Error?error.message:'We could not complete that request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if(!supabase||!confirmationEmail)return;
    setBusy(true);
    setMessage('');
    try {
      const {error}=await supabase.auth.resend({
        type:'signup',
        email:confirmationEmail,
        options:{emailRedirectTo:getAuthRedirectUrl(window.location.origin)},
      });
      if(error)throw error;
      setMessage('A new confirmation request was sent. Check your inbox and spam folder.');
    } catch(error) {
      setMessage(error instanceof Error?error.message:'We could not resend the confirmation email. Please retry later.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-page">
    <div className="auth-copy"><Kicker>YOUR WORKSPACE / 08</Kicker>
      <h1>A clearer next<br/><em>move starts here.</em></h1>
      <p>Save opportunities, keep your eligibility information together and track your applications privately.</p>
      <div className="auth-benefits"><span><Check size={15}/> Your saved opportunities, across devices</span><span><Check size={15}/> A private eligibility passport</span><span><Check size={15}/> An application tracker you control</span></div>
    </div>
    <form className="auth-form" onSubmit={submit}>
      <span className="mono">{mode==='signup'?'CREATE YOUR ACCOUNT':mode==='reset'?'ACCOUNT RECOVERY':'WELCOME BACK'}</span>
      <h2>{mode==='signup'?'Join Opendora.':mode==='reset'?'Reset your password.':'Sign in.'}</h2>
      {mode==='signup'&&<label>Your name<input autoComplete="name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>}
      <label>Email address<input autoComplete="email" inputMode="email" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      {mode!=='reset'&&<label>Password<input autoComplete={mode==='signup'?'new-password':'current-password'} required type="password" minLength={10} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 10 characters"/></label>}
      {mode==='signup'&&<div className="consent-stack">
        <label><input type="checkbox" name="privacy_consent" required/> <span>I have read the <Link to="/privacy">Privacy Notice</Link> and consent to the use of my information to operate my Opendora account.</span></label>
        <label><input type="checkbox" name="terms_accepted" required/> <span>I agree to the <Link to="/terms">Terms of Use</Link>.</span></label>
        <p>Opendora's first version is intended for adults aged 18 or older. Do not submit national ID numbers, banking credentials or sensitive personal information.</p>
      </div>}
      <button className="button button-ink" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'} <ArrowUpRight size={16}/></button>
      {message&&<p className="form-message" role="status" aria-live="polite">{message}</p>}
      {confirmationPending&&<button type="button" className="switch-auth" disabled={busy} onClick={resendConfirmation}>Resend confirmation email</button>}
      {mode==='signin'&&<button type="button" className="switch-auth" onClick={()=>{setMode('reset');setMessage('');}}>Forgot your password?</button>}
      <button type="button" className="switch-auth" onClick={()=>{setMode(mode==='signup'?'signin':mode==='reset'?'signin':'signup');setMessage('');setConfirmationPending(false);}}>{mode==='signup'?'Already have an account? Sign in':mode==='reset'?'Back to sign in':'New to Opendora? Create an account'}</button>
      <p className="form-small">Account creation stores your profile and the accepted Privacy Notice and Terms versions. Use an email address you control and keep your password private.</p>
    </form>
  </div>;
}

function ResetPassword() {
  const { user, loading } = useAuth();
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const navigate=useNavigate();

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!supabase||!user){setMessage('Open the most recent password-reset email to continue.');return;}
    if(password.length<10){setMessage('Use at least 10 characters.');return;}
    if(password!==confirm){setMessage('The passwords do not match.');return;}
    setBusy(true);setMessage('');
    try {
      const {error}=await supabase.auth.updateUser({password});
      if(error)throw error;
      await supabase.auth.signOut({scope:'local'});
      setMessage('Your password has been updated. Sign in with your new password.');
      window.setTimeout(()=>navigate('/join',{replace:true}),900);
    } catch(error) {
      setMessage(error instanceof Error?error.message:'The password could not be updated. Request a new reset link and try again.');
    } finally {setBusy(false);}
  }

  return <div className="page-wrap auth-callback-page">
    <PageIntro eyebrow="ACCOUNT / RECOVERY" title={<>Choose a new<br/><em>password.</em></>} copy="Use a strong password you do not use on another website."/>
    {loading?<div className="loading-line">Checking your secure recovery session…</div>:!user?<div className="workspace-gate"><LockKeyhole size={34}/><h2>Recovery link required.</h2><p>Request a new password-reset email and open the newest link on this device.</p><Link to="/join" className="button button-ink">Return to account access <ArrowUpRight size={16}/></Link></div>:<form className="auth-form reset-password-form" onSubmit={submit}>
      <label>New password<input type="password" autoComplete="new-password" minLength={10} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 10 characters"/></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={10} required value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Enter it again"/></label>
      <button className="button button-ink" disabled={busy}>{busy?'Updating…':'Update password'} <Check size={15}/></button>
      {message&&<p className="form-message" role="status" aria-live="polite">{message}</p>}
    </form>}
  </div>;
}

function Contact() {
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [inquiryType,setInquiryType]=useState('partnership');
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!supabase){setStatus('The enquiry service is not connected yet. Do not submit personal or sensitive information until account and contact services are enabled.');return;}
    const form=e.currentTarget;
    const fd=new FormData(form);
    const isPrivacyRequest=inquiryType==='privacy_request';
    setBusy(true);
    setStatus('');
    try {
      const result=await supabase.functions.invoke('submit-contact',{body:{
        name:String(fd.get('name')||''),
        email:String(fd.get('email')||''),
        organisation:String(fd.get('organisation')||''),
        inquiry_type:inquiryType,
        request_type:String(fd.get('privacy_request_type')||'access'),
        message:String(fd.get('message')||''),
        website:String(fd.get('website')||''),
      }});
      if(result.error||!result.data?.accepted) {
        setStatus(result.data?.error||'Your request could not be submitted. Please retry.');
        return;
      }
      setStatus(isPrivacyRequest?'Your data-rights request has been received for identity review.':'Thanks. Your enquiry has been received.');
      form.reset();
    } catch {
      setStatus('The service could not be reached. Your request was not confirmed; please retry.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="page-wrap"><PageIntro eyebrow="PARTNERS & SUPPORT / 09" title={<>A clear route<br/><em>to the right team.</em></>} copy="Contact Opendora about partnerships, opportunity corrections or your personal-data rights. Share only the information needed to respond. You can also email wasiuzzaman87@gmail.com."/><form className="passport-form contact-form" onSubmit={submit}><div className="contact-honeypot" aria-hidden="true"><label>Leave this field empty<input name="website" autoComplete="off" tabIndex={-1}/></label></div><label>Your name<input name="name" required minLength={2} maxLength={120}/></label><label>Contact email<input name="email" required type="email" maxLength={254}/></label>{inquiryType!=='privacy_request'&&<label>Organisation<input name="organisation" maxLength={160}/></label>}<label>Request type<select name="type" value={inquiryType} onChange={e=>setInquiryType(e.target.value)}><option value="partnership">Partnership</option><option value="opportunity">Submit or correct an opportunity</option><option value="research">Research / intelligence</option><option value="privacy_request">Personal data / privacy request</option><option value="other">Other</option></select></label>{inquiryType==='privacy_request'&&<label>What would you like to do?<select name="privacy_request_type"><option value="access">Access a copy of my data</option><option value="portability">Receive my data in a portable format</option><option value="correction">Correct or update my data</option><option value="withdraw_consent">Withdraw consent / object to processing</option><option value="deletion">Request deletion of my data</option></select></label>}<label className="form-wide">How can we help?<textarea name="message" required minLength={20} maxLength={3000} rows={5}/></label><div className="form-actions"><button className="button button-ink" disabled={busy}>{busy?'Sending…':'Send request'} <ArrowUpRight size={16}/></button>{status&&<span>{status}</span>}</div><p className="form-small form-wide">For privacy requests, we may need to verify your identity before acting. Never include passwords, national ID numbers, payment credentials, health information or other sensitive data in the message.</p></form></div>;
}
function EmptyState({ title, copy, action, href }: { title:string; copy:string; action:string; href:string }) {
  return <div className="empty-state"><div className="empty-mark">OP<span>.</span></div><h2>{title}</h2><p>{copy}</p><Link to={href} className="button button-line">{action} <ArrowUpRight size={15}/></Link></div>;
}

function Privacy() {
  return <div className="page-wrap"><PageIntro eyebrow="POLICY / 10" title={<>Your information<br/><em>stays yours.</em></>} copy="This Privacy Notice explains what Opendora collects, why it is used, how service providers handle it and how to exercise your data rights. It is a first-version notice and remains subject to legal and operational review."/><div className="legal-meta"><span className="mono">DRAFT VERSION 1.0 · 13 DECEMBER 2026</span><span className="mono">BANGLADESH-FIRST SERVICE</span></div><div className="legal-copy">
    <div className="policy-draft">FIRST-VERSION NOTICE · The operator and privacy contact are identified below. Complete legal review, cross-border transfer assessment, retention schedule and security testing before accepting real user data.</div>
    <h2>1. Who is responsible</h2><p>Opendora is operated personally by <strong>Wasi Uz Zaman</strong> from <strong>Dhaka, Bangladesh</strong>, and is not identified here as a registered company. This is a city-and-country contact location, not a published street or registered-office address. For privacy questions or to exercise a data right, contact <a href="mailto:wasiuzzaman87@gmail.com">wasiuzzaman87@gmail.com</a>.</p>
    <h2>2. Information we collect</h2><p>When account services are enabled, Opendora may process your name, email address, country of residence, languages, skills, experience level, work preferences, saved opportunities and application-tracker stages. When you contact us, we process your name, contact email, organisation (where relevant), request type and message. We also keep a record of the Privacy Notice and Terms versions accepted when an account is created.</p><p>To understand whether the service is working, Opendora records limited usage events such as page views, opportunity views, application-link clicks, account-registration starts and completed assessments. These event records contain the page path, event type, timestamp and a one-way hash of the network address for short-window abuse controls. Raw network addresses are not stored in the analytics table, and event records are not intended to contain names, email addresses or application notes.</p><p>Opendora does not need your national identity number, passport number, bank login, payment-card credentials, health details, biometric information or other sensitive personal data to provide its first-version service. Do not submit those details.</p>
    <h2>3. Why we use it</h2><p>We use account information to create and secure your account, remember preferences, save opportunities, maintain your application tracker, respond to support and partner enquiries, investigate listing corrections, process data-rights requests, protect the service and keep required processing records. We do not sell personal application histories. We do not submit job applications or share your eligibility passport with employers on your behalf.</p>
    <h2>4. Consent and your choices</h2><p>Account creation requires an affirmative acceptance of the Privacy Notice and Terms. The version and acceptance timestamp are recorded. You may withdraw consent or object to processing by sending a request through <Link to="/contact">Contact Opendora</Link>. Withdrawal does not make earlier lawful processing retrospectively unlawful, and some records may need to be retained where a legal obligation applies.</p>
    <h2>5. Who may process information</h2><p>Opendora uses Vercel for website hosting and delivery, and Supabase for authentication and database services. The production Supabase database is configured in Singapore. Vercel may process and deliver website data through infrastructure in multiple locations. This means information submitted from Bangladesh may be processed or stored outside Bangladesh. Applicable provider data-processing terms, sub-processors, transfer safeguards and the legal basis for any cross-border processing must be reviewed before real personal information is accepted. Employer and platform websites linked from Opendora operate under their own privacy notices.</p>
    <h2>6. How long we keep it</h2><p>Account information is intended to be retained while your account is active and for a limited period after closure where needed to complete a request, resolve a dispute, prevent abuse or meet legal obligations. Processing records will be maintained for the period required by applicable law, including the statutory recordkeeping requirement where it applies. Opendora will not retain personal information longer than is necessary for the stated purpose or legal obligation. The operational retention schedule must be approved before launch.</p>
    <h2>7. Your data rights</h2><p>Subject to applicable law and verification where required, you may request access to your personal information, a copy in a usable format, correction of inaccurate or incomplete information, withdrawal of consent or objection to processing, and deletion where the legal conditions for deletion are met. Signed-in account holders can permanently delete their account and linked profile data from the Eligibility Passport. This removes saved opportunities, application-tracker rows, consent records, previous privacy requests and contact enquiries associated with the account email. A minimal anonymised deletion audit record is retained; provider security logs and backups follow their retention schedules. For access, portability, correction, consent withdrawal or other privacy requests, use <Link to="/contact">the privacy request form</Link>. We may ask for proportionate information to confirm that a request comes from you, and we will explain any lawful limitation.</p>
    <h2>8. Security and incidents</h2><p>Opendora is designed to use account-level access controls, row-level database security and encrypted infrastructure connections. No online service can promise absolute security. We will investigate suspected incidents, take steps to contain and remediate them, and make any notifications required by applicable law and the rules then in force. Security controls and backup deletion procedures must be tested before real personal information is accepted.</p>
    <h2>9. Children</h2><p>The first version is intended for adults aged 18 or older. We do not knowingly invite children to create accounts. A parent or lawful representative may contact us if they believe a child has submitted personal information.</p>
    <h2>10. Changes and complaints</h2><p>We may update this notice when the service, providers or legal requirements change. The current version and effective date will be shown here. You may contact the operator at <a href="mailto:wasiuzzaman87@gmail.com">wasiuzzaman87@gmail.com</a> and may exercise any complaint rights available under applicable law.</p>
    <div className="policy-draft">LEGAL REVIEW REQUIRED · This first-version notice is not a legal opinion. Before launch, complete a Bangladesh-focused privacy review, assess international transfers, approve the retention schedule, verify security and backup-deletion procedures, and confirm provider contracts and incident-response responsibilities.</div>
  </div></div>;
}
function Terms() {
  return <div className="page-wrap"><PageIntro eyebrow="POLICY / 11" title={<>Clear terms.<br/><em>Honest limits.</em></>} copy="These first-version terms describe Opendora, the limits of opportunity information and the responsibilities of visitors. They remain subject to legal review before being treated as final."/><div className="legal-meta"><span className="mono">DRAFT VERSION 1.0 · 13 DECEMBER 2026</span><span className="mono">FIRST-VERSION SERVICE</span></div><div className="legal-copy">
    <div className="policy-draft">FIRST-VERSION TERMS · The operator and contact details are provided below. Governing law, dispute process and final liability wording require legal review before these terms are treated as binding.</div>
    <h2>1. What Opendora provides</h2><p>Opendora is an information and discovery service for AI-related work. It organises opportunity records, eligibility notes, working conditions and practical briefings, and may link to original employer, client or contributor-platform pages. It is not the employer or project owner.</p>
    <h2>2. Opportunity information and verification</h2><p>Each opportunity may display a verification status and the date it was last checked. “Verified” means the source and stated key conditions were reviewed against the original source at the time recorded. “Needs rechecking” means one or more material details remain incomplete or may have changed. “Unconfirmed” means the record has not completed the review process. A status is not a guarantee that an application is open, that work will be offered or that a platform will accept you.</p><p>Employers and platforms control their openings, country restrictions, assessments, rates, payment methods, availability and application decisions. Those details may change without notice. Always read the original source and confirm all terms before applying or providing information.</p>
    <h2>3. No employment, income or payment guarantee</h2><p>Opendora does not guarantee recruitment, account approval, access to tasks, a minimum amount of work, compensation, payment timing or earnings. It is not an employer, recruitment agency, staffing firm, payroll provider, payment intermediary or legal adviser. Any contract for work is between you and the relevant employer or platform.</p>
    <h2>4. No fee to apply through Opendora</h2><p>Opendora does not charge visitors to view listings or to follow an original application link. A third-party employer or platform may have its own fees, checks or payment arrangements; check those independently. Do not pay a person claiming to guarantee a job or platform acceptance through Opendora.</p>
    <h2>5. Your account and information</h2><p>You must provide accurate account information, keep your sign-in details confidential and use only your own account. You must be at least 18 years old to use the first-version account service. You can permanently delete your account from the Eligibility Passport; linked profile, saved-opportunity, application-tracker, consent and associated contact records are removed, subject to the minimal anonymised audit record and provider backup or security-log retention described in the Privacy Notice. Do not submit another person's personal information without authority, or upload confidential, unlawful or sensitive information.</p>
    <h2>6. Fair and lawful use</h2><p>Do not interfere with the service, attempt to access another person's workspace, bypass security controls, submit misleading listings, misuse contact forms, or copy confidential or copyrighted material without permission. You remain responsible for complying with the terms of the employer or platform to which you apply.</p>
    <h2>7. External websites</h2><p>Links to third-party websites are provided for convenience and source verification. Opendora does not control those websites, their content, privacy practices, security, hiring decisions or payment processes. Their own terms apply when you use them.</p>
    <h2>8. Corrections and service changes</h2><p>We may correct, remove, archive or update an opportunity where its source changes, its information cannot be verified, or it no longer meets the publication criteria. We may modify or suspend features to protect users, data or service reliability.</p>
    <h2>9. Operator, contact and governing law</h2><p>Opendora is operated personally by <strong>Wasi Uz Zaman</strong> from <strong>Dhaka, Bangladesh</strong>, and is not identified here as a registered company. This is a city-and-country contact location, not a published street or registered-office address. For support, corrections or privacy requests, email <a href="mailto:wasiuzzaman87@gmail.com">wasiuzzaman87@gmail.com</a> or use <Link to="/contact">Opendora's contact page</Link>. The governing-law clause, dispute process and final liability provisions require review by a Bangladesh-qualified lawyer before these terms are treated as binding.</p>
    <div className="policy-draft">LEGAL REVIEW REQUIRED · This is a first-version working draft, not a legal opinion. Obtain a Bangladesh-focused review of governing law, consumer-facing terms, limitation of liability and dispute handling before public launch.</div>
  </div></div>;
}
function NotFound() {
  return <div className="page-wrap"><PageIntro eyebrow="404 / NOT HERE" title={<>This page<br/><em>has moved.</em></>} copy="Return to Opendora and continue exploring."/><Link to="/" className="button button-ink">Back home <ArrowUpRight size={16}/></Link></div>;
}

function Footer() {
  const { user, signOut } = useAuth();
  return <footer className="site-footer"><div className="footer-main section-pad"><div className="footer-brand"><Link to="/" className="brand footer-logo"><span className="brand-mark"><img src="/brand/upscaled_max_4x.png" alt="Opendora" /></span><span className="brand-word">OPENDORA</span></Link><p>A clearer way to navigate AI work. Discover opportunities with their sources, eligibility and terms in view.</p><span className="mono footer-location">BANGLADESH FIRST · BUILT FOR GLOBAL OPPORTUNITY</span></div><div className="footer-col"><span className="mono">OPENDORA</span><Link to="/jobs">Opportunities</Link><Link to="/explore">Explore</Link><Link to="/intelligence">Intelligence</Link><Link to="/saved">Your workspace</Link></div><div className="footer-col"><span className="mono">YOUR ACCOUNT</span><Link to="/passport">Eligibility passport</Link><Link to="/assessments">Assessments</Link>{user?<button onClick={signOut}>Sign out <LogOut size={13}/></button>:<Link to="/join">Join Opendora</Link>}<Link to="/trust">Trust & verification</Link><Link to="/contact">For partners</Link></div><div className="footer-note"><span className="mono">A NOTE ON TRUST</span><p>We do not guarantee work, acceptance or earnings. Always confirm terms on the original employer or platform source.</p></div></div><div className="footer-bottom section-pad"><span>© {new Date().getFullYear()} OPENDORA</span><span>DISCOVER / UNDERSTAND / APPLY / TRACK</span><span><Link to="/privacy">PRIVACY</Link> · <Link to="/terms">TERMS</Link> · <Link to="/contact">CONTACT</Link></span></div></footer>;
}

export default App;
