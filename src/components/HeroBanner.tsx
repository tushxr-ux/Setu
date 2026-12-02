import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Search, ShieldCheck, CheckCircle2, Users, Zap, Award } from 'lucide-react';
import { CHALLENGE_SECTORS } from '../types';
import { HeroScene } from './3d/HeroScene';
import { LiquidLogo } from './3d/LiquidLogo';
import { CountUp } from './CountUp';
import setuLogoSrc from '../assets/setu-logo.png';

gsap.registerPlugin(useGSAP);

const SECTOR_TAGS = ['All', ...CHALLENGE_SECTORS] as const;

interface HeroBannerProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedSector: string;
  setSelectedSector: (s: string) => void;
  selectedDifficulty: string;
  setSelectedDifficulty: (d: string) => void;
  selectedTrack: string;
  setSelectedTrack: (t: string) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  searchQuery, setSearchQuery,
  selectedSector, setSelectedSector,
  selectedDifficulty, setSelectedDifficulty,
  selectedTrack, setSelectedTrack,
}) => {
  const heroScopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-hero-anim]', {
          y: 16,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });

        gsap.from('[data-hero-stat]', {
          y: 14,
          autoAlpha: 0,
          duration: 0.5,
          stagger: 0.06,
          delay: 0.16,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });

        gsap.from('[data-hero-showcase]', {
          y: 22,
          scale: 0.97,
          autoAlpha: 0,
          duration: 0.7,
          delay: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });
      });

      return () => mm.revert();
    },
    { scope: heroScopeRef }
  );

  return (
    <div ref={heroScopeRef} className="relative">
      {/* Animated ShaderGradient hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 hero-gradient pt-10 pb-16 md:pt-14 md:pb-20">
        <div className="absolute inset-0 pointer-events-none opacity-85 md:opacity-95">
          <HeroScene />
        </div>
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-950/35 via-slate-950/20 to-slate-950/60" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
            {/* Left Column: Eyebrow, Headline & Core Metrics */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <div data-hero-anim className="flex justify-center lg:justify-start mb-5">
                <div className="inline-flex items-center space-x-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full glass-liquid-dark text-white text-xs font-semibold text-center">
                  <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="hidden sm:inline">100% Escrow-Backed Rewards — Money locked before any team starts work</span>
                  <span className="sm:hidden">100% Escrow-Backed · Guaranteed Payouts</span>
                </div>
              </div>

              <h1 data-hero-anim className="text-3xl sm:text-5xl font-extrabold text-white leading-tight sm:leading-tight tracking-tight">
                Real civic problems.
                <br className="hidden sm:inline" />
                <span className="text-sky-300"> Student-built solutions.</span>
              </h1>
              <p data-hero-anim className="mt-4 text-base sm:text-lg text-blue-100/95 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Government departments and startups post verified real-world challenges. Student teams solve them for guaranteed rewards, government recognition, and direct hiring opportunities.
              </p>

              {/* Quick Stats */}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { icon: CheckCircle2, label: 'Challenges Solved', to: 412, decimals: 0, prefix: '', suffix: '+', color: 'text-sky-300' },
                  { icon: Users,        label: 'Student Teams',    to: 3800, decimals: 0, prefix: '', suffix: '+', color: 'text-blue-100' },
                  { icon: Award,        label: 'Rewards Released', to: 28.4, decimals: 1, prefix: '₹', suffix: 'L', color: 'text-sky-300' },
                  { icon: Zap,          label: 'Avg. Solve Time',  to: 14, decimals: 0, prefix: '', suffix: ' Days', color: 'text-blue-100' },
                ].map(({ icon: Icon, label, to, decimals, prefix, suffix, color }) => (
                  <div key={label} data-hero-stat className="glass-liquid-dark rounded-2xl p-3.5 flex items-center space-x-2.5 text-left hover:border-white/35 transition-colors">
                    <Icon className={`w-5 h-5 ${color} shrink-0`} />
                    <div>
                      <div className="text-sm font-bold text-white leading-tight">
                        <CountUp trigger="mount" to={to} decimals={decimals} prefix={prefix} suffix={suffix} />
                      </div>
                      <div className="text-[11px] text-blue-100/90 font-medium">{label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Interactive Liquid-Metal Brand Emblem Crest */}
            <div data-hero-showcase className="mt-8 lg:mt-0 lg:col-span-5 max-w-md mx-auto lg:max-w-none w-full">
              <div className="relative rounded-3xl glass-liquid-dark glass-liquid-refract p-4 sm:p-5 overflow-hidden">
                <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/70 to-transparent" />
                <div className="flex items-center justify-between text-[11px] font-semibold text-blue-100/85 mb-2.5">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Escrow Protocol Active
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-sky-200 tracking-wide">
                    INDIA CIVIC + TECH
                  </span>
                </div>

                <div className="relative rounded-2xl bg-gradient-to-b from-slate-900/50 to-blue-950/40 border border-white/10 px-2.5 py-3 flex flex-col items-center">
                  <LiquidLogo
                    src={setuLogoSrc}
                    alt="Setu — Bridging Problems to Solutions"
                    className="w-full h-36 sm:h-44 lg:h-52"
                  />
                  <p className="text-[11px] sm:text-xs text-sky-100/85 font-medium tracking-wide text-center mt-1.5">
                    Bridging Problems to Solutions
                  </p>
                </div>

                <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
                  {[
                    { k: 'Zero Fee', v: 'For Students' },
                    { k: 'UPI / Bank', v: 'Instant Escrow' },
                    { k: 'Gov + Tech', v: 'Direct Hiring' },
                  ].map((item) => (
                    <div key={item.k} className="rounded-xl bg-white/[0.07] border border-white/10 px-2 py-2">
                      <div className="text-[11px] font-bold text-white">{item.k}</div>
                      <div className="text-[10px] text-blue-100/80">{item.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Search & Filter Dock — straddling bottom edge of hero */}
      <div className="relative z-20 -mt-8 md:-mt-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-2">
        <div className="glass-liquid rounded-2xl p-4 sm:p-5 space-y-3 overflow-hidden">

          {/* Search + Difficulty + Track Row */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search challenges by keyword, sector, skill..."
                className="form-input !pl-11 text-xs sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-2.5 w-full sm:w-auto min-w-0">
              <select
                value={selectedDifficulty}
                onChange={e => setSelectedDifficulty(e.target.value)}
                className="form-select min-w-0 w-full sm:w-44 font-medium text-xs sm:text-sm"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>

              <select
                value={selectedTrack}
                onChange={e => setSelectedTrack(e.target.value)}
                className="form-select min-w-0 w-full sm:w-56 font-medium text-xs sm:text-sm"
              >
                <option value="All">All Tracks</option>
                <option value="Public">🏛 Gov / NGO</option>
                <option value="Private">🏢 Private Sector</option>
              </select>
            </div>
          </div>

          {/* Sector Tag Chips */}
          <div className="min-w-0 w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider whitespace-nowrap mr-1">Sector:</span>
            {SECTOR_TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => setSelectedSector(tag)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all border ${
                  selectedSector === tag
                    ? 'bg-blue-700 text-white border-blue-700 shadow-blue-sm font-semibold'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
};
