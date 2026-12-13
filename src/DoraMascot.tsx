import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

type GuideNote = {
  title: string;
  body: string;
  action: string;
  href: string;
};

function noteForPath(pathname: string): GuideNote {
  if (/^\/jobs\/[^/]+/.test(pathname)) {
    return {
      title: 'Read the small print.',
      body: 'Check the original source, eligible country, payment unit and task conditions before you invest your time.',
      action: 'Back to opportunities',
      href: '/jobs',
    };
  }

  if (pathname.startsWith('/jobs')) {
    return {
      title: 'Find the right signal.',
      body: 'Start with country eligibility, work type and the original listing. A headline rate is only part of the picture.',
      action: 'How Opendora checks listings',
      href: '/trust',
    };
  }

  if (pathname.startsWith('/explore')) {
    return {
      title: 'Choose a direction.',
      body: 'Compare the kind of work, the skills it uses and the way each project is actually offered.',
      action: 'Explore opportunities',
      href: '/jobs',
    };
  }

  if (pathname.startsWith('/intelligence')) {
    return {
      title: 'A little context goes far.',
      body: 'Use the briefings to understand assessments, payment terms and project conditions before applying.',
      action: 'Explore opportunities',
      href: '/jobs',
    };
  }

  if (pathname.startsWith('/saved')) {
    return {
      title: 'Keep your next move clear.',
      body: 'Save the options worth revisiting, then use your tracker to decide what deserves attention next.',
      action: 'Review your eligibility',
      href: '/passport',
    };
  }

  if (pathname.startsWith('/passport')) {
    return {
      title: 'Make your fit easier to read.',
      body: 'Accurate country, language and skill details make it easier to judge whether an opportunity is realistic.',
      action: 'Browse opportunities',
      href: '/jobs',
    };
  }

  if (pathname.startsWith('/trust')) {
    return {
      title: 'Follow the source.',
      body: 'Look for the original listing, its verification label and the date its key details were last checked.',
      action: 'Browse opportunities',
      href: '/jobs',
    };
  }

  if (pathname.startsWith('/contact')) {
    return {
      title: 'Keep it simple and safe.',
      body: 'Share only what the team needs to respond. Never send passwords, identity numbers or payment credentials.',
      action: 'Read the trust notes',
      href: '/trust',
    };
  }

  return {
    title: 'Let’s find your signal.',
    body: 'Discover AI-work opportunities, then check eligibility and payment conditions before taking the next step.',
    action: 'Explore opportunities',
    href: '/jobs',
  };
}

export default function DoraMascot() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const note = noteForPath(pathname);

  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    let lastScrollY = window.scrollY;
    let resetTimer: number | undefined;

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer || event.pointerType === 'touch') return;
      const rect = trigger.getBoundingClientRect();
      const horizontal = (event.clientX - (rect.left + rect.width / 2)) / Math.max(window.innerWidth / 2, 1);
      const vertical = (event.clientY - (rect.top + rect.height / 2)) / Math.max(window.innerHeight / 2, 1);
      const clamp = (value: number) => Math.max(-1, Math.min(1, value));
      trigger.style.setProperty('--dora-look-x', `${clamp(horizontal) * 2.2}px`);
      trigger.style.setProperty('--dora-look-y', `${clamp(vertical) * 1.6}px`);
      trigger.style.setProperty('--dora-look-turn', `${clamp(horizontal) * 3}deg`);
    };

    const onScroll = () => {
      const nextScrollY = window.scrollY;
      const direction = nextScrollY > lastScrollY ? 1 : nextScrollY < lastScrollY ? -1 : 0;
      lastScrollY = nextScrollY;
      if (!direction || reducedMotion) return;

      trigger.style.setProperty('--dora-scroll-lift', direction > 0 ? '-3px' : '2px');
      trigger.style.setProperty('--dora-scroll-tilt', `${direction * 2.5}deg`);
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        trigger.style.setProperty('--dora-scroll-lift', '0px');
        trigger.style.setProperty('--dora-scroll-tilt', '0deg');
      }, 260);
    };

    if (!reducedMotion) {
      if (finePointer) window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      if (resetTimer !== undefined) window.clearTimeout(resetTimer);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsidePress);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePress);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  if (['/join', '/auth/callback', '/admin', '/privacy', '/terms'].includes(pathname)) {
    return null;
  }

  return (
    <div className="dora-companion" ref={containerRef} data-open={open}>
      {open && (
        <section className="dora-panel" id={panelId} aria-label="Dora's guide" aria-live="polite">
          <div className="dora-panel-top">
            <span className="dora-panel-kicker">DORA / YOUR FIELD GUIDE</span>
            <button className="dora-panel-close" type="button" onClick={() => setOpen(false)} aria-label="Close Dora's guide">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <h2>{note.title}</h2>
          <p>{note.body}</p>
          <Link className="dora-panel-link" to={note.href} onClick={() => setOpen(false)}>
            {note.action}<span aria-hidden="true">↗</span>
          </Link>
        </section>
      )}

      <button
        ref={triggerRef}
        className="dora-trigger"
        type="button"
        aria-label={open ? 'Close Dora guide' : 'Open Dora guide'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="dora-nameplate" aria-hidden="true">DORA</span>
        <svg className="dora-avatar" viewBox="0 0 88 88" role="img" aria-label="Dora, Opendora’s geometric red guide">
          <defs>
            <linearGradient id="dora-red-face" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff708b" />
              <stop offset=".48" stopColor="#ff1744" />
              <stop offset="1" stopColor="#b8002b" />
            </linearGradient>
            <linearGradient id="dora-red-side" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ef1743" />
              <stop offset="1" stopColor="#8f092a" />
            </linearGradient>
          </defs>
          <g className="dora-orbit" fill="none" stroke="#18191a" strokeOpacity=".25">
            <ellipse cx="44" cy="44" rx="37" ry="16" transform="rotate(-29 44 44)" />
            <ellipse cx="44" cy="44" rx="34" ry="23" transform="rotate(57 44 44)" />
          </g>
          <g className="dora-character">
            <path d="M43.5 7 68 21 74 49 47 77 16 62 10 32 25 12Z" fill="url(#dora-red-face)" stroke="#18191a" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M43.5 7 68 21 46 33 25 12Z" fill="#ff8ca0" fillOpacity=".72" />
            <path d="M10 32 46 33 47 77 16 62Z" fill="#d80b37" fillOpacity=".75" />
            <path d="M68 21 74 49 47 77 46 33Z" fill="url(#dora-red-side)" />
            <path d="M25 12 43.5 7 43 1" fill="none" stroke="#18191a" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M19 57 34 65" stroke="#ffb0bf" strokeOpacity=".65" strokeWidth="1.2" strokeLinecap="round" />
            <g className="dora-eyes">
              <ellipse cx="32" cy="40" rx="5.5" ry="7" fill="#f1eee7" />
              <ellipse cx="53" cy="40" rx="5.5" ry="7" fill="#f1eee7" />
              <circle className="dora-pupil" cx="33" cy="40" r="2.5" fill="#18191a" />
              <circle className="dora-pupil" cx="54" cy="40" r="2.5" fill="#18191a" />
              <circle cx="33.8" cy="39" r=".8" fill="#fff" />
              <circle cx="54.8" cy="39" r=".8" fill="#fff" />
            </g>
            <path d="M38 54 44 57 50 53" fill="none" stroke="#18191a" strokeOpacity=".58" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M44 7 44 1" stroke="#18191a" strokeOpacity=".4" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <circle cx="71" cy="15" r="2.5" fill="#ff1744" />
          <circle cx="14" cy="69" r="1.8" fill="#18191a" fillOpacity=".55" />
        </svg>
        <span className="dora-signal" aria-hidden="true" />
      </button>
    </div>
  );
}
