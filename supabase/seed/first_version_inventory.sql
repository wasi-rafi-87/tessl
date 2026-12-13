-- Opendora first-version seed inventory.
-- The three specific roles/projects are listed as "Needs rechecking": official country/source
-- requirements were checked on 13 Dec 2026, but live intake is not guaranteed by the source page.
-- Welo is a talent network, not an active job opening.

insert into public.opportunities (
  slug,title,organisation,category,work_type,arrangement,summary,description,region,
  eligible_countries,skills,compensation_min,compensation_max,currency,payment_unit,
  source_url,application_url,verification_status,publication_status,last_verified_at,published_at
) values
(
  'crowdgen-poliwag-bengali-bangladesh',
  'Project Poliwag – Bengali Transcription Specialist',
  'CrowdGen by Appen',
  'Language & localisation',
  'Project-based',
  'Remote',
  'Transcribe Bengali-Bangladesh audio with exact wording, timestamps, speaker labels and non-speech markers.',
  'Country-specific CrowdGen project for contributors currently resident in Bangladesh. The project page states USD 24.50 per audio hour. This is the duration of accepted audio, not the contributor’s elapsed working hour. Tasks include verbatim transcription with hesitations, repetitions, incomplete speech, timestamps, speaker changes and non-speech sounds. The page lists Bengali fluency and accurate spelling, prior transcription/audio-data experience, English reading comprehension, a PC/laptop/iPad and reliable internet as requirements. Check the original project page and your CrowdGen account for current intake, qualification availability, task volume and location-specific payout methods before applying.',
  'Bangladesh (must currently reside in Bangladesh)',
  array['Bangladesh'],
  array['Bengali transcription','Accurate Bengali spelling','Audio annotation','Timestamping','Speaker identification','English reading comprehension'],
  24.50,24.50,'USD','Per audio hour of accepted recording; not per hour worked',
  'https://crowdgen.com/poliwag-bn-bd/','https://crowdgen.com/poliwag-bn-bd/',
  'needs_recheck','published','2026-12-13T00:00:00Z','2026-12-13T00:00:00Z'
),
(
  'lilt-ai-training-contributor-bengali-bangladesh',
  'AI Training Contributor – Bengali (Bangladesh)',
  'LILT',
  'AI evaluation & RLHF',
  'Contract',
  'Remote',
  'Review and improve AI-generated text and multimedia using native Bengali judgement and strong English.',
  'LILT lists this contract contributor opportunity for Bangladesh (remote). Work may include evaluating prompts and model outputs, reviewing/correcting text, analysing multimedia, voice recordings and structured annotations. The listing asks for native fluency in Bengali, strong English, consistent guideline-following and attention to detail; previous AI-review or annotation experience is preferred. It notes that task availability fluctuates and that many assignments require at least 2 hours per day or 10 hours per week. No numeric rate is published on the listing; confirm the project-specific rate, schedule, contract terms and current intake before accepting.',
  'Bangladesh (remote; exact project availability varies)',
  array['Bangladesh'],
  array['Native Bengali','Professional English','AI response evaluation','Text review','Multimedia annotation','Quality assurance'],
  null,null,null,'Rate not stated on source; request project-specific terms',
  'https://jobs.ashbyhq.com/lilt-production/39468a5c-f1c3-4423-8272-de9e9cc1f2ab?departmentId=156e4322-f88d-4973-beb8-a8d6799f0926',
  'https://jobs.ashbyhq.com/lilt-production/39468a5c-f1c3-4423-8272-de9e9cc1f2ab?departmentId=156e4322-f88d-4973-beb8-a8d6799f0926',
  'needs_recheck','published','2026-12-13T00:00:00Z','2026-12-13T00:00:00Z'
),
(
  'lilt-bengali-subject-matter-expert-remote',
  'Subject Matter Expert – Quantitative, Scientific or Corporate Domains (Bengali)',
  'LILT',
  'Expert projects',
  'Contract',
  'Remote',
  'Bengali-language AI benchmarking and response-review work for experienced domain specialists.',
  'LILT lists Bangladesh (remote) and India (remote) as locations. It seeks native-level Bengali and professional English plus 5+ years of demonstrable experience in a relevant domain. Areas listed include quantitative/technical work (software engineering, mathematics, robotics), scientific/regulatory domains (healthcare, natural sciences, manufacturing) and corporate/creative work (finance, media/content and office/white-collar workflows). Assignments may involve scenario design, evaluation-rubric adaptation and factual/operational review of AI- and human-generated responses. The listing describes a specialised SME profile and references sandbox/code-verification capability; confirm the applicable domain requirements, project availability and rate directly with LILT. No numeric rate is stated on the source.',
  'Bangladesh and India (remote; location-specific onboarding)',
  array['Bangladesh','India'],
  array['Native Bengali','Professional English','5+ years relevant domain experience','AI benchmarking','Rubric design','Subject-matter review','Sandbox/code verification where required'],
  null,null,null,'Rate not stated on source; confirm before accepting a project',
  'https://jobs.ashbyhq.com/lilt-production/07ad59fe-bbdd-451d-8b51-754fb274c036',
  'https://jobs.ashbyhq.com/lilt-production/07ad59fe-bbdd-451d-8b51-754fb274c036',
  'needs_recheck','published','2026-12-13T00:00:00Z','2026-12-13T00:00:00Z'
),
(
  'welo-data-ai-trainers-network-bengali',
  'AI Trainers Network – Bengali (Talent Pool)',
  'Welo Data (Welocalize)',
  'Language & localisation',
  'Freelance talent network (not an active vacancy)',
  'Remote',
  'Join Welo Data’s Bengali contributor network for possible future annotation, evaluation and prompt-creation projects.',
  'This is explicitly a general contributor-network application, not an active job opening. The source states that applicants may be based in Bangladesh or India, should have native or near-native Bengali and English proficiency, and may be contacted when a project matches their profile. Potential work includes text/image/audio annotation, search or chatbot evaluation, prompt creation and cultural-language review. Project scope, compensation, timing and availability are supplied only when a specific project is offered; registration does not guarantee work.',
  'Bangladesh and India (talent-network registration)',
  array['Bangladesh','India'],
  array['Native or near-native Bengali','English proficiency','Text and audio annotation','AI response evaluation','Prompt creation','Cultural localisation'],
  null,null,null,'Not stated; project terms and pay are provided only if matched to a project',
  'https://jobs.lever.co/weloglobal/622bd924-7c24-42dc-9f31-8a4c54d84138',
  'https://jobs.lever.co/weloglobal/622bd924-7c24-42dc-9f31-8a4c54d84138',
  'needs_recheck','published','2026-12-13T00:00:00Z','2026-12-13T00:00:00Z'
)
on conflict (slug) do update set
  title=excluded.title,organisation=excluded.organisation,category=excluded.category,
  work_type=excluded.work_type,arrangement=excluded.arrangement,summary=excluded.summary,
  description=excluded.description,region=excluded.region,eligible_countries=excluded.eligible_countries,
  skills=excluded.skills,compensation_min=excluded.compensation_min,compensation_max=excluded.compensation_max,
  currency=excluded.currency,payment_unit=excluded.payment_unit,source_url=excluded.source_url,
  application_url=excluded.application_url,verification_status=excluded.verification_status,
  publication_status=excluded.publication_status,last_verified_at=excluded.last_verified_at,published_at=excluded.published_at,updated_at=now();

-- Preserve an evidence record for each first-release listing. Compensation remains
-- unchecked where the source does not disclose a numeric rate or a complete payment unit.
insert into public.verification_events (opportunity_id,reviewer_id,result,checks,evidence_notes,evidence_url)
select id,null,'needs_recheck',
       '{"source":true,"country_eligibility":true,"compensation":false}'::jsonb,
       'Official source and stated country conditions reviewed for the first release. Current intake, task access, and/or complete compensation terms require a final recheck with the provider.',
       source_url
from public.opportunities
where slug in (
  'crowdgen-poliwag-bengali-bangladesh',
  'lilt-ai-training-contributor-bengali-bangladesh',
  'lilt-bengali-subject-matter-expert-remote',
  'welo-data-ai-trainers-network-bengali'
)
and not exists (
  select 1 from public.verification_events e
  where e.opportunity_id = opportunities.id
    and e.result = 'needs_recheck'
    and e.evidence_notes like 'Official source and stated country conditions reviewed for the first release%'
);
