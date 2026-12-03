import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Search } from 'lucide-react';
import { BLOG_ARTICLES } from '../data/blogData';
import { BlogArticle, PageRoute } from '../types';

interface BlogPageProps {
  onSelectCareerAndNavigate: (careerId: string, page: PageRoute) => void;
}

const CATEGORIES: ('All' | BlogArticle['category'])[] = [
  'All',
  'Tech Careers',
  'Design & Marketing',
  'Interview Prep',
  'Skill Strategy',
];

export default function BlogPage({ onSelectCareerAndNavigate }: BlogPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogArticle['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredArticles = BLOG_ARTICLES.filter((article) => {
    const matchesCat = selectedCategory === 'All' || article.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesCat;
    return (
      matchesCat &&
      (article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.author.toLowerCase().includes(q))
    );
  });

  if (activeArticle) {
    return (
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveArticle(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all articles
        </button>

        <header className="mt-6 border-b border-slate-200 pb-6">
          <p className="text-sm font-medium text-blue-700">
            {activeArticle.category} · {activeArticle.publishedAt} · {activeArticle.readTime}
          </p>
          <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {activeArticle.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">{activeArticle.excerpt}</p>
          <p className="mt-4 text-sm font-medium text-slate-700">
            By {activeArticle.author} · <span className="text-slate-500">{activeArticle.authorRole}</span>
          </p>
        </header>

        {activeArticle.imageUrl && !failedImages[activeArticle.id] && (
          <div className="my-8 overflow-hidden rounded-2xl border border-blue-100">
            <img
              src={activeArticle.imageUrl}
              alt={activeArticle.imageAlt ?? activeArticle.title}
              referrerPolicy="no-referrer"
              onError={() => setFailedImages((prev) => ({ ...prev, [activeArticle.id]: true }))}
              className="aspect-video w-full object-cover"
            />
          </div>
        )}

        <div className="mt-8 space-y-8">
          {activeArticle.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="font-display text-xl font-bold text-slate-900">{section.heading}</h2>
              {section.paragraphs.map((p) => (
                <p key={p} className="text-base leading-relaxed text-slate-700">
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-700">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-blue-200 bg-blue-50/60 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Ready to put this guide into practice?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Open the matching career roadmap with free documentation and YouTube video lectures.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectCareerAndNavigate(activeArticle.relatedCareerId, 'results')}
            className="mt-4 inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700 sm:mt-0"
          >
            Open Related Roadmap
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/40 to-blue-50 p-6 sm:p-10">
        <p className="text-sm font-medium text-blue-700">
          Career Compass Journal · Guides &amp; Playbooks
        </p>
        <h1 className="mt-2 text-balance font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Practical guides on skills, portfolios, and interviews.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600">
          Written by hiring mentors, engineers, designers, and career advisors to help you turn
          self-study into job offers.
        </p>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div
            role="group"
            aria-label="Filter articles by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-white/90 p-1 border border-blue-100"
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === category
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              aria-label="Search blog articles"
              className="w-full rounded-lg border border-blue-100 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none md:w-64"
            />
          </div>
        </div>
      </section>

      {filteredArticles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No matching articles found
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Show All Articles
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-blue-300"
            >
              <div>
                {article.imageUrl && !failedImages[article.id] ? (
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt ?? article.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col justify-between border-b border-blue-100 bg-gradient-to-br from-blue-50 via-white to-blue-100/60 p-6">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                    <div>
                      <p className="text-xs font-semibold text-blue-700">{article.category}</p>
                      <p className="mt-1 font-display text-lg font-bold text-slate-900 line-clamp-2">
                        {article.title}
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">
                    {article.category} · {article.publishedAt} · {article.readTime}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-bold leading-snug text-slate-900">
                    {article.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                <span className="text-xs font-medium text-slate-500">{article.author}</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveArticle(article);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap"
                >
                  Read article
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
