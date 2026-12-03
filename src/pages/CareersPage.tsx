import { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CareerCategory, CareerField, PageRoute, UserProfile } from '../types';

interface CareersPageProps {
  careers: CareerField[];
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<string | null>;
  selectedCareerId: string | null;
  onSelectCareer: (careerId: string) => Promise<string | null>;
  onNavigate: (page: PageRoute) => void;
}

export default function CareersPage({
  careers,
  profile,
  onSaveProfile,
  selectedCareerId,
  onSelectCareer,
  onNavigate,
}: CareersPageProps) {
  const [formProfile, setFormProfile] = useState<UserProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CareerCategory>('all');

  useEffect(() => {
    setFormProfile(profile);
  }, [profile]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    const err = await onSaveProfile(formProfile);
    setSaving(false);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleCareerClick = async (careerId: string) => {
    setErrorMsg('');
    const err = await onSelectCareer(careerId);
    if (err) setErrorMsg(err);
  };

  const filteredCareers = careers.filter(
    (career) => categoryFilter === 'all' || career.category === categoryFilter
  );

  const selectedCareer = careers.find((c) => c.id === selectedCareerId);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-100 pb-5">
        <div>
          <p className="text-xs font-semibold text-blue-700">Step 01 · Profile &amp; Career</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Select Your Career Direction
          </h1>
        </div>

        {selectedCareer && (
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700"
          >
            Next: Enter Existing Skills
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Your Profile */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Your Profile</h2>
            <p className="mt-1 text-sm text-slate-600">
              Tell us a bit about yourself so recommendations fit you.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Role · {profile.role === 'admin' ? 'Admin' : 'Student'}
          </span>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700">
            Full name
            <input
              type="text"
              value={formProfile.fullName}
              onChange={(e) => setFormProfile({ ...formProfile, fullName: e.target.value })}
              placeholder="e.g. Ayesha Khan"
              className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Degree
            <input
              type="text"
              value={formProfile.degree}
              onChange={(e) => setFormProfile({ ...formProfile, degree: e.target.value })}
              placeholder="e.g. BS Computer Science"
              className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Semester
            <input
              type="text"
              value={formProfile.semester}
              onChange={(e) => setFormProfile({ ...formProfile, semester: e.target.value })}
              placeholder="e.g. 4th"
              className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </label>

          <div className="flex items-center gap-3 sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700">
                <Check className="h-4 w-4" />
                Profile saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Choose a Career Path */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Choose a Career Path</h2>
            <p className="mt-1 text-sm text-slate-600">
              Pick one direction first. After you add your existing skills, we will generate your
              gap analysis, roadmap, and matching resources.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter career categories"
            className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1"
          >
            {(['all', 'tech', 'non-tech'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'all'
                  ? 'All careers'
                  : cat === 'tech'
                    ? 'Tech careers'
                    : 'Non-tech careers'}
              </button>
            ))}
          </div>
        </div>

        {careers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No careers loaded from Supabase <code className="font-mono text-xs">public.careers</code>{' '}
            yet. Seed the careers table using <code className="font-mono text-xs">supabase/schema.sql</code> and click <strong>Retry Sync</strong> above.
          </div>
        ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCareers.map((career) => {
            const isSelected = selectedCareerId === career.id;

            return (
              <article
                key={career.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/40 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-blue-300'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {career.name}
                    </h3>
                    <span className="text-xs font-medium text-slate-500">
                      {career.category === 'tech' ? 'Tech' : 'Non-tech'}
                      {career.isPremium ? ' · Premium' : ''}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {career.description}
                  </p>

                  <p className="mt-4 text-xs font-semibold text-slate-500">
                    {career.category === 'non-tech' ? 'Key skills' : 'Required skills'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {career.skills.map((s) => s.skillName).join(' · ')}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleCareerClick(career.id)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'border border-blue-200 bg-blue-100/70 text-blue-800'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Select career'}
                  </button>

                  {isSelected && (
                    <button
                      type="button"
                      onClick={() => onNavigate('skills')}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Add skills →
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        )}
      </section>
    </div>
  );
}
