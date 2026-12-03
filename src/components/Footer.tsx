import { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const handleGo = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-blue-100 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row">
        <div className="text-center md:text-left">
          <p className="font-display text-base font-bold text-blue-800">Career Compass</p>
          <p className="mt-1 text-sm text-slate-600">
            Find your direction. Build skills with verified free resources and lectures.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-600"
        >
          <button
            type="button"
            onClick={() => handleGo('careers')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            Careers
          </button>
          <button
            type="button"
            onClick={() => handleGo('skills')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            My Skills
          </button>
          <button
            type="button"
            onClick={() => handleGo('results')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            Results
          </button>
          <button
            type="button"
            onClick={() => handleGo('payment')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            Payment
          </button>
          <button
            type="button"
            onClick={() => handleGo('blog')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            Blog
          </button>
          <button
            type="button"
            onClick={() => handleGo('about')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleGo('contact')}
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            Contact
          </button>
          <a
            href="mailto:m66096986@gmail.com"
            className="whitespace-nowrap transition-colors hover:text-blue-700"
          >
            m66096986@gmail.com
          </a>
        </nav>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} Career Compass
        </p>
      </div>
    </footer>
  );
}
