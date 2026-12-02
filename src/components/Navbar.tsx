import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import {
  Building2,
  ChevronDown,
  UserCheck,
  ShieldCheck,
  PlusCircle,
  Award,
  Wallet,
  Users,
  LayoutDashboard,
  Landmark,
} from 'lucide-react';
import setuLogoSrc from '../assets/setu-logo.png';

interface NavLinkItem {
  tab: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

const SetuLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center space-x-2.5 ${className}`}>
    <img
      src={setuLogoSrc}
      alt="Setu"
      className="h-8 sm:h-9 w-auto object-contain"
    />
    <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-[11px] text-blue-800 leading-none font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      <span>Bridging Problems to Solutions</span>
    </div>
  </div>
);

export const Navbar: React.FC = () => {
  const {
    role,
    currentUser,
    switchRole,
    activeTab,
    setActiveTab,
    setIsPostModalOpen,
    submissions,
    hireInterests,
  } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());

  useEffect(() => {
    if (!dropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && e.target instanceof Node && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [dropdownOpen]);

  const pendingReviews = submissions.filter(s => s.status === 'Pending Review').length;
  const activeHires = hireInterests.length;

  const navItems: NavLinkItem[] = [
    { tab: 'explore', label: 'Challenges', icon: LayoutDashboard },
    { tab: 'leaderboard', label: 'Leaderboard', icon: Award },
    ...(role === 'student'
      ? [{ tab: 'student-dash', label: 'My Solutions', icon: Wallet }]
      : []),
    ...(role === 'company' || role === 'government'
      ? [
          { tab: 'org-dashboard', label: 'Review Inbox', icon: Building2, badge: pendingReviews },
          { tab: 'hire-pipeline', label: 'Talent Pipeline', icon: Users, badge: activeHires },
        ]
      : []),
    ...(role === 'admin'
      ? [{ tab: 'admin-portal', label: 'Admin Panel', icon: ShieldCheck }]
      : []),
  ];

  const roleConfig: Record<UserRole, { label: string; color: string; pill: string }> = {
    student:    { label: 'Student',    color: 'text-blue-700',   pill: 'bg-blue-50 border-blue-200/80 text-blue-700' },
    company:    { label: 'Company',    color: 'text-indigo-700', pill: 'bg-indigo-50 border-indigo-200/80 text-indigo-700' },
    government: { label: 'Govt. Dept', color: 'text-slate-800',  pill: 'bg-slate-100 border-slate-300/80 text-slate-700' },
    admin:      { label: 'Admin',      color: 'text-red-700',    pill: 'bg-red-50 border-red-200/80 text-red-700' },
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-liquid border-0 border-b border-slate-200/75">
      {/* Inline SVG refractive filter used progressively by Chromium on .glass-liquid-refract */}
      <svg className="pointer-events-none fixed h-0 w-0 opacity-0" aria-hidden="true">
        <defs>
          <filter id="setu-liquid-glass" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.014" numOctaves="2" seed="9" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="2.5" result="smoothNoise" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="frosted" />
            <feDisplacementMap in="frosted" in2="smoothNoise" scale="8" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand */}
        <button
          onClick={() => {
            setActiveTab('explore');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="focus:outline-none shrink-0 hover:opacity-90 transition-opacity"
        >
          <SetuLogo />
        </button>

        {/* Center: Segmented Liquid-Glass Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-slate-100/85 border border-slate-200/85 shadow-inner"
        >
          {navItems.map(({ tab, label, icon: Icon, badge }) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs lg:text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-xl bg-gradient-to-b from-blue-600 to-blue-700 shadow-blue-sm border border-blue-500/40"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{label}</span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`relative z-10 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full leading-none ${
                      isActive ? 'bg-white/25 text-white' : 'bg-blue-700 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions & Persona Switcher */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
          {(role === 'company' || role === 'government') && (
            <button
              onClick={() => setIsPostModalOpen(true)}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs sm:text-sm py-2 px-3 sm:px-4 rounded-xl font-bold shadow-blue-sm hover:shadow-blue-md active:scale-[0.98] transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Post Challenge</span>
              <span className="sm:hidden">Post</span>
            </button>
          )}

          {/* Role Switcher */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center space-x-2 bg-white/85 backdrop-blur-md border border-slate-200/90 hover:border-blue-300 rounded-2xl px-2 sm:px-2.5 py-1.5 text-sm transition-all shadow-sm hover:shadow"
            >
              <div className="relative">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-7 h-7 rounded-xl object-cover border border-slate-200"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div className="hidden sm:block text-left pr-0.5">
                <div className="text-xs font-bold text-slate-800 leading-tight">{currentUser.name}</div>
                <span
                  className={`inline-block mt-0.5 px-1.5 py-0.5 rounded-md border text-[9px] font-extrabold uppercase tracking-wide leading-none ${roleConfig[role].pill}`}
                >
                  {roleConfig[role].label}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180 text-blue-600' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                className="absolute right-0 mt-2.5 w-72 rounded-2xl glass-liquid py-2 z-50 animate-fade-up"
                onClick={() => setDropdownOpen(false)}
              >
                <div className="px-4 py-2 border-b border-slate-200/70 flex items-center justify-between text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                  <span>Switch Demo Persona</span>
                  <span className="text-blue-600">4 Roles</span>
                </div>

                {([
                  { r: 'student' as UserRole, name: 'Rahul Sharma', sub: 'Student — IIT Delhi', icon: UserCheck, color: 'text-blue-700 bg-blue-50 border-blue-200/70' },
                  { r: 'government' as UserRole, name: 'Priya Mishra', sub: 'Govt. Dept — Jharkhand IT', icon: Landmark, color: 'text-slate-700 bg-slate-100 border-slate-200' },
                  { r: 'company' as UserRole, name: 'Arjun Kapoor', sub: 'Company — RuralFintech', icon: Building2, color: 'text-indigo-700 bg-indigo-50 border-indigo-200/70' },
                  { r: 'admin' as UserRole, name: 'Setu Trust & Safety', sub: 'Admin / Moderation', icon: ShieldCheck, color: 'text-red-700 bg-red-50 border-red-200/70' },
                ] as const).map(({ r, name, sub, icon: Icon, color }) => {
                  const selected = role === r;
                  return (
                    <button
                      key={r}
                      onClick={() => switchRole(r)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center space-x-3 transition-colors ${
                        selected ? 'bg-blue-50/90' : 'hover:bg-white/75'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 truncate">{name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{sub}</div>
                      </div>
                      {selected && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-extrabold uppercase tracking-wider">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
