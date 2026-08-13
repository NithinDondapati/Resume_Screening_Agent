import React, { useState } from 'react';
import { ActiveTab, CandidateResult, RecommendationType } from '../types';
import { 
  UserCheck, 
  Sparkles, 
  Check, 
  Search, 
  GraduationCap, 
  Briefcase, 
  FolderKanban, 
  BarChart3, 
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Play,
  Bookmark,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowUpDown,
  Upload
} from 'lucide-react';

interface CandidateResultsViewProps {
  results: CandidateResult[];
  setActiveTab: (tab: ActiveTab) => void;
  onInspectEvidence: (candidate: CandidateResult) => void;
  onSelectCandidateDetail: (candidate: CandidateResult) => void;
  onRunScreening?: () => void;
  isProcessing?: boolean;
}

export const CandidateResultsView: React.FC<CandidateResultsViewProps> = ({
  results,
  setActiveTab,
  onInspectEvidence,
  onSelectCandidateDetail,
  onRunScreening,
  isProcessing = false
}) => {
  const [filterRec, setFilterRec] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'score' | 'skills' | 'exp' | 'name'>('score');
  const [candidateStatuses, setCandidateStatuses] = useState<Record<string, 'shortlisted' | 'rejected' | 'pending'>>({});
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const handleStatusChange = (id: string, status: 'shortlisted' | 'rejected' | 'pending') => {
    setCandidateStatuses(prev => ({
      ...prev,
      [id]: prev[id] === status ? 'pending' : status
    }));
  };

  const toggleExpand = (id: string) => {
    setExpandedCards(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getRecommendationBadge = (rec: RecommendationType) => {
    switch (rec) {
      case 'Strong Match':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Good Match':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Moderate Match':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Low Match':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score >= 70) return 'text-blue-700 bg-blue-50 border-blue-200';
    if (score >= 60) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-rose-700 bg-rose-50 border-rose-200';
  };

  // Filter & Sort
  const filteredResults = results
    .filter(r => {
      if (filterRec !== 'all' && r.recommendation !== filterRec) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const nameMatch = r.candidateName.toLowerCase().includes(query);
        const skillMatch = r.matchedSkills.some(s => s.toLowerCase().includes(query));
        const summaryMatch = r.matchSummary.toLowerCase().includes(query);
        return nameMatch || skillMatch || summaryMatch;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'score') return b.overallMatchScore - a.overallMatchScore;
      if (sortBy === 'skills') return b.categoryScores.skillsMatch - a.categoryScores.skillsMatch;
      if (sortBy === 'exp') return b.categoryScores.experienceMatch - a.categoryScores.experienceMatch;
      if (sortBy === 'name') return a.candidateName.localeCompare(b.candidateName);
      return 0;
    });

  // Empty State if no screening results exist yet
  if (results.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-4 max-w-2xl mx-auto my-12">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center mx-auto shadow-xs">
            <UserCheck className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">No Candidate Screening Results Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Run the AI screening pipeline to evaluate candidate resumes against your Job Description using semantic vector retrieval and RAG context evaluation.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {onRunScreening && (
              <button
                onClick={onRunScreening}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-white" />
                {isProcessing ? 'Screening Candidate Pool...' : 'Run RAG AI Screening Now'}
              </button>
            )}

            <button
              onClick={() => setActiveTab('upload')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              Upload / Manage Resumes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Summary Metrics
  const strongCount = results.filter(r => r.recommendation === 'Strong Match').length;
  const goodCount = results.filter(r => r.recommendation === 'Good Match').length;
  const avgScore = Math.round(results.reduce((acc, curr) => acc + curr.overallMatchScore, 0) / results.length);

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Evaluated</span>
            <span className="text-xl font-black text-slate-900">{results.length} Candidates</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Strong / Good Matches</span>
            <span className="text-xl font-black text-emerald-700">{strongCount + goodCount} Candidates</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Avg Pool Match Score</span>
            <span className="text-xl font-black text-indigo-700">{avgScore}%</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Top Ranked</span>
            <span className="text-sm font-bold text-slate-900 truncate max-w-[130px] block">
              {results[0]?.candidateName || 'N/A'}
            </span>
          </div>
          <button
            onClick={() => setActiveTab('comparison')}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shrink-0"
          >
            Compare Matrix
          </button>
        </div>
      </div>

      {/* Header & Filter Controls Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-blue-600" />
              Candidate Screening Results & Evaluation Cards
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              RAG vector context matched against job requirements with explainable scoring breakdown.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRunScreening && (
              <button
                onClick={onRunScreening}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                {isProcessing ? 'Re-screening...' : 'Re-run Screening'}
              </button>
            )}

            <button
              onClick={() => setActiveTab('comparison')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5" /> Compare Matrix
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by candidate name or skill..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filter Pills & Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setFilterRec('all')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filterRec === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({results.length})
              </button>
              <button
                onClick={() => setFilterRec('Strong Match')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filterRec === 'Strong Match' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Strong
              </button>
              <button
                onClick={() => setFilterRec('Good Match')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filterRec === 'Good Match' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Good
              </button>
              <button
                onClick={() => setFilterRec('Moderate Match')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  filterRec === 'Moderate Match' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Moderate
              </button>
            </div>

            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <ArrowUpDown className="w-3 h-3" /> Sort:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="score">Overall Score</option>
                <option value="skills">Skills Score</option>
                <option value="exp">Experience Score</option>
                <option value="name">Candidate Name</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Filtered Candidate Cards List */}
      <div className="space-y-6">
        {filteredResults.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">No candidates match your search filter criteria.</p>
            <button
              onClick={() => { setSearchQuery(''); setFilterRec('all'); }}
              className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          filteredResults.map((cand) => {
            const isExpanded = expandedCards[cand.candidateId];
            const currentStatus = candidateStatuses[cand.candidateId] || 'pending';

            return (
              <div
                key={cand.candidateId}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-5 p-6 hover:border-blue-300 transition-all"
              >
                {/* Card Top Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
                      {cand.rank ? `#${cand.rank}` : cand.candidateName.charAt(0)}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{cand.candidateName}</h3>

                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getRecommendationBadge(cand.recommendation)}`}>
                          {cand.recommendation}
                        </span>

                        {currentStatus === 'shortlisted' && (
                          <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                            <Bookmark className="w-3 h-3 fill-emerald-600" /> Shortlisted
                          </span>
                        )}

                        {currentStatus === 'rejected' && (
                          <span className="text-[10px] font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full border border-rose-300">
                            Passed
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 mt-1 leading-snug">
                        {cand.matchSummary}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Score */}
                  <div className="flex items-center gap-3 self-start md:self-auto shrink-0">
                    <div className={`p-2.5 rounded-xl border text-center min-w-[95px] ${getScoreColor(cand.overallMatchScore)}`}>
                      <span className="text-2xl font-extrabold tracking-tight block">
                        {cand.overallMatchScore}%
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider block">
                        Match Score
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <button
                        onClick={() => onInspectEvidence(cand)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                        title="Inspect RAG evidence vector chunks"
                      >
                        <Search className="w-3.5 h-3.5 text-blue-600" />
                        RAG Evidence ({cand.retrievedEvidence.length})
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleStatusChange(cand.candidateId, 'shortlisted')}
                          className={`p-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            currentStatus === 'shortlisted' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                          title="Shortlist Candidate"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleStatusChange(cand.candidateId, 'rejected')}
                          className={`p-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            currentStatus === 'rejected' ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                          title="Pass / Reject Candidate"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => onSelectCandidateDetail(cand)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress Bars */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>Skills Match</span>
                      <span className="text-blue-600">{cand.categoryScores.skillsMatch}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.skillsMatch}%` }} />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>Experience</span>
                      <span className="text-blue-600">{cand.categoryScores.experienceMatch}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.experienceMatch}%` }} />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>Education</span>
                      <span className="text-blue-600">{cand.categoryScores.educationMatch}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.educationMatch}%` }} />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>Projects</span>
                      <span className="text-blue-600">{cand.categoryScores.projectsMatch}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.projectsMatch}%` }} />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>Responsibilities</span>
                      <span className="text-blue-600">{cand.categoryScores.jobResponsibilityMatch}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.jobResponsibilityMatch}%` }} />
                    </div>
                  </div>
                </div>

                {/* Skills Chips */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600" /> Matched Skills ({cand.matchedSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {cand.matchedSkills.map((skill, idx) => (
                        <span key={idx} className="px-2.5 py-0.5 bg-white text-emerald-800 text-xs font-semibold rounded-md border border-emerald-300 shadow-2xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Missing / Unmentioned Skills ({cand.missingSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {cand.missingSkills.length > 0 ? (
                        cand.missingSkills.map((skill, idx) => (
                          <span key={idx} className="px-2.5 py-0.5 bg-white text-amber-800 text-xs font-semibold rounded-md border border-amber-300 shadow-2xs">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-700 font-medium">None! All key skills identified.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Qualitative Analysis toggle */}
                <div className="pt-2">
                  <button
                    onClick={() => toggleExpand(cand.candidateId)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {isExpanded ? 'Hide Detailed Analyses' : 'Show Detailed Experience, Education & Project Analysis'}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 space-y-3 pt-3 border-t border-slate-100">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                          <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 text-blue-600" /> Experience Analysis
                          </span>
                          <p className="text-xs text-slate-600 leading-relaxed">{cand.experienceAnalysis}</p>
                        </div>

                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                          <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-blue-600" /> Education Analysis
                          </span>
                          <p className="text-xs text-slate-600 leading-relaxed">{cand.educationAnalysis}</p>
                        </div>

                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                          <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                            <FolderKanban className="w-3.5 h-3.5 text-blue-600" /> Project Analysis
                          </span>
                          <p className="text-xs text-slate-600 leading-relaxed">{cand.projectAnalysis}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Recommendation Reason Footer */}
                <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">
                      AI Recommendation Justification
                    </span>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {cand.recommendationReason}
                    </p>
                  </div>

                  <button
                    onClick={() => onSelectCandidateDetail(cand)}
                    className="inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Full Details <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
