import { CalendarDays, Compass, LayoutDashboard, Library, Magnet, Menu, Mic2, Settings, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../state/context';
import { createBlankWorkspace } from '../state/workspace';
import { PlatformMark } from './content';
import { Button, IconButton } from './ui';

const groups: { title: string; links: { to: string; label: string; icon: ReactNode }[] }[] = [
  { title: 'Plan', links: [
    { to: '/', label: 'Overview', icon: icon(LayoutDashboard) },
    { to: '/strategy', label: 'Strategy', icon: icon(Compass) },
    { to: '/voice', label: 'Brand voice', icon: icon(Mic2) },
  ] },
  { title: 'Write', links: [
    { to: '/linkedin', label: 'LinkedIn', icon: <PlatformMark platform="linkedin" /> },
    { to: '/x', label: 'X', icon: <PlatformMark platform="x" /> },
    { to: '/leads', label: 'Lead generation', icon: icon(Magnet) },
  ] },
  { title: 'Publish', links: [
    { to: '/calendar', label: 'Calendar', icon: icon(CalendarDays) },
    { to: '/library', label: 'Library', icon: icon(Library) },
  ] },
];

function icon(Icon: LucideIcon) {
  return <Icon size={18} strokeWidth={1.75} aria-hidden="true" />;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-10 items-center gap-3 rounded-md px-3 text-[0.9375rem] ${isActive ? 'bg-surface font-medium shadow-xs' : 'text-muted hover:bg-raised hover:text-ink'}`;

function Brand() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5 font-serif text-[1.1875rem] font-medium tracking-[-0.01em]">
      <img src="./favicon.svg" alt="" width="26" height="26" />
      B2B Content OS
    </NavLink>
  );
}

function Nav() {
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-6">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-[0.8125rem] text-muted">{g.title}</p>
          <ul className="space-y-0.5">
            {g.links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === '/'} className={linkClass}>
                  <span className="grid w-5 place-items-center">{l.icon}</span>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <NavLink to="/settings" className={(s) => `${linkClass(s)} mt-auto`}>
        <span className="grid w-5 place-items-center">{icon(Settings)}</span>
        Settings and data
      </NavLink>
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { workspace, saved, replace } = useStore();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (menu.current?.open) menu.current.close();
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas">Skip to content</a>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r border-line px-4 py-6 lg:flex">
        <div className="px-3"><Brand /></div>
        <Nav />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-canvas px-4 py-2 lg:hidden">
        <Brand />
        <IconButton label="Open menu" onClick={() => menu.current?.showModal()}><Menu size={20} /></IconButton>
      </div>
      <dialog ref={menu} aria-label="Menu" onMouseDown={(e) => e.target === menu.current && menu.current?.close()} onClick={(e) => (e.target as HTMLElement).closest('a') && menu.current?.close()}
        className="m-0 ml-auto h-dvh max-h-none w-72 max-w-[85vw] bg-canvas p-4 text-ink">
        <div className="flex h-full flex-col gap-4">
          <IconButton label="Close menu" className="self-end" onClick={() => menu.current?.close()}><X size={20} /></IconButton>
          <Nav />
        </div>
      </dialog>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[84rem] px-4 py-7 outline-none sm:px-8 lg:px-10 lg:py-10">
        {!saved && (
          <p role="alert" className="mb-6 rounded-md border border-warn px-4 py-3 text-sm">
            This browser is not saving your work. Private mode or full storage can cause this. Download a backup from Settings before you leave.
          </p>
        )}
        {workspace.demo && pathname !== '/settings' && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-l-4 border-marker bg-surface py-2 pr-2 pl-4 text-sm">
            <p>You are looking at sample data for Millrace, a fictional company.</p>
            <Button variant="quiet" className="font-semibold underline underline-offset-4" onClick={() => { replace(createBlankWorkspace()); navigate('/strategy'); }}>Start with your own company</Button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
