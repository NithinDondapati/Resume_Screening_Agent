import React, { useState } from 'react';
import { CandidateResult } from '../types';
import { 
  X, 
  UserCheck, 
  Check, 
  AlertTriangle, 
  Briefcase, 
  GraduationCap, 
  FolderKanban, 
  Award, 
  Printer, 
  ShieldCheck,
  Search,
  Mail,
  Send,
  Copy,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface CandidateDetailModalProps {
  candidate: CandidateResult | null;
  onClose: () => void;
  onInspectEvidence: (candidate: CandidateResult) => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  onClose,
  onInspectEvidence
}) => {
  const [showEmailComposer, setShowEmailComposer] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [emailTo, setEmailTo] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [sendSuccessMsg, setSendSuccessMsg] = useState<string>('');

  // Derive email default values based on candidate recommendation status
  const getInitialEmailData = React.useCallback(() => {
    if (!candidate) return { recipient: '', subject: '', body: '' };

    let recipient = candidate.candidateEmail || '';
    if (!recipient && candidate.retrievedEvidence && candidate.retrievedEvidence.length > 0) {
      const text = candidate.retrievedEvidence.map(e => e.snippet).join(' ');
      const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (match) {
        recipient = match[0].toLowerCase();
      }
    }
    if (!recipient) {
      const allText = `${candidate.candidateName} ${candidate.matchSummary} ${candidate.experienceAnalysis} ${candidate.educationAnalysis} ${candidate.projectAnalysis} ${candidate.recommendationReason}`;
      const match = allText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (match) {
        recipient = match[0].toLowerCase();
      }
    }
    if (!recipient) {
      recipient = `${candidate.candidateName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@example.com`;
    }

    const name = candidate.candidateName;
    const score = candidate.overallMatchScore;
    const rec = candidate.recommendation;

    let subject = '';
    let body = '';

    if (rec === 'Strong Match') {
      subject = `Interview Invitation: Candidate Application - ${name}`;
      body = `Hi ${name},

Thank you for your interest in our position. Following our automated resume qualification assessment, your profile achieved a Strong Match score of ${score}%.

We were very impressed by your background and key skills. We would like to invite you for an initial interview to discuss your experience and potential fit with our team.

Please let us know your availability over the upcoming days for a 30-minute introductory call.

Best regards,
Recruiting Team`;
    } else if (rec === 'Good Match') {
      subject = `Application Status Update: Moving Forward - ${name}`;
      body = `Hi ${name},

Thank you for submitting your resume. Our screening process evaluated your profile as a Good Match (${score}% Match Score) for our technical requirements.

We would like to schedule a short introductory call to learn more about your experience and career objectives.

Please reply with a few convenient dates and times that work for you.

Best regards,
Recruiting Team`;
    } else if (rec === 'Moderate Match') {
      subject = `Follow-Up regarding your Job Application - ${name}`;
      body = `Hi ${name},

Thank you for applying for our position. Our screening indicates a Moderate Match (${score}% Match Score) with our requirements.

To help us better evaluate your application, could you please share any additional details or work samples regarding: ${candidate.missingSkills && candidate.missingSkills.length > 0 ? candidate.missingSkills.join(', ') : 'our key technical criteria'}?

We appreciate your time and look forward to hearing from you.

Best regards,
Recruiting Team`;
    } else {
      subject = `Update Regarding Your Application - ${name}`;
      body = `Hi ${name},

Thank you for taking the time to apply for our position.

After reviewing your qualifications against our current position requirements (${score}% Match Score), we have decided to move forward with other candidates whose experience more closely matches our immediate technical needs.

We truly appreciate your interest in our company and wish you all the best in your job search.

Best regards,
Recruiting Team`;
    }

    return { recipient, subject, body };
  }, [candidate]);

  React.useEffect(() => {
    if (candidate) {
      const data = getInitialEmailData();
      setEmailTo(data.recipient);
      setEmailSubject(data.subject);
      setEmailBody(data.body);
    }
  }, [candidate, getInitialEmailData]);

  if (!candidate) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleOpenMailTo = () => {
    const mailtoUrl = `mailto:${encodeURIComponent(emailTo)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    try {
      const a = document.createElement('a');
      a.href = mailtoUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setSendSuccessMsg('Mail app triggered successfully!');
      setTimeout(() => setSendSuccessMsg(''), 4000);
    } catch (e) {
      console.warn('Mailto fallback:', e);
      window.open(mailtoUrl, '_blank');
    }
  };

  const handleOpenGmail = () => {
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailTo)}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(gmailUrl, '_blank');
    setSendSuccessMsg('Opened Gmail composer in new tab!');
    setTimeout(() => setSendSuccessMsg(''), 4000);
  };

  const handleOpenOutlook = () => {
    const outlookUrl = `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(emailTo)}&subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(outlookUrl, '_blank');
    setSendSuccessMsg('Opened Outlook composer in new tab!');
    setTimeout(() => setSendSuccessMsg(''), 4000);
  };

  const handleCopyEmailText = () => {
    const textToCopy = `To: ${emailTo}\nSubject: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setSendSuccessMsg('Email copied to clipboard!');
    setTimeout(() => {
      setCopied(false);
      setSendSuccessMsg('');
    }, 3000);
  };

  const getRecBadge = (rec: string) => {
    switch (rec) {
      case 'Strong Match': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Good Match': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Moderate Match': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-rose-100 text-rose-800 border-rose-300';
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:p-0 print:bg-white print:fixed print:inset-0">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 print:shadow-none print:border-none print:max-h-none print:w-full">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl print:bg-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
              {candidate.rank ? `#${candidate.rank}` : candidate.candidateName.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                {candidate.candidateName}
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getRecBadge(candidate.recommendation)}`}>
                  {candidate.recommendation}
                </span>
              </h3>
              <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                <span className="flex items-center gap-1 text-slate-700 font-medium bg-slate-200/80 px-2 py-0.5 rounded-md">
                  <Mail className="w-3 h-3 text-blue-600" /> {emailTo}
                </span>
                <span>• RAG Qualification Analysis</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={() => {
                setShowEmailComposer(prev => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer shadow-xs"
              title="Open pre-formatted mail-to template for candidate"
            >
              <Mail className="w-3.5 h-3.5 text-white" /> Email Candidate
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" /> Print
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Email Composer Drawer / Box */}
          {showEmailComposer && (
            <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-2xl space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-blue-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      Pre-formatted Email ({candidate.recommendation})
                    </h4>
                    <p className="text-xs text-slate-500">
                      Auto-generated response customized for {candidate.candidateName} based on match evaluation.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowEmailComposer(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-white/60 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">To (Candidate Email):</label>
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="candidate@example.com"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subject:</label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Message Body:</label>
                  <textarea
                    rows={8}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs text-slate-800 leading-relaxed"
                  />
                </div>
              </div>

              {sendSuccessMsg && (
                <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between animate-in fade-in">
                  <span className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" /> {sendSuccessMsg}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={handleCopyEmailText}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl font-medium text-xs transition-colors cursor-pointer shadow-2xs"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                  {copied ? 'Copied Message!' : 'Copy to Clipboard'}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleOpenGmail}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
                    title="Open in Gmail web composer"
                  >
                    <Mail className="w-3.5 h-3.5" /> Gmail <ExternalLink className="w-3 h-3 opacity-80" />
                  </button>

                  <button
                    onClick={handleOpenOutlook}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
                    title="Open in Outlook web composer"
                  >
                    <Mail className="w-3.5 h-3.5" /> Outlook <ExternalLink className="w-3 h-3 opacity-80" />
                  </button>

                  <button
                    onClick={handleOpenMailTo}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/20"
                    title="Trigger system default mail app (mailto:)"
                  >
                    <Send className="w-3.5 h-3.5" /> Mail App (mailto) <ExternalLink className="w-3 h-3 opacity-80" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Match Score Header Box */}
          <div className="p-5 bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                Matching Assessment
              </span>
              <h4 className="text-xl font-bold text-white mt-0.5">{candidate.matchSummary}</h4>
            </div>

            <div className="bg-white/10 backdrop-blur-xs p-3 rounded-xl border border-white/20 text-center shrink-0">
              <span className="text-3xl font-black text-white block">{candidate.overallMatchScore}%</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Overall Score</span>
            </div>
          </div>

          {/* Category Scores */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Category Performance Breakdown</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Skills Match</span>
                  <span className="text-blue-600">{candidate.categoryScores.skillsMatch}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${candidate.categoryScores.skillsMatch}%` }} />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Experience Match</span>
                  <span className="text-blue-600">{candidate.categoryScores.experienceMatch}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${candidate.categoryScores.experienceMatch}%` }} />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Education Match</span>
                  <span className="text-blue-600">{candidate.categoryScores.educationMatch}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${candidate.categoryScores.educationMatch}%` }} />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Projects Match</span>
                  <span className="text-blue-600">{candidate.categoryScores.projectsMatch}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${candidate.categoryScores.projectsMatch}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Skills Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" /> Verified Matched Skills
              </span>
              <div className="flex flex-wrap gap-1.5">
                {candidate.matchedSkills.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white text-emerald-800 font-semibold text-xs rounded border border-emerald-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Missing / Unmentioned Skills
              </span>
              <div className="flex flex-wrap gap-1.5">
                {candidate.missingSkills.length > 0 ? (
                  candidate.missingSkills.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white text-amber-800 font-semibold text-xs rounded border border-amber-300">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-emerald-700 font-medium">None! All key skills present.</span>
                )}
              </div>
            </div>
          </div>

          {/* Qualitative Details */}
          <div className="space-y-3">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <Briefcase className="w-4 h-4 text-blue-600" /> Work Experience Evaluation
              </span>
              <p className="text-xs text-slate-600 leading-relaxed">{candidate.experienceAnalysis}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <GraduationCap className="w-4 h-4 text-blue-600" /> Academic & Education Analysis
              </span>
              <p className="text-xs text-slate-600 leading-relaxed">{candidate.educationAnalysis}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <FolderKanban className="w-4 h-4 text-blue-600" /> Portfolio & Technical Projects
              </span>
              <p className="text-xs text-slate-600 leading-relaxed">{candidate.projectAnalysis}</p>
            </div>
          </div>

          {/* Recommendation Box */}
          <div className="p-4 bg-slate-900 text-white rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">Recommendation & Justification</span>
              <button
                onClick={() => setShowEmailComposer(true)}
                className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-white font-semibold cursor-pointer underline"
              >
                <Mail className="w-3.5 h-3.5" /> Draft Email for {candidate.recommendation}
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{candidate.recommendationReason}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white rounded-b-2xl print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onInspectEvidence(candidate);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold text-xs rounded-xl cursor-pointer"
            >
              <Search className="w-4 h-4 text-blue-600" /> Inspect RAG Evidence
            </button>

            <button
              onClick={() => setShowEmailComposer(prev => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
            >
              <Mail className="w-4 h-4 text-slate-600" /> Email Candidate
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs rounded-xl cursor-pointer"
          >
            Close Detail
          </button>
        </div>
      </div>
    </div>
  );
};

