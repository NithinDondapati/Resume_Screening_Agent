import React, { useState, useEffect, useMemo } from 'react';
import { CandidateResult } from '../types';
import { 
  BarChart3, 
  Search, 
  ArrowUpDown, 
  Download, 
  UserCheck, 
  Check, 
  ShieldCheck,
  ChevronRight,
  Columns,
  Table as TableIcon,
  Sparkles,
  AlertTriangle,
  Play,
  Upload,
  Trophy,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Award,
  ListFilter
} from 'lucide-react';

interface CandidateComparisonViewProps {
  results: CandidateResult[];
  onInspectEvidence: (candidate: CandidateResult) => void;
  onSelectCandidateDetail: (candidate: CandidateResult) => void;
  onRunScreening?: () => void;
  setActiveTab?: (tab: any) => void;
  isProcessing?: boolean;
}

export const CandidateComparisonView: React.FC<CandidateComparisonViewProps> = ({
  results,
  onInspectEvidence,
  onSelectCandidateDetail,
  onRunScreening,
  setActiveTab,
  isProcessing = false
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'cards' | 'grid'>('table');
  const [sortField, setSortField] = useState<'rank' | 'score' | 'skills' | 'exp' | 'edu'>('rank');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterRec, setFilterRec] = useState<string>('all');

  // Selected candidates for side-by-side comparison
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);

  // Keep selectedCandidateIds valid whenever results change
  useEffect(() => {
    if (results && results.length > 0) {
      const existingValidIds = selectedCandidateIds.filter(id => 
        results.some(r => r.candidateId === id)
      );

      if (existingValidIds.length > 0) {
        setSelectedCandidateIds(existingValidIds);
      } else {
        // Default to top 3 candidate IDs
        setSelectedCandidateIds(results.slice(0, 3).map(r => r.candidateId));
      }
    } else {
      setSelectedCandidateIds([]);
    }
  }, [results]);

  const toggleCandidateSelection = (id: string) => {
    if (selectedCandidateIds.includes(id)) {
      if (selectedCandidateIds.length === 1) return; // Keep at least 1 selected
      setSelectedCandidateIds(prev => prev.filter(cId => cId !== id));
    } else {
      if (selectedCandidateIds.length >= 4) {
        // Max 4 candidates for side-by-side view
        setSelectedCandidateIds(prev => [...prev.slice(1), id]);
      } else {
        setSelectedCandidateIds(prev => [...prev, id]);
      }
    }
  };

  const handleSelectTop3 = () => {
    setSelectedCandidateIds(results.slice(0, 3).map(r => r.candidateId));
  };

  const handleSelectAll = () => {
    setSelectedCandidateIds(results.slice(0, 4).map(r => r.candidateId));
  };

  // Filtered & Sorted Results for Matrix Table
  const sortedResults = useMemo(() => {
    return [...results]
      .filter(r => {
        if (filterRec !== 'all' && r.recommendation !== filterRec) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.candidateName.toLowerCase().includes(q) ||
          r.matchedSkills.some(s => s.toLowerCase().includes(q)) ||
          r.missingSkills.some(s => s.toLowerCase().includes(q)) ||
          r.matchSummary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let valA = 0;
        let valB = 0;

        if (sortField === 'rank') {
          valA = a.rank || 99;
          valB = b.rank || 99;
        } else if (sortField === 'score') {
          valA = a.overallMatchScore;
          valB = b.overallMatchScore;
        } else if (sortField === 'skills') {
          valA = a.categoryScores.skillsMatch;
          valB = b.categoryScores.skillsMatch;
        } else if (sortField === 'exp') {
          valA = a.categoryScores.experienceMatch;
          valB = b.categoryScores.experienceMatch;
        } else if (sortField === 'edu') {
          valA = a.categoryScores.educationMatch;
          valB = b.categoryScores.educationMatch;
        }

        if (sortOrder === 'asc') return valA - valB;
        return valB - valA;
      });
  }, [results, filterRec, searchQuery, sortField, sortOrder]);

  const toggleSort = (field: 'rank' | 'score' | 'skills' | 'exp' | 'edu') => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'rank' ? 'asc' : 'desc');
    }
  };

  // Top performers highlights across categories
  const topOverall = useMemo(() => {
    if (results.length === 0) return null;
    return [...results].sort((a, b) => b.overallMatchScore - a.overallMatchScore)[0];
  }, [results]);

  const topSkills = useMemo(() => {
    if (results.length === 0) return null;
    return [...results].sort((a, b) => b.categoryScores.skillsMatch - a.categoryScores.skillsMatch)[0];
  }, [results]);

  const topExp = useMemo(() => {
    if (results.length === 0) return null;
    return [...results].sort((a, b) => b.categoryScores.experienceMatch - a.categoryScores.experienceMatch)[0];
  }, [results]);

  const handleExportCsv = () => {
    const headers = [
      'Rank', 
      'Candidate Name', 
      'Overall Match %', 
      'Skills Match %', 
      'Experience Match %', 
      'Education Match %', 
      'Projects Match %',
      'Matched Skills',
      'Missing Skills',
      'Recommendation', 
      'Recommendation Reason'
    ];

    const rows = results.map(r => [
      r.rank || '',
      `"${r.candidateName.replace(/"/g, '""')}"`,
      `${r.overallMatchScore}%`,
      `${r.categoryScores.skillsMatch}%`,
      `${r.categoryScores.experienceMatch}%`,
      `${r.categoryScores.educationMatch}%`,
      `${r.categoryScores.projectsMatch}%`,
      `"${r.matchedSkills.join('; ').replace(/"/g, '""')}"`,
      `"${r.missingSkills.join('; ').replace(/"/g, '""')}"`,
      `"${r.recommendation}"`,
      `"${r.recommendationReason.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Candidate_Screening_Comparison_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRecBadge = (rec: string) => {
    switch (rec) {
      case 'Strong Match': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Good Match': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Moderate Match': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-rose-100 text-rose-800 border-rose-300';
    }
  };

  // Selected candidates for side-by-side mode
  const selectedCandidates = useMemo(() => {
    const found = results.filter(r => selectedCandidateIds.includes(r.candidateId));
    if (found.length === 0 && results.length > 0) {
      return results.slice(0, 3);
    }
    return found;
  }, [results, selectedCandidateIds]);

  // Empty State if no screening results exist yet
  if (results.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs text-center space-y-4 max-w-2xl mx-auto my-12">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center mx-auto shadow-xs">
            <BarChart3 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">No Candidate Data Available for Comparison</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Once candidates are screened against the Job Description, you can view comparative matrix rankings, side-by-side category score analyses, skill gap matrices, and export CSV reports.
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
                {isProcessing ? 'Screening Candidates...' : 'Run RAG AI Screening'}
              </button>
            )}

            {setActiveTab && (
              <button
                onClick={() => setActiveTab('upload')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-slate-600" />
                Upload Resumes
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Category Performers Highlight Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topOverall && (
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-4 rounded-2xl border border-blue-800 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-amber-300 tracking-wider">
                <Trophy className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> Top Overall Fit
              </span>
              <h4 className="text-base font-extrabold text-white">{topOverall.candidateName}</h4>
              <p className="text-xs text-blue-200">Match Score: <strong>{topOverall.overallMatchScore}%</strong> • Rank #{topOverall.rank || 1}</p>
            </div>
            <button
              onClick={() => onSelectCandidateDetail(topOverall)}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 transition-colors cursor-pointer shrink-0"
            >
              View Profile
            </button>
          </div>
        )}

        {topSkills && (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-emerald-700 tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Top Skills Match
              </span>
              <h4 className="text-base font-bold text-slate-900">{topSkills.candidateName}</h4>
              <p className="text-xs text-slate-500">Skills Match: <strong className="text-emerald-700">{topSkills.categoryScores.skillsMatch}%</strong> ({topSkills.matchedSkills.length} skills)</p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 font-extrabold text-xs flex items-center justify-center border border-emerald-200">
              {topSkills.categoryScores.skillsMatch}%
            </span>
          </div>
        )}

        {topExp && (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-indigo-700 tracking-wider">
                <Award className="w-3.5 h-3.5 text-indigo-600" /> Highest Experience
              </span>
              <h4 className="text-base font-bold text-slate-900">{topExp.candidateName}</h4>
              <p className="text-xs text-slate-500">Experience Match: <strong className="text-indigo-700">{topExp.categoryScores.experienceMatch}%</strong></p>
            </div>
            <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 font-extrabold text-xs flex items-center justify-center border border-indigo-200">
              {topExp.categoryScores.experienceMatch}%
            </span>
          </div>
        )}
      </div>

      {/* Header Controls Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Candidate Comparison Matrix & Ranking
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Compare fit scores, category breakdowns, matched skills, and RAG vector evidence side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5 text-blue-600" /> Matrix Table
            </button>

            <button
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                viewMode === 'cards' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns className="w-3.5 h-3.5 text-indigo-600" /> Side-by-Side Cards ({selectedCandidates.length})
            </button>

            <button
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5 text-emerald-600" /> Detailed Grid
            </button>
          </div>

          <button
            onClick={handleExportCsv}
            id="export-csv-report-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            <Download className="w-4 h-4" /> Export CSV Report
          </button>
        </div>
      </div>

      {/* MATRIX TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4">
          {/* Table Search & Filter Header */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidate name or skill..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Filter:
              </span>
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                {['all', 'Strong Match', 'Good Match', 'Moderate Match', 'Low Match'].map(recKey => (
                  <button
                    key={recKey}
                    onClick={() => setFilterRec(recKey)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                      filterRec === recKey ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {recKey === 'all' ? 'All Candidates' : recKey.replace(' Match', '')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                  <th
                    onClick={() => toggleSort('rank')}
                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      Rank <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Candidate</th>
                  <th
                    onClick={() => toggleSort('score')}
                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      Overall Match <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('skills')}
                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      Skills Match <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('exp')}
                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      Experience <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('edu')}
                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-1">
                      Education <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4">Recommendation</th>
                  <th className="py-3.5 px-4 text-right">Side-by-Side / Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sortedResults.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 font-medium">
                      No candidate results match your current search or filter query.
                    </td>
                  </tr>
                ) : (
                  sortedResults.map((cand) => {
                    const isSelectedForCompare = selectedCandidateIds.includes(cand.candidateId);

                    return (
                      <tr key={cand.candidateId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 font-bold text-slate-900">
                          <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center font-extrabold text-xs">
                            #{cand.rank || 1}
                          </span>
                        </td>

                        <td className="py-4 px-4 font-bold text-slate-900">
                          <div>
                            <span className="text-sm block text-slate-900">{cand.candidateName}</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {cand.matchedSkills.slice(0, 3).map((sk, idx) => (
                                <span key={idx} className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
                                  {sk}
                                </span>
                              ))}
                              {cand.matchedSkills.length > 3 && (
                                <span className="text-[10px] text-slate-400 font-medium">+{cand.matchedSkills.length - 3}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900 min-w-[35px]">
                              {cand.overallMatchScore}%
                            </span>
                            <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full"
                                style={{ width: `${cand.overallMatchScore}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 font-semibold text-slate-700">
                          <div className="flex items-center gap-1.5">
                            <span className="min-w-[28px]">{cand.categoryScores.skillsMatch}%</span>
                            <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${cand.categoryScores.skillsMatch}%` }} />
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 font-semibold text-slate-700">
                          <div className="flex items-center gap-1.5">
                            <span className="min-w-[28px]">{cand.categoryScores.experienceMatch}%</span>
                            <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-teal-500 rounded-full" style={{ width: `${cand.categoryScores.experienceMatch}%` }} />
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 font-semibold text-slate-700">
                          {cand.categoryScores.educationMatch}%
                        </td>

                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${getRecBadge(cand.recommendation)}`}>
                            {cand.recommendation}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => toggleCandidateSelection(cand.candidateId)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border cursor-pointer transition-colors ${
                                isSelectedForCompare
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                              }`}
                              title="Toggle candidate for Side-by-Side comparison"
                            >
                              {isSelectedForCompare ? '✓ Comparing' : '+ Compare'}
                            </button>

                            <button
                              onClick={() => onInspectEvidence(cand)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Inspect RAG vector evidence"
                            >
                              <Search className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => onSelectCandidateDetail(cand)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition-colors cursor-pointer text-xs"
                            >
                              Details <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Displaying {sortedResults.length} candidate(s)</span>
            <span className="flex items-center gap-1 font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" /> RAG Semantic Vector Retrievability Audit Trail Active
            </span>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE CARDS VIEW */}
      {viewMode === 'cards' && (
        <div className="space-y-6">
          {/* Candidate Selector Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Select Candidates to Compare Side-by-Side ({selectedCandidates.length} Selected):
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSelectTop3}
                  className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                >
                  Select Top 3
                </button>
                <button
                  onClick={handleSelectAll}
                  className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                >
                  Select Top 4
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {results.map((cand) => {
                const isSelected = selectedCandidateIds.includes(cand.candidateId);

                return (
                  <button
                    key={cand.candidateId}
                    onClick={() => toggleCandidateSelection(cand.candidateId)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>#{cand.rank || 1} {cand.candidateName}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                      isSelected ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-800'
                    }`}>
                      {cand.overallMatchScore}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side-by-Side Columns Grid */}
          <div className={`grid grid-cols-1 ${
            selectedCandidates.length === 2 ? 'md:grid-cols-2' : selectedCandidates.length === 3 ? 'md:grid-cols-3' : selectedCandidates.length >= 4 ? 'md:grid-cols-4' : 'grid-cols-1'
          } gap-6`}>
            {selectedCandidates.map((cand) => (
              <div
                key={cand.candidateId}
                className="bg-white rounded-2xl border-2 border-slate-200 shadow-xs p-5 space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Candidate Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-blue-600 tracking-wider">
                        Rank #{cand.rank || 1}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{cand.candidateName}</h3>
                      <span className={`inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getRecBadge(cand.recommendation)}`}>
                        {cand.recommendation}
                      </span>
                    </div>

                    <div className="text-right bg-blue-50 p-2.5 rounded-xl border border-blue-200 min-w-[65px]">
                      <span className="text-2xl font-black text-blue-700 block">{cand.overallMatchScore}%</span>
                      <span className="text-[9px] font-bold text-blue-600 uppercase block">Match Score</span>
                    </div>
                  </div>

                  {/* Category Breakdown Bars */}
                  <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Category Breakdown</span>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between font-medium">
                        <span>Skills Match:</span>
                        <span className="font-bold text-slate-900">{cand.categoryScores.skillsMatch}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${cand.categoryScores.skillsMatch}%` }} />
                      </div>

                      <div className="flex justify-between font-medium pt-1">
                        <span>Experience Match:</span>
                        <span className="font-bold text-slate-900">{cand.categoryScores.experienceMatch}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${cand.categoryScores.experienceMatch}%` }} />
                      </div>

                      <div className="flex justify-between font-medium pt-1">
                        <span>Education Match:</span>
                        <span className="font-bold text-slate-900">{cand.categoryScores.educationMatch}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-600 rounded-full" style={{ width: `${cand.categoryScores.educationMatch}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Matched Skills */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Matched Skills ({cand.matchedSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pr-1">
                      {cand.matchedSkills.map((s, idx) => (
                        <span key={idx} className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Missing Skills */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-amber-800 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5 text-amber-600" /> Missing Skills ({cand.missingSkills.length})
                    </span>
                    <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                      {cand.missingSkills.length > 0 ? (
                        cand.missingSkills.map((s, idx) => (
                          <span key={idx} className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200 font-semibold">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-700 font-medium">None! All key skills present.</span>
                      )}
                    </div>
                  </div>

                  {/* AI Recommendation Reason */}
                  <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1">
                    <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">AI RAG Assessment</span>
                    <p className="text-xs text-slate-200 leading-relaxed line-clamp-4">{cand.recommendationReason}</p>
                  </div>
                </div>

                {/* Card Bottom Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onInspectEvidence(cand)}
                    className="px-2.5 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    RAG Evidence ({cand.retrievedEvidence.length})
                  </button>

                  <button
                    onClick={() => onSelectCandidateDetail(cand)}
                    className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DETAILED GRID ROW-BY-ROW COMPARISON TABLE */}
      {viewMode === 'grid' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Side-by-Side Attribute Comparison Table</h3>
              <p className="text-xs text-slate-500">Row-by-row metric comparison across all candidate profiles.</p>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Comparing {selectedCandidates.length} candidate(s)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                  <th className="p-3.5 w-48 bg-slate-100/80">Attribute / Metric</th>
                  {selectedCandidates.map(c => (
                    <th key={c.candidateId} className="p-3.5 border-l border-slate-200 min-w-[200px]">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-blue-600 block">Rank #{c.rank || 1}</span>
                          <span className="font-bold text-slate-900 text-sm block">{c.candidateName}</span>
                        </div>
                        <span className="px-2 py-1 bg-blue-50 text-blue-700 font-extrabold text-xs rounded-lg border border-blue-200">
                          {c.overallMatchScore}%
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {/* Overall Score Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Overall Fit Score</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{c.overallMatchScore}%</span>
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${c.overallMatchScore}%` }} />
                        </div>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Recommendation Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Recommendation</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${getRecBadge(c.recommendation)}`}>
                        {c.recommendation}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Skills Match Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Skills Match Score</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <span className="font-extrabold text-slate-900">{c.categoryScores.skillsMatch}%</span>
                    </td>
                  ))}
                </tr>

                {/* Experience Match Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Experience Match Score</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <span className="font-extrabold text-slate-900">{c.categoryScores.experienceMatch}%</span>
                    </td>
                  ))}
                </tr>

                {/* Education Match Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Education Match Score</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <span className="font-extrabold text-slate-900">{c.categoryScores.educationMatch}%</span>
                    </td>
                  ))}
                </tr>

                {/* Matched Skills List Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Matched Skills ({selectedCandidates.map(c => c.matchedSkills.length).join(', ')})</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200 align-top">
                      <div className="flex flex-wrap gap-1">
                        {c.matchedSkills.map((sk, idx) => (
                          <span key={idx} className="text-[10px] bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Missing Skills List Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Missing Required Skills</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200 align-top">
                      <div className="flex flex-wrap gap-1">
                        {c.missingSkills.length > 0 ? (
                          c.missingSkills.map((sk, idx) => (
                            <span key={idx} className="text-[10px] bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200 font-semibold">
                              {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-emerald-700 text-xs font-semibold">All skills satisfied</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* AI Recommendation Reason Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">AI Summary Rationale</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200 align-top text-xs leading-relaxed text-slate-700">
                      {c.recommendationReason}
                    </td>
                  ))}
                </tr>

                {/* Actions Row */}
                <tr>
                  <td className="p-3.5 font-bold text-slate-800 bg-slate-50">Actions</td>
                  {selectedCandidates.map(c => (
                    <td key={c.candidateId} className="p-3.5 border-l border-slate-200">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onInspectEvidence(c)}
                          className="px-2.5 py-1.5 bg-blue-50 text-blue-700 font-bold text-xs rounded-lg hover:bg-blue-100 cursor-pointer"
                        >
                          Evidence
                        </button>
                        <button
                          onClick={() => onSelectCandidateDetail(c)}
                          className="px-2.5 py-1.5 bg-slate-900 text-white font-bold text-xs rounded-lg hover:bg-slate-800 cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

