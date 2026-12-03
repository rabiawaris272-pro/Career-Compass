import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  MessageSquare,
  Play,
  Upload,
  Youtube,
} from 'lucide-react';
import VideoModal from '../components/VideoModal';
import { CareerField, PageRoute, VideoLectureItem } from '../types';

interface ResultsPageProps {
  careers: CareerField[];
  selectedCareerId: string | null;
  userSkills: string[];
  completedSteps: string[];
  onToggleStep: (skillName: string, completed: boolean) => Promise<string | null>;
  onSelectCareer: (careerId: string) => Promise<string | null>;
  onNavigate: (page: PageRoute) => void;
}

type StepTab = 'free' | 'video';

export default function ResultsPage({
  careers,
  selectedCareerId,
  userSkills,
  completedSteps,
  onToggleStep,
  onSelectCareer,
  onNavigate,
}: ResultsPageProps) {
  const [stepTabs, setStepTabs] = useState<Record<string, StepTab>>({});
  const [fieldLibraryTab, setFieldLibraryTab] = useState<StepTab>('free');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeLecture, setActiveLecture] = useState<{
    lecture: VideoLectureItem;
    fieldName: string;
  } | null>(null);

  const career = careers.find((c) => c.id === selectedCareerId) ?? null;

  const normalizedSkills = useMemo(
    () => userSkills.map((s) => s.trim().toLowerCase()),
    [userSkills]
  );

  const recommendedCareers = useMemo(() => {
    if (!career || userSkills.length === 0) return [];
    return careers
      .filter((c) => c.id !== career.id)
      .map((c) => {
        const matchCount = c.skills.filter((sk) =>
          normalizedSkills.includes(sk.skillName.toLowerCase())
        ).length;
        return {
          id: c.id,
          name: c.name,
          match: c.skills.length ? Math.round((matchCount / c.skills.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);
  }, [career, careers, normalizedSkills, userSkills.length]);

  if (!career) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Select a career first
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Choose a career path and enter your existing skills to generate your gap analysis and
            personalized roadmap.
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

  const existingSkills = career.skills.filter((s) =>
    normalizedSkills.includes(s.skillName.toLowerCase())
  );
  const missingSkills = career.skills.filter(
    (s) => !normalizedSkills.includes(s.skillName.toLowerCase())
  );

  const coveragePct = career.skills.length
    ? Math.round((existingSkills.length / career.skills.length) * 100)
    : 0;

  const completedMissingCount = missingSkills.filter((s) =>
    completedSteps.includes(s.skillName)
  ).length;
  const roadmapPct = missingSkills.length
    ? Math.round((completedMissingCount / missingSkills.length) * 100)
    : 100;

  const handleToggle = async (skillName: string, checked: boolean) => {
    setErrorMsg('');
    const err = await onToggleStep(skillName, checked);
    if (err) setErrorMsg(err);
  };

  const handleSwitchCareer = async (careerId: string) => {
    setErrorMsg('');
    const err = await onSelectCareer(careerId);
    if (err) setErrorMsg(err);
  };

  const handleDownloadReport = () => {
    const lines = [
      'Career Compass — Skill Gap Report',
      `Career: ${career.name}`,
      '',
      `Required: ${career.skills.length} | Existing: ${existingSkills.length} | Missing: ${missingSkills.length} | Coverage: ${coveragePct}%`,
      '',
      `Existing skills: ${existingSkills.map((s) => s.skillName).join(', ') || 'None'}`,
      `Missing skills: ${missingSkills.map((s) => s.skillName).join(', ') || 'None'}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `career-compass-${career.id}-report.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-100 pb-5">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Step 03 · Gap Analysis &amp; Personalized Roadmap
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900">
            {career.name} — Skill Gap &amp; Learning Plan
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('skills')}
          className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 whitespace-nowrap hover:bg-blue-50"
        >
          Edit Existing Skills
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Skill Gap Report */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Skill Gap Analysis</h2>
            <p className="mt-1 text-sm text-slate-600">{career.name} path</p>
          </div>

          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 whitespace-nowrap transition-colors hover:bg-blue-50"
          >
            <Download className="h-4 w-4" />
            Download / Print report
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {career.skills.length}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">Required</p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
            <p className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {existingSkills.length}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">Existing</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {missingSkills.length}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">Missing</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-600 p-4 text-white">
            <p className="font-mono text-2xl font-bold tabular-nums">{coveragePct}%</p>
            <p className="mt-1 text-xs font-medium text-blue-100">Coverage</p>
          </div>
        </div>

        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${coveragePct}%` }}
          />
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold text-blue-700">
              Existing skills ({existingSkills.length})
            </h3>
            {existingSkills.length === 0 ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                None yet
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {existingSkills.map((s) => (
                  <li
                    key={s.skillName}
                    className="flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50/40 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                  >
                    <span>{s.skillName}</span>
                    <span className="text-xs text-blue-700">Covered</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-600">
              Missing skills — your gap ({missingSkills.length})
            </h3>
            {missingSkills.length === 0 ? (
              <p className="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-800">
                You have every required skill!
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {missingSkills.map((s) => (
                  <li
                    key={s.skillName}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                  >
                    <span>{s.skillName}</span>
                    <span className="text-xs text-slate-500">{s.level}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Recommended Careers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-slate-900">Recommended Careers</h2>
        <p className="mt-1 text-sm text-slate-600">Based on the skills you already have.</p>

        {recommendedCareers.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Add some skills on My Skills to see career recommendations.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {recommendedCareers.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900">{rec.name}</h3>
                    <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                      {rec.match}%
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${rec.match}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSwitchCareer(rec.id)}
                  className="mt-4 text-left text-xs font-semibold text-blue-700 hover:underline"
                >
                  Switch to {rec.name} →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Personalized Roadmap + Complete Related Free & Video Resources */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Your Roadmap</h2>
            <p className="mt-1 text-sm text-slate-600">
              Only the skills you’re missing, in learning order — with Free Resources and YouTube
              Video Lectures for every step.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
            {roadmapPct}% complete
          </span>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${roadmapPct}%` }}
          />
        </div>

        {missingSkills.length === 0 ? (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm font-medium text-blue-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
            You’ve covered every required skill for this career. Explore the complete field
            resources below to sharpen your mastery.
          </div>
        ) : (
          <ol className="mt-6 space-y-4">
            {missingSkills.map((skill, idx) => {
              const isDone = completedSteps.includes(skill.skillName);
              const activeTab = stepTabs[skill.skillName] ?? 'free';

              return (
                <li
                  key={skill.skillName}
                  className={`rounded-xl border p-5 transition-colors ${
                    isDone ? 'border-blue-200 bg-blue-50/35' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-bold tabular-nums ${
                          isDone ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {skill.skillName}
                        </h3>
                        <p className="text-xs font-medium text-slate-500">{skill.level}</p>
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={(e) => handleToggle(skill.skillName, e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                      />
                      Mark complete
                    </label>
                  </div>

                  <p className="mt-3 text-sm text-slate-600">{skill.description}</p>

                  {/* Tab Bar directly below Free Resources */}
                  <div className="mt-4 border-t border-slate-200/80 pt-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div
                        role="tablist"
                        aria-label={`${skill.skillName} resource tabs`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'free'}
                          onClick={() =>
                            setStepTabs((prev) => ({ ...prev, [skill.skillName]: 'free' }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                            activeTab === 'free'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Free Resources
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'video'}
                          onClick={() =>
                            setStepTabs((prev) => ({ ...prev, [skill.skillName]: 'video' }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                            activeTab === 'video'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Youtube className="h-3.5 w-3.5" />
                          Video Free Resources
                        </button>
                      </div>

                      {activeTab === 'free' ? (
                        <a
                          href={skill.resourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap"
                        >
                          {skill.resourceTitle}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-slate-600">
                            {skill.videoLecture.title} · {skill.videoLecture.duration}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveLecture({
                                lecture: skill.videoLecture,
                                fieldName: career.name,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-700"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Watch Lecture
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {/* Complete Field-Level Free Resources & Video Lectures Library inside Roadmap */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                All {career.name} Free Courses &amp; Video Lectures
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Complete field curriculum unlocked for your roadmap.
              </p>
            </div>

            <div
              role="tablist"
              aria-label={`${career.name} full resource library`}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={fieldLibraryTab === 'free'}
                onClick={() => setFieldLibraryTab('free')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  fieldLibraryTab === 'free'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Free Resources
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={fieldLibraryTab === 'video'}
                onClick={() => setFieldLibraryTab('video')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  fieldLibraryTab === 'video'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Youtube className="h-3.5 w-3.5" />
                Video Free Resources
              </button>
            </div>
          </div>

          {fieldLibraryTab === 'free' ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {career.freeResources.map((res) => (
                <li
                  key={res.url}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 text-sm">{res.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {res.provider} · {res.format}
                    </p>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {career.videoLectures.map((lecture) => (
                <li
                  key={lecture.title}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/35 p-4"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{lecture.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      YouTube · {lecture.channel} · {lecture.duration}
                    </p>
                    <p className="mt-2 text-xs text-slate-600">{lecture.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveLecture({ lecture, fieldName: career.name })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Watch Lecture
                    </button>
                    <a
                      href={lecture.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                    >
                      YouTube
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Premium Roadmap */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-blue-50/70 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-blue-800">
              <Award className="h-5 w-5 text-blue-600" />
              {career.isPremium ? `${career.name} Premium Roadmap` : 'Interested in a Premium Roadmap?'}
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              {career.isPremium
                ? `Unlock mentor-reviewed portfolio projects, live practice, and interview coaching for ${career.name}${career.salaryRange ? ` (${career.salaryRange})` : ''}.`
                : 'Premium roadmaps add mentor-reviewed projects, live practice and interview coaching.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('payment')}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700"
          >
            <Upload className="h-4 w-4" />
            Pay &amp; Upload Screenshot
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
        <MessageSquare className="mx-auto h-6 w-6 text-blue-600" />
        <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
          Questions about your path?
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Our team reads every message and usually replies within one business day.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('contact')}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Contact us
        </button>
      </section>

      <VideoModal
        lecture={activeLecture?.lecture ?? null}
        fieldName={activeLecture?.fieldName}
        onClose={() => setActiveLecture(null)}
      />
    </div>
  );
}
