import React from 'react';
import { ActiveTab, CandidateResume, JobDescription } from '../types';
import { 
  FileText, 
  Upload, 
  Cpu, 
  Search, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  ArrowRight,
  Database,
  Layers,
  Zap,
  BarChart2
} from 'lucide-react';

interface DashboardViewProps {
  jd: JobDescription | null;
  candidates: CandidateResume[];
  hasResults: boolean;
  setActiveTab: (tab: ActiveTab) => void;
  onLoadSamples: () => void;
  onScreenResumes: () => void;
  isProcessing: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  jd,
  candidates,
  hasResults,
  setActiveTab,
  onLoadSamples,
  onScreenResumes,
  isProcessing
}) => {
  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-950 text-white rounded-2xl p-6 md:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full border border-blue-400/30 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-blue-300" />
            AI Retrieval-Augmented Generation (RAG) Architecture
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Unbiased, Explainable AI Resume Screening
          </h2>
          <p className="text-blue-100/90 text-sm md:text-base leading-relaxed">
            Match candidate resumes against job requirements using vector embedding similarity search and Gemini AI. 
            Review exact retrieved resume evidence chunks with zero non-qualification bias.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('jd')}
              id="dashboard-start-jd-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs md:text-sm rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              1. Add Job Description
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              id="dashboard-start-upload-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs md:text-sm rounded-xl transition-all border border-white/20 backdrop-blur-sm cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              2. Upload Resumes
            </button>
            {candidates.length > 0 && jd && (
              <button
                onClick={onScreenResumes}
                disabled={isProcessing}
                id="dashboard-screen-now-btn"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs md:text-sm rounded-xl transition-all shadow-md cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Screen Resumes Now ({candidates.length})
              </button>
            )}
            {(!jd || candidates.length === 0) && (
              <button
                onClick={onLoadSamples}
                id="dashboard-load-samples-btn"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold text-xs md:text-sm rounded-xl transition-all border border-amber-400/30 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Quick Demo: Load Sample Data
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Current Status Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Job Description Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="p-2 bg-blue-50 text-blue-600 rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-blue-100">
                <FileText className="w-4 h-4" />
                Job Description
              </span>
              {jd ? (
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Ready
                </span>
              ) : (
                <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Missing
                </span>
              )}
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1 truncate">
              {jd ? jd.title : 'No Job Description Set'}
            </h3>
            <p className="text-xs text-slate-500 line-clamp-2">
              {jd ? jd.rawText : 'Paste or choose a sample Job Description to configure screening rules.'}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {jd?.analyzedData ? `${jd.analyzedData.requiredSkills.length} key skills extracted` : 'Pending analysis'}
            </span>
            <button
              onClick={() => setActiveTab('jd')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
            >
              {jd ? 'Edit JD' : 'Add JD'} <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Uploaded Resumes Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-indigo-100">
                <Upload className="w-4 h-4" />
                Candidate Resumes
              </span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                candidates.length > 0
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {candidates.length} Uploaded
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">
              {candidates.length > 0 ? `${candidates.length} Candidate(s) Loaded` : 'No Resumes Uploaded'}
            </h3>
            <p className="text-xs text-slate-500 line-clamp-2">
              {candidates.length > 0
                ? candidates.map(c => c.candidateName).join(', ')
                : 'Upload PDF, DOCX, or TXT candidate resumes for automated RAG screening.'}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              Supports PDF & DOCX
            </span>
            <button
              onClick={() => setActiveTab('upload')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
            >
              Manage Resumes <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Screening Results Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="p-2 bg-amber-50 text-amber-700 rounded-xl font-semibold text-xs flex items-center gap-1.5 border border-amber-200">
                <BarChart2 className="w-4 h-4" />
                Matching Results
              </span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                hasResults
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {hasResults ? 'Available' : 'Not Screened'}
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">
              {hasResults ? 'RAG Analysis Complete' : 'Ready to Screen'}
            </h3>
            <p className="text-xs text-slate-500 line-clamp-2">
              {hasResults
                ? 'Candidate rankings, match percentages, category breakdowns, and RAG evidence available.'
                : 'Configure Job Description and Upload Resumes to trigger full AI screening.'}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
            {hasResults ? (
              <button
                onClick={() => setActiveTab('results')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                View Analysis <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <button
                onClick={onScreenResumes}
                disabled={!jd || candidates.length === 0 || isProcessing}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  jd && candidates.length > 0 && !isProcessing
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                Run RAG Screening
              </button>
            )}
          </div>
        </div>
      </div>

      {/* RAG Workflow Visual Explanation Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-600" />
            Retrieval-Augmented Generation (RAG) Pipeline Architecture
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            How our system guarantees unbiased, explainable, and context-verified candidate evaluation:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative">
          {/* Step 1 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center mb-2">
              1
            </div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-blue-600" /> Document Parsing
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              Extract raw text from PDF & DOCX resumes and Job Descriptions without formatting loss.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center mb-2">
              2
            </div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-blue-600" /> Semantic Chunking
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              Divide resumes into structured chunks (Skills, Work Experience, Education, Projects).
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center mb-2">
              3
            </div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-blue-600" /> Vector Indexing
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              Generate embeddings for text chunks and store them in high-dimensional vector space.
            </p>
          </div>

          {/* Step 4 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative">
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center mb-2">
              4
            </div>
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-blue-600" /> Context Retrieval
            </h4>
            <p className="text-[11px] text-slate-500 mt-1 leading-snug">
              Perform cosine similarity search to retrieve top relevant resume evidence for the JD.
            </p>
          </div>

          {/* Step 5 */}
          <div className="bg-slate-50 p-4 rounded-xl border border-blue-300 relative bg-gradient-to-br from-blue-50 to-indigo-50">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center mb-2">
              5
            </div>
            <h4 className="text-xs font-bold text-blue-900 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Gemini Evaluation
            </h4>
            <p className="text-[11px] text-blue-900/80 mt-1 leading-snug">
              Gemini evaluates strictly using retrieved evidence. Outputs candidate scores & match insights.
            </p>
          </div>
        </div>

        {/* AI Fairness Commitment Banner */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-900">
              Strict Qualification-Based AI Rules & Anti-Bias Shield
            </p>
            <p className="text-slate-500 leading-relaxed">
              This screening agent evaluates candidates <strong>exclusively</strong> on skills, experience, education, and project qualifications retrieved from the resume. Personal demographic factors (age, gender, race, religion, photo, or nationality) are strictly excluded from ranking algorithms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
