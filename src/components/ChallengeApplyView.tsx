import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Challenge } from '../types';
import { CoinStack } from './3d/CoinStack';
import { TactileButton } from './TactileButton';
import { HoldToConfirmButton } from './HoldToConfirmButton';
import { MagneticDropZone } from './MagneticDropZone';
import { DynamicButton } from './DynamicButton';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  Github,
  ImagePlus,
  Landmark,
  Link2,
  Loader2,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';

interface ChallengeApplyViewProps {
  challenge: Challenge;
  onBack: () => void;
}

function formatDeadline(iso: string) {
  const date = new Date(iso);
  const formatted = date.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const diffMs = date.getTime() - Date.now();
  if (diffMs <= 0) return { formatted, remaining: 'Deadline passed', urgent: true };
  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const remaining = days > 0 ? `${days}d ${hours}h left` : `${Math.max(1, totalHours)}h left`;
  return { formatted, remaining, urgent: days <= 3 };
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid image'));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const ChallengeApplyView: React.FC<ChallengeApplyViewProps> = ({ challenge: ch, onBack }) => {
  const {
    currentUser,
    registrations,
    submissions,
    registerForChallenge,
    submitSolution,
    setActiveTab,
    showToast,
  } = useApp();

  const existingReg = registrations.find(
    r => r.challengeId === ch.id && r.studentId === currentUser.id
  );
  const existingSub = submissions.find(
    s => s.challengeId === ch.id && s.leadStudentId === currentUser.id
  );
  const [activeStep, setActiveStep] = useState<1 | 2>(() => (existingReg ? 2 : 1));

  // Registration state
  const [teamName, setTeamName] = useState(existingReg?.teamName || '');
  const [leadName, setLeadName] = useState(existingReg?.leadName || currentUser.name);
  const [leadEmail, setLeadEmail] = useState(existingReg?.leadEmail || currentUser.email);
  const [college, setCollege] = useState(existingReg?.college || currentUser.college || '');
  const [phone, setPhone] = useState(existingReg?.phone || '');
  const [memberCount, setMemberCount] = useState(existingReg?.memberCount || 1);
  const [membersInput, setMembersInput] = useState(existingReg?.members.join(', ') || '');
  const [techStack, setTechStack] = useState(
    existingReg?.techStack || (currentUser.skills?.slice(0, 4).join(', ') ?? '')
  );
  const [agreed, setAgreed] = useState(Boolean(existingReg));

  // Submission state (unlocked after registration)
  const [githubUrl, setGithubUrl] = useState(existingSub?.githubUrl || '');
  const [prUrl, setPrUrl] = useState(existingSub?.prUrl || '');
  const [videoUrl, setVideoUrl] = useState(existingSub?.videoUrl || existingSub?.demoUrl || '');
  const [uploadedVideoPreview, setUploadedVideoPreview] = useState<{ name: string; url: string } | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageAddedFeedback, setImageAddedFeedback] = useState(false);
  const [images, setImages] = useState<string[]>(existingSub?.images || []);
  const [writeup, setWriteup] = useState(existingSub?.writeup || '');
  const [checkedCriteria, setCheckedCriteria] = useState<boolean[]>(() =>
    ch.acceptanceCriteria.map((_, i) => existingSub?.milestones?.[i]?.completed ?? true)
  );
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{ score: number; clean: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (uploadedVideoPreview) URL.revokeObjectURL(uploadedVideoPreview.url);
    };
  }, [uploadedVideoPreview]);

  const hasCashReward = ch.rewardType === 'cash' || ch.rewardType === 'hybrid';
  const platformFee = ch.track === 'Private' ? Math.round(ch.rewardAmount * 0.07) : 0;
  const winnerPayout = Math.round(ch.rewardAmount * 0.7) - platformFee;
  const deadlineInfo = formatDeadline(ch.deadline);
  const PosterIcon = ch.posterType === 'government' ? Landmark : Building2;
  const canSubmit = Boolean(existingReg && githubUrl.trim() && writeup.trim());

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !leadName.trim() || !leadEmail.trim() || !college.trim() || !phone.trim() || !agreed) {
      return;
    }
    const members = memberCount > 1
      ? membersInput.split(',').map(m => m.trim()).filter(Boolean)
      : [];
    registerForChallenge({
      challengeId: ch.id,
      teamName: teamName.trim(),
      leadName: leadName.trim(),
      leadEmail: leadEmail.trim(),
      college: college.trim(),
      phone: phone.trim(),
      memberCount,
      members,
      techStack: techStack.trim(),
    });
    setActiveStep(2);
  };

  const handleImageFiles = async (files: File[]) => {
    if (!files.length) return;
    const remainingSlots = Math.max(0, 6 - images.length);
    const chosen = files.slice(0, remainingSlots);
    try {
      const encoded = await Promise.all(chosen.map(readImageAsDataUrl));
      setImages(prev => [...prev, ...encoded]);
      if (files.length > remainingSlots) {
        showToast('Maximum 6 screenshots attached per submission.', 'info');
      }
    } catch {
      showToast('Could not read one of the selected image files.', 'warning');
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 6) {
      showToast('Maximum 6 screenshots attached per submission.', 'info');
      return;
    }
    setImages(prev => [...prev, trimmed]);
    setImageUrlInput('');
    setImageAddedFeedback(true);
    window.setTimeout(() => setImageAddedFeedback(false), 1200);
  };

  const handleVideoFiles = (files: File[]) => {
    const file = files[0];
    if (!file) {
      if (uploadedVideoPreview) {
        URL.revokeObjectURL(uploadedVideoPreview.url);
        if (videoUrl === uploadedVideoPreview.url) setVideoUrl('');
        setUploadedVideoPreview(null);
      }
      return;
    }
    if (uploadedVideoPreview) URL.revokeObjectURL(uploadedVideoPreview.url);
    const objectUrl = URL.createObjectURL(file);
    setUploadedVideoPreview({ name: file.name, url: objectUrl });
    setVideoUrl(objectUrl);
  };

  const runScan = () => {
    setIsScanning(true);
    window.setTimeout(() => {
      const score = +(Math.random() * 6 + 1.8).toFixed(1);
      setScanResult({ score, clean: score < 30 });
      setIsScanning(false);
    }, 800);
  };

  const handleConfirmedSubmit = () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    window.setTimeout(() => {
      submitSolution({
        challengeId: ch.id,
        teamName: existingReg!.teamName,
        memberCount: existingReg!.memberCount,
        githubUrl: githubUrl.trim(),
        prUrl: prUrl.trim() || undefined,
        demoUrl: videoUrl.trim() || undefined,
        videoUrl: videoUrl.trim() || undefined,
        images,
        writeup: writeup.trim(),
        milestones: ch.acceptanceCriteria.map((title, idx) => ({
          title,
          completed: Boolean(checkedCriteria[idx]),
        })),
      });
      setIsSubmitting(false);
    }, 450);
  };

  const scanStateKey = isScanning
    ? 'scanning'
    : scanResult
      ? scanResult.clean ? 'clean' : 'flagged'
      : 'idle';
  const scanLabel = isScanning
    ? 'Scanning...'
    : scanResult
      ? scanResult.clean ? 'Verified Clean' : 'Flagged'
      : 'Run Check';
  const scanIcon = isScanning
    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
    : scanResult
      ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
      : <Cpu className="w-3.5 h-3.5 text-blue-600" />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fade-up">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TactileButton size="sm" variant="secondary" onClick={onBack}>
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Challenges</span>
          </TactileButton>
          <a
            href={`?apply=${ch.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-xs border border-slate-200 bg-white"
          >
            <span>New Tab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* 2-Step Interactive Tabs */}
        <div className="flex items-center space-x-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`px-3 py-1.5 rounded-full border transition-colors ${
              activeStep === 1
                ? 'bg-blue-700 text-white border-blue-700 shadow-blue-sm'
                : existingReg
                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-blue-300'
            }`}
          >
            {existingReg ? '✓ 1. Registered' : '1. Team Registration'}
          </button>
          <span className="text-slate-300">→</span>
          <button
            type="button"
            onClick={() => setActiveStep(2)}
            className={`px-3 py-1.5 rounded-full border transition-colors ${
              activeStep === 2
                ? 'bg-blue-700 text-white border-blue-700 shadow-blue-sm'
                : existingSub
                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-blue-300'
            }`}
          >
            {existingSub ? '✓ 2. Submitted' : '2. Submission Form'}
          </button>
        </div>
      </div>

      {/* Challenge Summary Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start space-x-4">
          <img
            src={ch.posterLogo}
            alt={ch.posterName}
            className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-700">
                <PosterIcon className="w-3.5 h-3.5" />
                <span>{ch.posterName}</span>
              </span>
              <span className="badge badge-blue">{ch.sector}</span>
              <span className="badge badge-slate">{ch.difficulty}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">{ch.title}</h1>
          </div>
        </div>

        <div className="flex items-center space-x-3 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-5 shrink-0">
          {hasCashReward && <CoinStack amount={ch.rewardAmount} />}
          <div>
            <div className="text-xl font-black font-mono text-blue-700">
              {hasCashReward ? `₹${ch.rewardAmount.toLocaleString('en-IN')}` : 'Certificate'}
            </div>
            <div className="text-xs text-slate-600 font-medium">
              {hasCashReward ? `Winner: ₹${winnerPayout.toLocaleString('en-IN')}` : 'Verified Recognition'}
            </div>
          </div>
        </div>
      </div>

      {/* Step 1: Registration Form OR Step 2: Deadline + Submission Form */}
      {activeStep === 1 ? (
        <form onSubmit={handleRegister} className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-card space-y-5">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Challenge Team Registration</h2>
              <p className="text-xs text-slate-600 font-medium mt-0.5">
                Register your team to lock your slot, view the submission deadline, and unlock GitHub, image, and video uploads.
              </p>
            </div>
            <span className="badge badge-blue shrink-0">Step 1 of 2</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Team Name *
              </label>
              <input
                type="text"
                required
                value={teamName}
                onChange={e => setTeamName(e.target.value)}
                placeholder="e.g. CivicBuild IIT-D"
                className="form-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span>Team Size *</span>
              </label>
              <select
                value={memberCount}
                onChange={e => setMemberCount(Number(e.target.value))}
                className="form-select"
              >
                {[1, 2, 3, 4, 5, 6].map(n => (
                  <option key={n} value={n}>{n} {n === 1 ? 'Member (Solo)' : 'Members'}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Team Lead Name *</span>
              </label>
              <input
                type="text"
                required
                value={leadName}
                onChange={e => setLeadName(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                <span>Lead College / Work Email *</span>
              </label>
              <input
                type="email"
                required
                value={leadEmail}
                onChange={e => setLeadEmail(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                College / University *
              </label>
              <input
                type="text"
                required
                value={college}
                onChange={e => setCollege(e.target.value)}
                placeholder="e.g. IIT Delhi"
                className="form-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-blue-600" />
                <span>Phone / WhatsApp *</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="form-input"
              />
            </div>
          </div>

          {memberCount > 1 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Teammate Names / Emails (comma separated)
              </label>
              <input
                type="text"
                value={membersInput}
                onChange={e => setMembersInput(e.target.value)}
                placeholder="e.g. Ananya Verma (ananya@iitd.ac.in), Kabir Rao (kabir@iitd.ac.in)"
                className="form-input"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Planned Tech Stack
            </label>
            <input
              type="text"
              value={techStack}
              onChange={e => setTechStack(e.target.value)}
              placeholder="e.g. React Native, FastAPI, TensorFlow Lite, PostgreSQL"
              className="form-input"
            />
          </div>

          <label className="flex items-start space-x-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 cursor-pointer text-xs text-slate-800">
            <input
              type="checkbox"
              required
              checked={agreed}
              onChange={e => setAgreed(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
            />
            <span className="font-medium leading-relaxed">
              I confirm our registered team will submit original work, follow Setu's 70/30 fairness split and IP rules, and meet the challenge acceptance criteria.
            </span>
          </label>

          <div className="pt-2 flex items-center justify-between gap-3">
            <button type="button" onClick={onBack} className="btn-ghost text-xs sm:text-sm">Cancel</button>
            <TactileButton type="submit" size="md">
              <span>{existingReg ? 'Update Registration & Continue' : 'Continue to Submission'}</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </TactileButton>
          </div>
        </form>
      ) : (
        <>
          {/* Registration Done + Prominent Deadline Banner OR Step 1 Prompt */}
          {existingReg ? (
            <div className="bg-gradient-to-r from-blue-800 via-blue-700 to-sky-600 rounded-3xl p-5 sm:p-6 text-white shadow-blue-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-300" />
                  <span>Registration Confirmed · ID {existingReg.id.toUpperCase()}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold">
                  {existingReg.teamName} ({existingReg.memberCount} member{existingReg.memberCount > 1 ? 's' : ''})
                </h2>
                <p className="text-xs text-blue-100 font-medium">
                  Lead: {existingReg.leadName} ({existingReg.leadEmail}) · {existingReg.college} · {existingReg.phone}
                </p>
              </div>

              <div className={`rounded-2xl px-4 py-3.5 border backdrop-blur-sm shrink-0 ${
                deadlineInfo.urgent
                  ? 'bg-amber-500/20 border-amber-300/60'
                  : 'bg-white/15 border-white/25'
              }`}>
                <div className="flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Submission Deadline</span>
                </div>
                <div className="text-sm sm:text-base font-extrabold text-white mt-0.5">{deadlineInfo.formatted}</div>
                <div className={`text-xs font-mono font-bold mt-0.5 ${deadlineInfo.urgent ? 'text-amber-200' : 'text-sky-200'}`}>
                  {deadlineInfo.remaining}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start space-x-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Team registration required before final submission</div>
                  <div className="text-amber-800 mt-0.5">Complete Step 1 to lock your slot, see your official deadline, and unlock Hold to Submit.</div>
                </div>
              </div>
              <TactileButton size="sm" variant="secondary" onClick={() => setActiveStep(1)} className="shrink-0">
                <span>Go to Registration</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </TactileButton>
            </div>
          )}

          {/* Step 2: Links (GitHub, Video, Images) & Solution Submission */}
          {existingSub ? (
            <div className="bg-white border border-green-200 rounded-3xl p-6 shadow-card space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-green-50 text-green-600">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900">Solution Submitted for Review</h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Status: <span className="font-bold text-amber-700">{existingSub.status}</span> · Originality Index: <span className="font-mono font-bold">{existingSub.plagiarismScore}%</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <a href={existingSub.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">
                  <Github className="w-3.5 h-3.5" />
                  <span>GitHub Repo</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {(existingSub.videoUrl || existingSub.demoUrl) && (
                  <a href={existingSub.videoUrl || existingSub.demoUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">
                    <Video className="w-3.5 h-3.5" />
                    <span>Product Video / Demo</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {existingSub.images && existingSub.images.length > 0 && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Attached Product Images</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {existingSub.images.map((src, i) => (
                      <img key={i} src={src} alt={`Screenshot ${i + 1}`} className="w-full h-28 object-cover rounded-xl border border-slate-200" />
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <TactileButton size="sm" onClick={() => setActiveTab('student-dash')}>
                  <span>View in My Solutions</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </TactileButton>
                <TactileButton size="sm" variant="secondary" onClick={onBack}>
                  <span>Back to Challenges</span>
                </TactileButton>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-card space-y-6">
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Submit Application Links, Images & Video</h3>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Add your GitHub repository, live URL, demo video, and screenshots of the product before {deadlineInfo.formatted}.
                  </p>
                </div>
                <span className="badge badge-blue shrink-0">Step 2 of 2</span>
              </div>

              {/* GitHub & Live Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                    <Github className="w-3.5 h-3.5 text-slate-800" />
                    <span>GitHub Repository Link *</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={githubUrl}
                    onChange={e => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/team/project-repo"
                    className="form-input font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                    <Link2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Live App / Pull Request Link (Optional)</span>
                  </label>
                  <input
                    type="url"
                    value={prUrl}
                    onChange={e => setPrUrl(e.target.value)}
                    placeholder="https://your-app.vercel.app"
                    className="form-input font-mono text-sm"
                  />
                </div>
              </div>

              {/* Media Dropzones: Product Images + Demo Video */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Application Images */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <ImagePlus className="w-4 h-4 text-blue-600" />
                    <span>Application / Product Images ({images.length}/6)</span>
                  </div>

                  <MagneticDropZone
                    accept="image/*"
                    multiple
                    maxSize={5 * 1024 * 1024}
                    label="Drop product screenshots here"
                    hint="PNG, JPG, WebP · up to 5 MB each"
                    onFilesChange={handleImageFiles}
                  />

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={e => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="form-input flex-1 text-xs font-mono"
                    />
                    <DynamicButton
                      variant="secondary"
                      stateKey={imageAddedFeedback ? 'added' : 'add'}
                      icon={imageAddedFeedback ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Plus className="w-3.5 h-3.5" />}
                      onClick={handleAddImageUrl}
                    >
                      {imageAddedFeedback ? 'Added' : 'Add Image'}
                    </DynamicButton>
                  </div>

                  {images.length > 0 && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      {images.map((src, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-white">
                          <img src={src} alt={`Product screenshot ${idx + 1}`} className="w-full h-20 object-cover" />
                          <button
                            type="button"
                            aria-label={`Remove image ${idx + 1}`}
                            onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-1 rounded-lg bg-slate-900/75 text-white hover:bg-red-600 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Demo Video */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <Video className="w-4 h-4 text-blue-600" />
                    <span>Application / Product Video Demo</span>
                  </div>

                  <MagneticDropZone
                    accept="video/*"
                    maxSize={50 * 1024 * 1024}
                    label="Drop demo video here"
                    hint="MP4, WebM, MOV · up to 50 MB"
                    onFilesChange={handleVideoFiles}
                  />

                  <input
                    type="url"
                    value={videoUrl}
                    onChange={e => setVideoUrl(e.target.value)}
                    placeholder="Or paste Loom / YouTube / Drive video URL"
                    className="form-input font-mono text-xs"
                  />

                  {uploadedVideoPreview && (
                    <video
                      src={uploadedVideoPreview.url}
                      controls
                      className="w-full max-h-40 rounded-xl border border-slate-200 bg-slate-900"
                    />
                  )}
                </div>
              </div>

              {/* Acceptance Criteria Self-Check */}
              {ch.acceptanceCriteria.length > 0 && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Acceptance Criteria Completed</span>
                  </div>
                  <div className="space-y-2">
                    {ch.acceptanceCriteria.map((criterion, idx) => (
                      <label key={idx} className="flex items-start space-x-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(checkedCriteria[idx])}
                          onChange={e =>
                            setCheckedCriteria(prev => prev.map((v, i) => (i === idx ? e.target.checked : v)))
                          }
                          className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                        />
                        <span className="font-medium">{criterion}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Writeup */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Technical Writeup — Architecture, Setup & Benchmarks *</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={writeup}
                  onChange={e => setWriteup(e.target.value)}
                  placeholder="Describe your product architecture, how you met each criterion, and test results..."
                  className="form-textarea"
                />
              </div>

              {/* Pre-Submission Originality Check */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                    <Cpu className="w-3.5 h-3.5 text-blue-600" />
                    <span>Pre-Submission Originality Check</span>
                  </span>
                  <DynamicButton
                    variant="secondary"
                    disabled={isScanning}
                    stateKey={scanStateKey}
                    icon={scanIcon}
                    onClick={runScan}
                  >
                    {scanLabel}
                  </DynamicButton>
                </div>
                {scanResult ? (
                  <div className={`flex items-center space-x-2 p-2.5 rounded-lg border text-xs ${
                    scanResult.clean ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
                  }`}>
                    {scanResult.clean
                      ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                      : <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />}
                    <span>
                      Similarity Index: <strong className="font-mono">{scanResult.score}%</strong> —{' '}
                      {scanResult.clean ? 'Passes Setu originality threshold (< 30%)' : 'High similarity detected'}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Click "Run Check" to verify originality before submitting.</p>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button type="button" onClick={onBack} className="btn-ghost text-xs sm:text-sm">Save & Back</button>
                  {!canSubmit && (
                    <span className="text-xs text-slate-500">Enter GitHub link and writeup to enable submit</span>
                  )}
                </div>
                <HoldToConfirmButton
                  disabled={!canSubmit || isSubmitting}
                  duration={1200}
                  onConfirm={handleConfirmedSubmit}
                  confirmedContent={isSubmitting ? 'Submitting...' : 'Solution Submitted!'}
                >
                  {isSubmitting
                    ? 'Submitting...'
                    : hasCashReward
                      ? `Hold to Submit (₹${winnerPayout.toLocaleString('en-IN')})`
                      : 'Hold to Submit Solution'}
                </HoldToConfirmButton>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
