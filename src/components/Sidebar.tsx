import {
  BarChart3,
  BookOpen,
  Compass,
  CreditCard,
  Info,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  X,
} from 'lucide-react';
import { PageRoute, UserProfile } from '../types';

interface SidebarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  onLogout: () => void;
  userEmail: string;
  profile: UserProfile;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onCloseMobile: () => void;
}

const WORKFLOW_LINKS: { id: PageRoute; label: string; step: string; icon: typeof Compass }[] = [
  { id: 'careers', label: 'Profile & Career', step: '01', icon: Compass },
  { id: 'skills', label: 'My Skills', step: '02', icon: ListChecks },
  { id: 'results', label: 'Gap & Roadmap', step: '03', icon: BarChart3 },
];

const SECONDARY_LINKS: { id: PageRoute; label: string; icon: typeof CreditCard }[] = [
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'blog', label: 'Blog', icon: BookOpen },
  { id: 'about', label: 'About Us', icon: Info },
  { id: 'contact', label: 'Contact Us', icon: Mail },
];

export default function Sidebar({
  activePage,
  onNavigate,
  onLogout,
  userEmail,
  profile,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (page: PageRoute) => {
    onNavigate(page);
    onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = profile.fullName.trim() || userEmail.split('@')[0] || 'Student';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-blue-100 px-5 py-4">
          <button
            type="button"
            onClick={() => handleSelect('careers')}
            className="inline-flex items-center gap-2.5 text-left font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap"
          >
            <span className="inline-grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-xs font-extrabold text-white">
              CC
            </span>
            <span>Career Compass</span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 pt-5">
          <p className="px-3 text-xs font-semibold text-slate-400">Career Journey</p>
          <nav aria-label="Career workflow navigation" className="mt-2 space-y-1">
            {WORKFLOW_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs font-semibold'
                      : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {item.step}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 border-t border-slate-100 px-3 pt-5">
          <p className="px-3 text-xs font-semibold text-slate-400">Resources &amp; Account</p>
          <nav aria-label="Secondary navigation" className="mt-2 space-y-1">
            {SECONDARY_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-blue-100 p-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 px-3.5 py-2.5">
          <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
          <p className="truncate text-xs text-slate-500">
            {userEmail} · {profile.role === 'admin' ? 'Admin' : 'Student'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-blue-100 bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <button
          type="button"
          onClick={() => handleSelect('careers')}
          className="inline-flex items-center gap-2 font-display text-base font-extrabold text-slate-900 whitespace-nowrap"
        >
          <span className="inline-grid h-7 w-7 place-items-center rounded-lg bg-blue-600 text-xs font-extrabold text-white">
            CC
          </span>
          <span>Career Compass</span>
        </button>

        <button
          type="button"
          onClick={onToggleMobile}
          aria-label="Open dashboard menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-blue-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      <aside className="hidden w-64 shrink-0 border-r border-blue-100 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <aside
            className="h-full w-72 max-w-[85vw] border-r border-blue-100 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
