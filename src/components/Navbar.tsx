import React from 'react';
import { ActiveTab } from '../types';
import { 
  Briefcase, 
  FileText, 
  Upload, 
  Cpu, 
  UserCheck, 
  BarChart3, 
  RotateCcw, 
  Sparkles,
  Bot
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  candidateCount: number;
  hasJd: boolean;
  hasResults: boolean;
  onReset: () => void;
  onLoadSamples: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  candidateCount,
  hasJd,
  hasResults,
  onReset,
  onLoadSamples
}) => {
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number | string; disabled?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <Bot className="w-4 h-4" /> },
    { id: 'jd', label: 'Job Description', icon: <FileText className="w-4 h-4" />, badge: hasJd ? 'Ready' : undefined },
    { id: 'upload', label: 'Resume Upload', icon: <Upload className="w-4 h-4" />, badge: candidateCount > 0 ? candidateCount : undefined },
    { id: 'screening', label: 'Screening', icon: <Cpu className="w-4 h-4" /> },
    { id: 'results', label: 'Candidate Results', icon: <UserCheck className="w-4 h-4" />, disabled: !hasResults },
    { id: 'comparison', label: 'Candidate Comparison', icon: <BarChart3 className="w-4 h-4" />, disabled: !hasResults },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Header Row */}
        <div className="flex items-center justify-between h-16 border-b border-slate-100 py-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-sm">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-tight flex items-center gap-2">
                Resume Screening Agent
                <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                  RAG Powered
                </span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                AI-powered Resume and Job Description Matching using RAG
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onLoadSamples}
              id="load-sample-data-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
              title="Load sample JD and candidate resumes to quickly test the screening agent"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample Data
            </button>
            <button
              onClick={onReset}
              id="reset-app-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors cursor-pointer"
              title="Reset current JD and uploaded resumes"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 no-scrollbar" aria-label="Tabs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => !tab.disabled && setActiveTab(tab.id)}
                disabled={tab.disabled}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-xs'
                    : tab.disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                      isActive
                        ? 'bg-white text-blue-700'
                        : 'bg-blue-100 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
