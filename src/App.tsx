import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ReactLenis, useLenis, type LenisRef } from 'lenis/react';
import 'lenis/dist/lenis.css';
import { useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { ChallengeCard } from './components/ChallengeCard';
import { MobileBottomNav } from './components/MobileBottomNav';
import { VantaBackdrop } from './components/3d/VantaBackdrop';
import { AmbientBackground } from './components/AmbientBackground';

const ChallengeDetailModal = lazy(() =>
  import('./components/ChallengeDetailModal').then((m) => ({ default: m.ChallengeDetailModal }))
);
const ChallengeApplyView = lazy(() =>
  import('./components/ChallengeApplyView').then((m) => ({ default: m.ChallengeApplyView }))
);
const PostChallengeModal = lazy(() =>
  import('./components/PostChallengeModal').then((m) => ({ default: m.PostChallengeModal }))
);
const StudentDashboard = lazy(() =>
  import('./components/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const OrgDashboard = lazy(() =>
  import('./components/OrgDashboard').then((m) => ({ default: m.OrgDashboard }))
);
const LeaderboardView = lazy(() =>
  import('./components/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const HirePipelineView = lazy(() =>
  import('./components/HirePipelineView').then((m) => ({ default: m.HirePipelineView }))
);
const AdminPortal = lazy(() =>
  import('./components/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

gsap.registerPlugin(ScrollTrigger, useGSAP);
import {
  CheckCircle,
  X,
  Info,
  AlertTriangle,
  ShieldCheck,
  Lock,
  Code2,
  Coins,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import setuLogoSrc from './assets/setu-logo.png';

const Toast: React.FC<{ message: string; type: 'success' | 'info' | 'warning'; onClose: () => void }> = ({
  message, type, onClose
}) => {
  const styles = {
    success: 'bg-white border-green-300 shadow-md',
    info:    'bg-white border-blue-300 shadow-md',
    warning: 'bg-white border-amber-300 shadow-md',
  };
  const icons = {
    success: <CheckCircle className="w-4 h-4 text-green-500" />,
    info:    <Info className="w-4 h-4 text-blue-500" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-500" />,
  };

  return (
    <div className={`fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:right-5 z-[100] flex items-center space-x-3 border rounded-2xl px-4 py-3 max-w-sm animate-fade-up ${styles[type]}`}>
      {icons[type]}
      <span className="text-sm text-slate-800 font-medium">{message}</span>
      <button onClick={onClose} className="ml-1 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
    </div>
  );
};

export default function App() {
  const {
    role, activeTab, setActiveTab, challenges, selectedChallenge, setSelectedChallenge,
    applyingChallenge, isPostModalOpen, setIsPostModalOpen,
    toastMessage, toastType, showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedTrack, setSelectedTrack] = useState('All');

  const filteredChallenges = challenges.filter(ch => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q ||
      ch.title.toLowerCase().includes(q) ||
      ch.description.toLowerCase().includes(q) ||
      ch.tags.some(t => t.toLowerCase().includes(q)) ||
      ch.sector.toLowerCase().includes(q);
    const matchesSector = selectedSector === 'All' || ch.sector === selectedSector;
    const matchesDifficulty = selectedDifficulty === 'All' || ch.difficulty === selectedDifficulty;
    const matchesTrack = selectedTrack === 'All' || ch.track === selectedTrack;
    return matchesSearch && matchesSector && matchesDifficulty && matchesTrack;
  });

  const isExplore = activeTab === 'explore';
  const lenisRef = useRef<LenisRef>(null);
  const appScopeRef = useRef<HTMLDivElement>(null);

  useLenis(() => {
    ScrollTrigger.update();
  });

  useEffect(() => {
    const update = (time: number) => {
      lenisRef.current?.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
    };
  }, []);

  useEffect(() => {
    lenisRef.current?.lenis?.scrollTo(0, { immediate: true });
    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(rafId);
  }, [activeTab]);

  useGSAP(
    () => {
      if (!isExplore) return;
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-explore-heading]', {
          y: 16,
          autoAlpha: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: {
            trigger: '[data-explore-heading]',
            start: 'top 95%',
            once: true,
          },
        });

        const howSection = document.querySelector('[data-how-section]');
        if (howSection) {
          gsap.set('[data-how-step]', { y: 20, autoAlpha: 0 });

          let played = false;
          const playHowReveal = () => {
            if (played) return;
            played = true;
            gsap.to('[data-how-step]', {
              y: 0,
              autoAlpha: 1,
              duration: 0.35,
              stagger: 0.06,
              ease: 'power3.out',
              clearProps: 'transform,opacity,visibility',
            });
          };

          const io = new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                playHowReveal();
                io.disconnect();
              }
            },
            { rootMargin: '240px', threshold: 0 }
          );
          io.observe(howSection);

          const checkInView = () => {
            const rect = howSection.getBoundingClientRect();
            if (rect.top < window.innerHeight + 240 && rect.bottom > 0) {
              playHowReveal();
              io.disconnect();
              window.removeEventListener('scroll', checkInView);
            }
          };
          checkInView();
          window.addEventListener('scroll', checkInView, { passive: true });

          return () => {
            io.disconnect();
            window.removeEventListener('scroll', checkInView);
          };
        }
      });

      return () => mm.revert();
    },
    { scope: appScopeRef, dependencies: [isExplore] }
  );

  const footerNavItems = [
    { tab: 'explore', label: 'Challenges' },
    { tab: 'leaderboard', label: 'Leaders' },
    ...(role === 'student' ? [{ tab: 'student-dash', label: 'My Work' }] : []),
    ...(role === 'company' || role === 'government'
      ? [
          { tab: 'org-dashboard', label: 'Inbox' },
          { tab: 'hire-pipeline', label: 'Talent' },
        ]
      : []),
    ...(role === 'admin' ? [{ tab: 'admin-portal', label: 'Admin' }] : []),
  ];

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        autoRaf: false,
        lerp: 0.055,
        wheelMultiplier: 1.15,
        smoothWheel: true,
        syncTouch: true,
        syncTouchLerp: 0.07,
        anchors: true,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
      }}
    >
      <div ref={appScopeRef} className="relative min-h-screen bg-[#f4f7ff] font-sans overflow-x-clip">
        <AmbientBackground />
        <Navbar />

        <div className="relative z-10">
          {/* Challenge Feed */}
          {isExplore && (
            <div>
              <HeroBanner
                searchQuery={searchQuery} setSearchQuery={setSearchQuery}
                selectedSector={selectedSector} setSelectedSector={setSelectedSector}
                selectedDifficulty={selectedDifficulty} setSelectedDifficulty={setSelectedDifficulty}
                selectedTrack={selectedTrack} setSelectedTrack={setSelectedTrack}
              />
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div data-explore-heading className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="section-title">Explore Challenges</h2>
                    <p className="section-subtitle">
                      {filteredChallenges.length} challenge{filteredChallenges.length !== 1 ? 's' : ''} found
                      {(selectedSector !== 'All' || selectedTrack !== 'All') && ` · Filtered`}
                    </p>
                  </div>
                </div>

              {filteredChallenges.length === 0 ? (
                <div className="py-20 text-center glass-liquid rounded-3xl">
                  <div className="text-4xl mb-3">🔍</div>
                  <h3 className="font-bold text-slate-700">No challenges match your filters</h3>
                  <p className="text-sm text-slate-500 mt-1">Try adjusting your search or sector filter.</p>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-fade-up">
                {filteredChallenges.map(ch => (
                  <ChallengeCard
                    key={ch.id}
                    challenge={ch}
                    onSelect={setSelectedChallenge}
                  />
                ))}
              </div>
            )}

            {/* How Setu Works */}
            <section
              data-how-section
              aria-labelledby="how-setu-works-title"
              className="relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 border border-blue-800/40 p-6 sm:p-10 shadow-2xl shadow-blue-950/15"
            >
              <VantaBackdrop className="opacity-65" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
              />
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-sky-300/60 to-transparent" />

              <div className="relative z-10">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-liquid-dark text-sky-200 text-xs font-bold mb-3.5">
                    <ShieldCheck className="w-4 h-4 text-sky-300" />
                    <span>Escrow-First Protocol</span>
                  </div>
                  <h3 id="how-setu-works-title" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    How Setu Works
                    <span className="text-sky-300"> — Problem to Payout</span>
                  </h3>
                  <p className="mt-2.5 text-sm text-blue-100/85 font-medium leading-relaxed">
                    Verified organisations lock rewards before kickoff. Student teams ship real prototypes, verify deliverables, and receive automated payouts or hiring offers.
                  </p>
                </div>

                {/* 3-Step Glass Pipeline */}
                <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5">
                  {[
                    {
                      step: '01',
                      title: 'Verified Problem Escrowed',
                      body: 'A government department or startup posts a real challenge with the reward fully locked in escrow before any team begins work.',
                      tag: '100% Locked Pre-Launch',
                      icon: Lock,
                      accent: 'text-sky-300 bg-sky-400/15 border-sky-300/30',
                    },
                    {
                      step: '02',
                      title: 'Student Teams Ship',
                      body: 'Student teams register, collaborate around clear engineering milestones, and submit GitHub repositories, live demos, and screenshots.',
                      tag: 'GitHub + Demo Evidence',
                      icon: Code2,
                      accent: 'text-blue-200 bg-blue-500/20 border-blue-400/35',
                    },
                    {
                      step: '03',
                      title: 'Verified & Rewarded',
                      body: 'On acceptance, escrow releases automatically — 70% goes to the winner and 30% splits across finishers. Non-winners keep full IP.',
                      tag: '70/30 Split · Direct Hire',
                      icon: Coins,
                      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
                    },
                  ].map(({ step, title, body, tag, icon: Icon, accent }) => (
                    <div
                      key={step}
                      data-how-step
                      onPointerMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
                        e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
                      }}
                      className="group relative overflow-hidden glass-liquid-dark rounded-2xl p-6 flex flex-col justify-between hover:border-sky-300/45 transition-colors duration-200"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background:
                            'radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(56, 189, 248, 0.16), transparent 72%)',
                        }}
                      />
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-5">
                          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${accent}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="font-mono text-xs font-extrabold tracking-widest px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-sky-200">
                            STEP {step}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-white mb-2">{title}</h4>
                        <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed font-medium">
                          {body}
                        </p>
                      </div>

                      <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex items-center gap-2 text-[11px] font-bold text-sky-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{tag}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Trust Strip & CTA */}
                <div className="mt-6 glass-liquid-dark rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-xs font-semibold text-blue-100/90">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      0% Platform Fee for Students
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                      Non-Winners Retain Full IP
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Direct Hiring Fast-Track
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (role === 'company' || role === 'government') {
                        setIsPostModalOpen(true);
                      } else {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-sky-50 text-xs font-extrabold shadow-sm transition-all shrink-0"
                  >
                    <span>{role === 'company' || role === 'government' ? 'Post a Challenge' : 'Browse Open Challenges'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

          </main>
        </div>
      )}

        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex justify-center">
              <div className="glass-liquid rounded-2xl px-6 py-3 text-xs font-bold text-slate-600">
                Loading view...
              </div>
            </div>
          }
        >
          {activeTab === 'student-dash' && role === 'student' && <StudentDashboard />}
          {activeTab === 'org-dashboard' && (role === 'company' || role === 'government') && <OrgDashboard />}
          {activeTab === 'leaderboard' && <LeaderboardView />}
          {activeTab === 'hire-pipeline' && (role === 'company' || role === 'government') && <HirePipelineView />}
          {activeTab === 'admin-portal' && role === 'admin' && <AdminPortal />}
          {activeTab === 'apply' && applyingChallenge && (
            <ChallengeApplyView
              challenge={applyingChallenge}
              onBack={() => setActiveTab('explore')}
            />
          )}
        </Suspense>

        {/* Architectural Dark Glass Footer */}
        <footer className="relative mt-20 overflow-hidden bg-slate-950 text-slate-200 border-t border-slate-800/80">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-64 w-[36rem] rounded-full bg-blue-600/15 blur-3xl"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/50 to-transparent" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 md:pb-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              {/* Brand Column */}
              <div className="md:col-span-5 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={setuLogoSrc}
                    alt="Setu"
                    className="h-8 w-auto object-contain brightness-0 invert"
                  />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Escrow Protocol
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-md font-medium">
                  Bridging verified civic and deep-tech challenges to India&apos;s student engineering teams with milestone-locked rewards and direct hiring pathways.
                </p>
              </div>

              {/* Platform Navigation */}
              <div className="md:col-span-4 space-y-3">
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                  Platform Views
                </div>
                <div className="flex flex-wrap gap-2">
                  {footerNavItems.map(({ tab, label }) => {
                    const isActive = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        onClick={() => {
                          setActiveTab(tab);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          isActive
                            ? 'bg-blue-600/25 border-sky-400/50 text-sky-200 shadow-sm'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:bg-white/10 hover:border-white/25'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Escrow Summary Box */}
              <div className="md:col-span-3">
                <div className="glass-liquid-dark rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-sky-300" />
                      Reward Protection
                    </span>
                    <span className="text-emerald-400 text-[10px] uppercase tracking-wider">Verified</span>
                  </div>
                  <p className="text-[11px] text-blue-100/75 leading-relaxed">
                    100% escrowed prizes with instant UPI &amp; bank release upon submission approval.
                  </p>
                  <button
                    onClick={() => {
                      if (role === 'company' || role === 'government') {
                        setIsPostModalOpen(true);
                      } else {
                        setActiveTab('explore');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-sky-200 transition-colors flex items-center justify-center gap-1"
                  >
                    <span>{role === 'company' || role === 'government' ? 'Post New Challenge' : 'Back to Challenges'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Legal / Credit Row */}
            <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 font-medium">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span className="font-bold text-slate-200">Setu</span>
                <span className="text-slate-600">·</span>
                <span>Built for India&apos;s Student Innovators</span>
              </div>
              <div className="inline-flex items-center gap-2 text-sky-300 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>100% Escrow-Backed Rewards</span>
              </div>
            </div>
          </div>
        </footer>
        </div>

        {/* Modals */}
        <Suspense fallback={null}>
          {isPostModalOpen && <PostChallengeModal />}

          {selectedChallenge && (
            <ChallengeDetailModal
              challenge={selectedChallenge}
              onClose={() => setSelectedChallenge(null)}
            />
          )}
        </Suspense>

        {/* Toast Notification */}
        {toastMessage && (
          <Toast message={toastMessage} type={toastType} onClose={() => showToast('', 'success')} />
        )}

      {/* Modern Fixed Bottom Navigation Bar for Mobile */}
      <MobileBottomNav />
    </div>
    </ReactLenis>
  );
}
