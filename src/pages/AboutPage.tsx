import { useState } from 'react';
import { ArrowRight, Compass, Layers, PlayCircle } from 'lucide-react';
import { PageRoute } from '../types';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

const METHODOLOGY_STEPS = [
  {
    number: '01.',
    title: 'Assess Your Existing Strengths',
    body: 'Instead of forcing every learner through the same generic syllabus, Career Compass records the technical, creative, and communication skills you already have.',
  },
  {
    number: '02.',
    title: 'Pinpoint Exact Industry Skill Gaps',
    body: 'We benchmark your profile against 12 tech and non-tech roles so you can see clearly which core competencies are covered and which ones need focus next.',
  },
  {
    number: '03.',
    title: 'Learn via Free Docs & YouTube Lectures',
    body: 'Every career field pairs authoritative written documentation with curated YouTube video lectures right below each field — zero paywall required to start.',
  },
];

const TEAM_MEMBERS = [
  {
    name: 'Ayesha Siddiqui',
    role: 'Curriculum Director · AI & Software',
    bio: 'Former staff machine learning engineer focused on bridging university coursework with production engineering.',
  },
  {
    name: 'Zainab Tariq',
    role: 'Design & Creative Tracks Lead',
    bio: 'Product design mentor who has reviewed over 400 junior UX and branding portfolios.',
  },
  {
    name: 'Hamza Raza',
    role: 'Career Strategy & Operations',
    bio: 'Leads non-tech career benchmarks across Digital Marketing, Project Management, HR, and B2B Sales.',
  },
];

export default function AboutPage({ onNavigate }: AboutPageProps) {
  const [studioImgFailed, setStudioImgFailed] = useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      {/* Split Editorial Intro */}
      <section className="grid items-stretch gap-8 rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 p-6 sm:p-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 lg:col-span-6">
          <div>
            <p className="text-sm font-medium text-blue-700">
              About Career Compass · Our Mission &amp; Curriculum
            </p>
            <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Clear career direction shouldn’t be locked behind guesswork.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Career Compass helps students, graduates, and career switchers turn vague career
              goals into structured, step-by-step roadmaps. We pair transparent skill-gap diagnostics
              with verified free documentation and field-aligned YouTube video lectures.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700"
            >
              Explore Career Paths
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="rounded-lg border border-blue-200 bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 whitespace-nowrap hover:bg-blue-50"
            >
              Contact Our Team
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-blue-100 bg-white lg:col-span-6">
          {studioImgFailed ? (
            <div className="flex h-full min-h-[240px] flex-col justify-center bg-blue-50 p-8 text-blue-950">
              <Compass className="h-8 w-8 text-blue-600" />
              <p className="mt-3 font-display text-xl font-bold">Built for Clarity</p>
              <p className="mt-1 text-sm text-slate-600">
                Practical roadmaps vetted by working engineers, designers, and hiring managers.
              </p>
            </div>
          ) : (
            <img
              src="/src/assets/images/about_mentorship_studio_1796283429095.jpg"
              alt="Career mentors reviewing a student portfolio at a sunlit oak conference table"
              referrerPolicy="no-referrer"
              onError={() => setStudioImgFailed(true)}
              className="h-64 w-full object-cover lg:h-full"
            />
          )}
        </div>
      </section>

      {/* Tabular Proof Strip */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-3xl font-extrabold text-blue-700 tabular-nums">12</p>
          <p className="mt-1 text-sm font-medium text-slate-600">Tech &amp; Non-Tech Careers</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-3xl font-extrabold text-blue-700 tabular-nums">84</p>
          <p className="mt-1 text-sm font-medium text-slate-600">Mapped Industry Skills</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-3xl font-extrabold text-blue-700 tabular-nums">120+</p>
          <p className="mt-1 text-sm font-medium text-slate-600">Free Docs &amp; YouTube Lectures</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-3xl font-extrabold text-blue-700 tabular-nums">2–4h</p>
          <p className="mt-1 text-sm font-medium text-slate-600">Payment Verification Window</p>
        </div>
      </section>

      {/* 3-Step Methodology */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            How Career Compass Works
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            A calm, repeatable workflow designed to eliminate tutorial paralysis.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {METHODOLOGY_STEPS.map((step, i) => {
            const Icon = i === 0 ? Compass : i === 1 ? Layers : PlayCircle;
            return (
              <div
                key={step.number}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <Icon className="h-6 w-6 text-blue-600" />
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                  {step.number} {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curriculum & Mentorship Team */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Curriculum Advisors &amp; Mentors
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Every skill checklist, free resource, and lecture recommendation is reviewed periodically
          for current hiring standards.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="rounded-xl border border-blue-100 bg-blue-50/35 p-5"
            >
              <h3 className="font-display text-base font-bold text-slate-900">{member.name}</h3>
              <p className="mt-0.5 text-xs font-semibold text-blue-700">{member.role}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
