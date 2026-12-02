import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ReceiptPrinter, ReceiptPrinterStage } from './ReceiptPrinter';
import { TactileButton } from './TactileButton';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileUp,
  Github,
  Printer,
  Send,
  Wallet,
  X,
} from 'lucide-react';

interface WithdrawalReceipt {
  amount: number;
  upi: string;
  txnRef: string;
  remainingBalance: number;
  timestamp: string;
}

export const StudentDashboard: React.FC = () => {
  const {
    currentUser,
    registrations,
    submissions,
    withdrawWallet,
    setActiveTab,
    openApplyView,
    challenges,
    showToast,
  } = useApp();

  const [withdrawAmount, setWithdrawAmount] = useState(5000);
  const [upiId, setUpiId] = useState('rahul@okhdfcbank');
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [receipt, setReceipt] = useState<WithdrawalReceipt | null>(null);
  const [printerStage, setPrinterStage] = useState<ReceiptPrinterStage>('processing');
  const [copiedRef, setCopiedRef] = useState(false);
  const [showSubmitPicker, setShowSubmitPicker] = useState(false);
  const [selectedSubmitChallengeId, setSelectedSubmitChallengeId] = useState<string>(() =>
    challenges.find(c => c.status === 'Open')?.id || challenges[0]?.id || ''
  );
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach(id => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const mySubmissions = submissions.filter(s => s.leadStudentId === currentUser.id);
  const myPendingRegs = registrations.filter(
    r => r.studentId === currentUser.id && !mySubmissions.some(s => s.challengeId === r.challengeId)
  );
  const openChallenges = challenges.filter(c => c.status === 'Open');

  const closeWithdrawModal = () => {
    clearTimers();
    setIsWithdrawOpen(false);
    setReceipt(null);
    setPrinterStage('processing');
    setCopiedRef(false);
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = withdrawWallet(withdrawAmount, upiId);
    if (!ok) return;

    clearTimers();
    const nextBalance = Math.max(0, (currentUser.walletBalance || 0) - withdrawAmount);
    setReceipt({
      amount: withdrawAmount,
      upi: upiId.trim(),
      txnRef: `SETU_WD_${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      remainingBalance: nextBalance,
      timestamp: new Date().toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
    });
    setPrinterStage('processing');

    timersRef.current.push(
      window.setTimeout(() => setPrinterStage('printing'), 700),
      window.setTimeout(() => setPrinterStage('complete'), 2400),
    );
  };

  const copyTxnRef = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.txnRef);
      setCopiedRef(true);
      showToast('Transaction reference copied!', 'info');
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      showToast('Could not copy transaction reference.', 'warning');
    }
  };

  const handleOpenSelectedSubmission = () => {
    const ch = challenges.find(c => c.id === selectedSubmitChallengeId);
    if (ch) openApplyView(ch);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Profile + Wallet Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Profile */}
        <div className="lg:col-span-8 glass-liquid rounded-3xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center space-x-4">
              <img src={currentUser.avatar} alt={currentUser.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-200 shadow-sm" />
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-extrabold text-slate-900">{currentUser.name}</h1>
                  <span className="badge badge-blue">Verified</span>
                </div>
                <p className="text-xs text-slate-700 font-medium mt-1">
                  {currentUser.college} • Class of {currentUser.graduationYear} •{' '}
                  <span className="text-blue-700 font-bold">★ {currentUser.rating} Rating</span>
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {currentUser.badges?.map(badge => (
                    <span key={badge} className="badge badge-sky">🏆 {badge}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {currentUser.githubUrl && (
                <a href={currentUser.githubUrl} target="_blank" rel="noopener noreferrer"
                  className="btn-secondary text-xs">
                  <Github className="w-3.5 h-3.5" /><span>GitHub</span>
                </a>
              )}
            </div>
          </div>

          {/* Skills */}
          <div className="mt-5 pt-5 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Skills</div>
            <div className="flex flex-wrap gap-1.5">
              {currentUser.skills?.map(skill => (
                <span key={skill} className="text-xs px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-full font-semibold">{skill}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Wallet */}
        <div className="lg:col-span-4 relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-900 to-blue-800 border border-sky-400/25 rounded-3xl p-6 text-white shadow-xl shadow-blue-950/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-sky-200 font-bold uppercase tracking-wider flex items-center space-x-1.5">
                <Wallet className="w-4 h-4 text-sky-300" />
                <span>Solver Wallet</span>
              </span>
              <span className="text-[10px] bg-white/15 backdrop-blur-md border border-white/25 text-white px-2.5 py-0.5 rounded-full font-bold">Instant UPI</span>
            </div>
            <div className="text-3xl font-black mt-3 font-mono">
              ₹{(currentUser.walletBalance || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-sky-100 mt-1">
              Total earned: <span className="text-white font-bold">₹{(currentUser.totalEarned || 0).toLocaleString('en-IN')}</span> across {currentUser.solvedCount} challenges
            </p>
          </div>
          <button
            onClick={() => {
              setReceipt(null);
              setIsWithdrawOpen(true);
            }}
            className="mt-6 w-full py-3 bg-white text-blue-900 font-bold text-sm rounded-xl hover:bg-blue-50 active:scale-95 transition-all shadow-sm flex items-center justify-center space-x-2"
          >
            <ArrowDownRight className="w-4 h-4" />
            <span>Withdraw to UPI / Bank</span>
          </button>
        </div>

      </div>

      {/* Registered Challenges awaiting submission */}
      {myPendingRegs.length > 0 && (
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Registered — Ready to Submit</h2>
            <p className="text-xs text-slate-600 font-medium mt-0.5">Upload your GitHub links, product screenshots, demo video, and deliverables before the deadline.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myPendingRegs.map(reg => {
              const ch = challenges.find(c => c.id === reg.challengeId);
              if (!ch) return null;
              return (
                <div key={reg.id} className="glass-liquid rounded-2xl p-4 border-blue-200/80 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="badge badge-blue mb-1">Registered · {reg.teamName}</span>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{ch.title}</h3>
                    <div className="text-xs text-slate-600 font-medium mt-0.5">
                      Deadline: {new Date(ch.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <TactileButton size="sm" onClick={() => openApplyView(ch)}>
                    <span>Submit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </TactileButton>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* My Solutions */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">My Submissions</h2>
            <p className="text-xs text-slate-600 font-medium mt-0.5">Track reviews, payouts, and feedback for each solution submitted.</p>
          </div>
          <div className="flex items-center gap-2">
            <TactileButton size="sm" onClick={() => setShowSubmitPicker(v => !v)}>
              <FileUp className="w-3.5 h-3.5" />
              <span>Submit Solution</span>
            </TactileButton>
            <button onClick={() => setActiveTab('explore')} className="btn-secondary text-xs">
              Browse Challenges <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Submission Form Launcher */}
        {showSubmitPicker && openChallenges.length > 0 && (
          <div className="mb-4 p-4 bg-blue-50/70 border border-blue-200 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-3 animate-fade-up">
            <div className="flex-1 min-w-0">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 mb-1">
                Select Challenge to Open Submission Form
              </label>
              <select
                value={selectedSubmitChallengeId}
                onChange={e => setSelectedSubmitChallengeId(e.target.value)}
                className="form-select text-xs sm:text-sm"
              >
                {openChallenges.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.sector})
                  </option>
                ))}
              </select>
            </div>
            <TactileButton size="md" onClick={handleOpenSelectedSubmission} className="shrink-0 sm:mt-4">
              <Send className="w-3.5 h-3.5" />
              <span>Open Submission Form</span>
            </TactileButton>
          </div>
        )}

        {mySubmissions.length === 0 ? (
          <div className="py-16 text-center bg-slate-50 rounded-2xl border border-slate-200">
            <p className="text-slate-600 text-sm font-medium">No solutions submitted yet.</p>
            <button onClick={() => setActiveTab('explore')} className="mt-3 btn-primary text-sm">Browse Open Challenges</button>
          </div>
        ) : (
          <div className="space-y-3">
            {mySubmissions.map(sub => {
              const ch = challenges.find(c => c.id === sub.challengeId);
              const winnerPayout = ch ? Math.round(ch.rewardAmount * 0.7) : 0;
              return (
                <div key={sub.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="badge badge-blue font-mono font-bold">₹{winnerPayout.toLocaleString('en-IN')} winner</span>
                      <span className="text-xs text-slate-600 font-medium">{new Date(sub.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{sub.challengeTitle}</h3>
                    <div className="text-xs text-slate-600 font-medium mt-0.5">Team: {sub.teamName} • {sub.memberCount} member{sub.memberCount > 1 ? 's' : ''}</div>
                  </div>
                  <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-600 font-bold uppercase">Originality</div>
                      <div className={`text-xs font-mono font-bold ${sub.plagiarismFlagged ? 'text-red-600' : 'text-green-600'}`}>
                        {sub.plagiarismScore}%
                      </div>
                    </div>
                    <span className={`badge ${
                      sub.status === 'Accepted' ? 'badge-green' :
                      sub.status === 'Rejected' ? 'badge-red' :
                      sub.status === 'Disputed' ? 'badge-purple' :
                      'badge-amber'
                    }`}>{sub.status}</span>
                    {sub.feedback && (
                      <div className="max-w-xs text-xs text-slate-700 italic hidden lg:block line-clamp-2">
                        "{sub.feedback}"
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Withdraw Modal + Receipt Printer */}
      {isWithdrawOpen && (
        <div data-lenis-prevent className="modal-overlay" onClick={closeWithdrawModal}>
          <div
            className="modal-panel p-5 sm:p-6 max-w-md w-full space-y-4 rounded-3xl max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700"><Wallet className="w-5 h-5" /></div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {receipt ? 'Withdrawal Receipt' : 'Withdraw Earnings'}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">Instant transfer via NPCI UPI / IMPS</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeWithdrawModal}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!receipt ? (
              <form onSubmit={handleWithdraw} className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-700 font-medium mb-1">
                    <span>Amount (₹)</span>
                    <span>Available: ₹{(currentUser.walletBalance || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <input type="number" min={100} max={currentUser.walletBalance || 0} required
                    value={withdrawAmount} onChange={e => setWithdrawAmount(Number(e.target.value))}
                    className="form-input font-mono font-bold text-blue-700" />
                </div>
                <div>
                  <label className="block text-xs text-slate-700 font-semibold mb-1">UPI ID / Account Number</label>
                  <input value={upiId} onChange={e => setUpiId(e.target.value)} required className="form-input font-mono text-sm" placeholder="name@upi" />
                </div>
                <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-xs text-green-800 font-medium">
                  ✓ 0% withdrawal fee • Instant NPCI settlement within 15 minutes
                </div>
                <div className="flex justify-end space-x-2 pt-1">
                  <button type="button" onClick={closeWithdrawModal} className="btn-ghost text-xs">Cancel</button>
                  <TactileButton type="submit" size="sm">
                    <span>Confirm Withdrawal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </TactileButton>
                </div>
              </form>
            ) : (
              <div className="flex flex-col items-center pt-1">
                <ReceiptPrinter.Root stage={printerStage} feedMotion="stepped">
                  <ReceiptPrinter.Machine>
                    <ReceiptPrinter.Header>
                      <span className="text-[11px] font-extrabold tracking-widest text-slate-200 uppercase">
                        SETU PAY
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-sky-300 border border-sky-400/30">
                        NPCI UPI
                      </span>
                    </ReceiptPrinter.Header>

                    <ReceiptPrinter.Screen>
                      <ReceiptPrinter.Status />
                      <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-baseline justify-between font-mono">
                        <span className="text-[11px] text-slate-400">PAYOUT</span>
                        <span className="text-lg font-black text-white">
                          ₹{receipt.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </ReceiptPrinter.Screen>
                  </ReceiptPrinter.Machine>

                  <ReceiptPrinter.Output>
                    <ReceiptPrinter.Paper>
                      <div className="text-center border-b border-dashed border-slate-300 pb-3">
                        <div className="text-xs font-black tracking-wider text-slate-900">
                          SETU ESCROW PAYOUT
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          INSTANT NPCI UPI RECEIPT
                        </div>
                      </div>

                      <div className="py-3 space-y-1.5 text-[11px] border-b border-dashed border-slate-300">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">TXN REF</span>
                          <span className="font-bold text-slate-900">{receipt.txnRef}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">DATE</span>
                          <span className="text-slate-800">{receipt.timestamp}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">SOLVER</span>
                          <span className="text-slate-800 truncate">{currentUser.name}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">UPI ID</span>
                          <span className="font-bold text-blue-700 truncate">{receipt.upi}</span>
                        </div>
                      </div>

                      <div className="py-3 space-y-1.5 text-[11px] border-b border-dashed border-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-500">AMOUNT</span>
                          <span>₹{receipt.amount.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">FEE (0%)</span>
                          <span>₹0</span>
                        </div>
                        <div className="flex justify-between text-xs font-black text-slate-900 pt-1">
                          <span>CREDITED</span>
                          <span>₹{receipt.amount.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="pt-3 flex items-center justify-between text-[10px] text-slate-600">
                        <span>WALLET BAL: ₹{receipt.remainingBalance.toLocaleString('en-IN')}</span>
                        <span className="font-bold text-green-700">SETTLED ✓</span>
                      </div>
                    </ReceiptPrinter.Paper>
                  </ReceiptPrinter.Output>
                </ReceiptPrinter.Root>

                <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyTxnRef}
                      className="btn-secondary text-xs py-2 px-3"
                    >
                      {copiedRef ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedRef ? 'Copied' : 'Copy Ref'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="btn-secondary text-xs py-2 px-3"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </div>
                  <TactileButton size="sm" onClick={closeWithdrawModal}>
                    <span>Done</span>
                  </TactileButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
