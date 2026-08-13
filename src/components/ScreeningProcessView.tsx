import React from 'react';
import { ActiveTab, RAGStepProgress } from '../types';
import { 
  Cpu, 
  Layers, 
  Database, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  Loader2, 
  ArrowRight,
  ShieldCheck,
  FileText
} from 'lucide-react';

interface ScreeningProcessViewProps {
  progress: RAGStepProgress;
  candidateCount: number;
  setActiveTab: (tab: ActiveTab) => void;
  hasResults: boolean;
}

export const ScreeningProcessView: React.FC<ScreeningProcessViewProps> = ({
  progress,
  candidateCount,
  setActiveTab,
  hasResults
}) => {
  const steps = [
    {
      id: 'extracting',
      title: '1. Text Extraction & Cleaning',
      desc: 'Extracting plain text from PDF and DOCX files',
      icon: <FileText className="w-4 h-4" />
    },
    {
      id: 'chunking',
      title: '2. Semantic Resume Chunking',
      desc: 'Dividing resume content into structured sections (Skills, Experience, Education)',
      icon: <Layers className="w-4 h-4" />
    },
    {
      id: 'embedding',
      title: '3. Vector Embeddings Generation',
      desc: 'Generating high-dimensional semantic vector embeddings via Gemini embedding model',
      icon: <Database className="w-4 h-4" />
    },
    {
      id: 'vector_search',
      title: '4. Cosine Similarity Vector Retrieval',
      desc: 'Retrieving top relevant resume chunks matching the Job Description requirements',
      icon: <Search className="w-4 h-4" />
    },
    {
      id: 'gemini_eval',
      title: '5. Unbiased Gemini AI Evaluation',
      desc: 'Evaluating candidate qualifications against retrieved context & generating matching scores',
      icon: <Sparkles className="w-4 h-4" />
    }
  ];

  const getStepStatus = (stepId: string) => {
    const order = ['extracting', 'chunking', 'embedding', 'vector_search', 'gemini_eval', 'complete'];
    const currentIndex = order.indexOf(progress.step);
    const stepIndex = order.indexOf(stepId);

    if (progress.step === 'complete') return 'completed';
    if (currentIndex === stepIndex) return 'current';
    if (currentIndex > stepIndex) return 'completed';
    return 'pending';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Main Process Box */}
      <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            RAG Resume Screening Engine in Action
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Processing {candidateCount} candidate resume(s) through vector retrieval and Gemini AI matching.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>{progress.message}</span>
            <span className="text-blue-600 font-bold">{progress.progressPercent}%</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progress.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Pipeline Steps Tracker */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          {steps.map((step) => {
            const status = getStepStatus(step.id);
            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                  status === 'current'
                    ? 'bg-blue-50/70 border-blue-300 shadow-xs'
                    : status === 'completed'
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-slate-50/50 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                      status === 'completed'
                        ? 'bg-emerald-600 text-white'
                        : status === 'current'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : status === 'current' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      step.icon
                    )}
                  </div>

                  <div>
                    <h4 className={`text-xs font-bold ${
                      status === 'current' ? 'text-blue-900' : status === 'completed' ? 'text-emerald-950' : 'text-slate-700'
                    }`}>
                      {step.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{step.desc}</p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {status === 'completed' && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Done
                    </span>
                  )}
                  {status === 'current' && (
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full animate-pulse">
                      Processing...
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Completion CTA */}
        {hasResults && progress.step === 'complete' && (
          <div className="pt-4 border-t border-slate-100 text-center space-y-3">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>RAG Screening Engine completed successfully! Candidate analyses ready.</span>
            </div>
            <button
              onClick={() => setActiveTab('results')}
              id="view-results-after-screening-btn"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              View Screening Results & Rankings <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Fair Screening Commitment */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Strict qualification matching enforced. Demographic data excluded from vector retrieval.</span>
        </div>
      </div>
    </div>
  );
};
