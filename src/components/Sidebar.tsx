import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavPage, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { getScholarInfo } from '../utils/planner';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: UserProfile;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onResetDemoData: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects & Exams', icon: BookOpen },
  { id: 'weekly-plan', label: 'Weekly Plan', icon: CalendarDays },
  { id: 'availability', label: 'Availability', icon: SlidersHorizontal },
  { id: 'history', label: 'Session History', icon: History },
  { id: 'analytics', label: 'Progress & Analytics', icon: BarChart3 },
];

export function Sidebar({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
  theme,
  onToggleTheme,
  onResetDemoData,
  onSignOut,
}: SidebarProps) {
  const scholar = getScholarInfo(user.xp);
  const initial = user.name.trim().charAt(0).toUpperCase() || 'S';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFDF9]/95 backdrop-blur-md border-r border-[#7C1D35]/12 dark:bg-[#211419]/95 dark:border-[#F3DDE2]/12">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-[#7C1D35]/12 dark:border-[#F3DDE2]/12">
          <BrandLogo compact={collapsed} />
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7C1D35]/12 bg-[#FAF5EE] text-[#664851] hover:border-[#7C1D35]/50 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/50 dark:hover:text-[#FBF5EE] sp-btn-press cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7C1D35]/12 bg-[#FAF5EE] text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1.5" aria-label="Primary navigation">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#664851]/70 dark:text-[#C4AAB2]/65">
              Workspace
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`relative w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap group ${
                  isActive
                    ? 'text-[#7C1D35] dark:text-[#F299AF] font-semibold'
                    : 'text-[#664851] hover:bg-[#FAF5EE] hover:text-[#2A1219] dark:text-[#C4AAB2] dark:hover:bg-[#160D11]/80 dark:hover:text-[#FBF5EE]'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#FBEFF2] to-[#FAF5EE] border border-[#7C1D35]/25 shadow-xs dark:from-[#E06B88]/20 dark:to-[#E06B88]/5 dark:border-[#E06B88]/35"
                  />
                )}
                {isActive && !collapsed && (
                  <span
                    aria-hidden="true"
                    className="relative z-10 -ml-1.5 h-4 w-1 rounded-full bg-[#7C1D35] dark:bg-[#E06B88]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    isActive ? 'text-[#7C1D35] dark:text-[#E06B88]' : ''
                  }`}
                />
                {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 border-t border-[#7C1D35]/12 dark:border-[#F3DDE2]/12 space-y-2.5">
        {/* Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          className={`w-full flex items-center rounded-xl border border-[#7C1D35]/12 bg-[#FAF5EE] py-2 text-xs font-medium text-[#664851] hover:border-[#7C1D35]/45 hover:text-[#2A1219] dark:border-[#F3DDE2]/12 dark:bg-[#160D11] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#FBF5EE] sp-btn-press cursor-pointer ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3'
          }`}
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Sun className="h-3.5 w-3.5 text-[#7C1D35]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#F59E0B]" />
            )}
            {!collapsed && <span>{theme === 'light' ? 'Burgundy Cream' : 'Bordeaux Dark'}</span>}
          </span>
          {!collapsed && (
            <span className="rounded-md border border-[#7C1D35]/12 bg-[#FFFDF9] px-1.5 py-0.5 text-[10px] font-mono-tabular text-[#664851] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2]">
              Theme
            </span>
          )}
        </button>

        {/* Student Profile Card with Visual Level & XP Progress Bar */}
        <div
          className={`rounded-2xl border border-[#7C1D35]/12 bg-gradient-to-b from-[#FAF5EE] to-[#F2E7E3]/65 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-[#F3DDE2]/12 dark:from-[#1B1015] dark:to-[#160D11] dark:shadow-[inset_0_1px_0_rgba(255,245,230,0.04)] ${
            collapsed ? 'flex flex-col items-center gap-2' : 'space-y-3'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FBEFF2] to-[#F6DCE3] border border-[#E8C2CC] text-sm font-bold text-[#7C1D35] shadow-xs dark:from-[#E06B88]/25 dark:to-[#E06B88]/10 dark:border-[#E06B88]/40 dark:text-[#F299AF]">
              {initial}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="truncate text-sm font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                    {user.name}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    <Flame className="h-3 w-3 text-[#7C1D35] dark:text-[#E06B88]" />
                    {user.streakDays}d
                  </span>
                </div>
                <p className="truncate text-xs text-[#664851] dark:text-[#C4AAB2]">
                  {user.year} · {user.branch}
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="rounded-xl border border-[#7C1D35]/12 bg-[#FFFDF9]/85 p-2.5 space-y-1.5 dark:border-[#F3DDE2]/12 dark:bg-[#211419]/85">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FBEFF2] px-1.5 py-0.5 font-semibold text-[#7C1D35] dark:bg-[#E06B88]/15 dark:text-[#F299AF]">
                  Lv.{scholar.level} · {scholar.title}
                </span>
                <span className="font-mono-tabular font-semibold text-[#2A1219] dark:text-[#FBF5EE]">
                  {user.xp}
                  <span className="text-[#664851]/70 dark:text-[#C4AAB2]/70">
                    /{scholar.nextLevelXp} XP
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6D4CB] dark:bg-[#3E262F]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7C1D35] via-[#9E2A47] to-[#B83358] dark:from-[#E06B88] dark:to-[#F299AF] transition-all duration-300"
                  style={{ width: `${Math.max(6, scholar.progressPct)}%` }}
                />
              </div>
            </div>
          )}

          <div className={collapsed ? 'w-full space-y-1.5' : 'grid grid-cols-2 gap-1.5'}>
            <button
              type="button"
              onClick={onResetDemoData}
              title="Reset Demo Data"
              className={`w-full flex items-center justify-center gap-1.5 rounded-lg border border-[#7C1D35]/12 bg-[#FFFDF9] py-2 text-[11px] font-medium text-[#664851] hover:border-[#7C1D35]/45 hover:text-[#7C1D35] dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-[#E06B88]/45 dark:hover:text-[#E06B88] sp-btn-press cursor-pointer ${
                collapsed ? 'px-2' : 'px-2'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span className="truncate">Reset Demo</span>}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className={`w-full flex items-center justify-center gap-1.5 rounded-lg border border-[#7C1D35]/12 bg-[#FFFDF9] py-2 text-[11px] font-medium text-[#664851] hover:border-rose-500/40 hover:text-rose-700 dark:border-[#F3DDE2]/12 dark:bg-[#211419] dark:text-[#C4AAB2] dark:hover:border-rose-500/40 dark:hover:text-rose-300 sp-btn-press cursor-pointer ${
                collapsed ? 'px-2' : 'px-2'
              }`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span className="truncate">Sign Out</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[272px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[276px] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
