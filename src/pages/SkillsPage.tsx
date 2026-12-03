import { useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { CareerField, PageRoute } from '../types';

interface SkillsPageProps {
  careers: CareerField[];
  userSkills: string[];
  selectedCareerId: string | null;
  onAddSkill: (skill: string) => Promise<string | null>;
  onRemoveSkill: (skill: string) => Promise<string | null>;
  onNavigate: (page: PageRoute) => void;
}

export default function SkillsPage({
  careers,
  userSkills,
  selectedCareerId,
  onAddSkill,
  onRemoveSkill,
  onNavigate,
}: SkillsPageProps) {
  const [skillInput, setSkillInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCareer = careers.find((c) => c.id === selectedCareerId) ?? null;

  if (!selectedCareer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Select a career path first
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Choose the career you want to pursue on Step 01 before adding your existing skills.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('careers')}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Go to Profile &amp; Career
          </button>
        </div>
      </div>
    );
  }

  const handleAdd = async (skill: string) => {
    const cleaned = skill.trim();
    if (!cleaned) return;

    if (userSkills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setErrorMsg('You already added that skill.');
      return;
    }

    setErrorMsg('');
    setSkillInput('');
    const err = await onAddSkill(cleaned);
    if (err) setErrorMsg(err);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleAdd(skillInput);
  };

  const handleRemove = async (skill: string) => {
    setErrorMsg('');
    const err = await onRemoveSkill(skill);
    if (err) setErrorMsg(err);
  };

  const suggestedForCareer = selectedCareer.skills
    .map((s) => s.skillName)
    .filter((name) => !userSkills.some((u) => u.toLowerCase() === name.toLowerCase()));

  const crossCareerSkills = Array.from(
    new Set(
      careers.flatMap((c) => c.skills.map((s) => s.skillName))
    )
  ).filter(
    (name) =>
      !suggestedForCareer.includes(name) &&
      !userSkills.some((u) => u.toLowerCase() === name.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-100 pb-5">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Step 02 · Existing Skills for {selectedCareer.name}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Tell Us Your Existing Skills
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('results')}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700"
        >
          Generate Gap Analysis &amp; Roadmap
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8">
        <h2 className="font-display text-lg font-bold text-slate-900">My Skills</h2>
        <p className="mt-1 text-sm text-slate-600">
          Add the skills you already have — from any field, technical or creative. Next, we’ll run
          your skill gap analysis and build your {selectedCareer.name} roadmap with free &amp;
          video resources.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => {
              setSkillInput(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Type a skill and press Enter, e.g. Python or Public Speaking"
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add skill
          </button>
        </form>

        {errorMsg && <p className="mt-2 text-sm font-medium text-rose-600">{errorMsg}</p>}

        {suggestedForCareer.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold text-slate-500">
              Skills checked for {selectedCareer.name} (click any you already know)
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestedForCareer.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleAdd(skill)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-1.5 text-xs font-semibold text-blue-800 whitespace-nowrap transition-colors hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {skill}
                </button>
              ))}
            </div>
          </div>
        )}

        {crossCareerSkills.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold text-slate-500">Other career skills</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {crossCareerSkills.slice(0, 12).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleAdd(skill)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {skill}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Your existing skills ({userSkills.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('results')}
            className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap"
          >
            View Gap Analysis &amp; Roadmap →
          </button>
        </div>

        {userSkills.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No skills added yet. Select the ones you already know above, or proceed straight to see
            the full {selectedCareer.name} roadmap.
          </p>
        ) : (
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {userSkills.map((skill) => (
              <li
                key={skill}
                className="flex items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/40 px-3.5 py-2.5 text-sm font-medium text-slate-800"
              >
                <span className="truncate">{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemove(skill)}
                  aria-label={`Remove ${skill}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
