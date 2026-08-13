import React, { useState } from 'react';
import { CandidateResult } from '../types';
import { 
  Search, 
  X, 
  Database, 
  Layers, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  Copy, 
  Check, 
  FileText, 
  BarChart2, 
  Filter, 
  Info, 
  Download,
  Share2,
  Lock,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface RagEvidenceModalProps {
  candidate: CandidateResult | null;
  onClose: () => void;
}

export const RagEvidenceModal: React.FC<RagEvidenceModalProps> = ({ candidate, onClose }) => {
  const [activeTab, setActiveTab] = useState<'chunks' | 'breakdown' | 'audit'>('chunks');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [filterSection, setFilterSection] = useState<string>('all');
  const [expandedChunks, setExpandedChunks] = useState<Record<number, boolean>>({});

  if (!candidate) return null;

  const evidenceList = candidate.retrievedEvidence || [];

  // Extract unique sections
  const uniqueSections = Array.from(new Set(evidenceList.map(item => item.section)));

  // Filter evidence chunks
  const filteredEvidence = evidenceList.filter((item, idx) => {
    if (filterSection !== 'all' && item.section !== filterSection) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchSnippet = item.snippet.toLowerCase().includes(term);
      const matchSection = item.section.toLowerCase().includes(term);
      const matchCriteria = item.matchedCriteria.toLowerCase().includes(term);
      return matchSnippet || matchSection || matchCriteria;
    }
    return true;
  });

  const handleCopyChunk = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopyAllEvidence = () => {
    const reportHeader = `RAG CONTEXT EVIDENCE AUDIT REPORT\nCandidate: ${candidate.candidateName}\nOverall Match Score: ${candidate.overallMatchScore}%\nRecommendation: ${candidate.recommendation}\nDate: ${new Date().toLocaleDateString()}\n\nRETRIEVED VECTOR CONTEXT CHUNKS:\n${'='.repeat(50)}\n\n`;
    
    const reportBody = evidenceList.map((item, i) => (
      `CHUNK #${i + 1} [Section: ${item.section}]\nRelevance Score: ${Math.round(item.relevanceScore * 100)}%\nCriteria: ${item.matchedCriteria}\nSnippet:\n"${item.snippet}"\n\n${'-'.repeat(40)}\n`
    )).join('\n');

    navigator.clipboard.writeText(reportHeader + reportBody);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const toggleExpandChunk = (idx: number) => {
    setExpandedChunks(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const getScoreBadgeColor = (score: number) => {
    const pct = Math.round(score * 100);
    if (pct >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (pct >= 65) return 'bg-blue-100 text-blue-800 border-blue-300';
    return 'bg-amber-100 text-amber-800 border-amber-300';
  };

  const getScoreBarColor = (score: number) => {
    const pct = Math.round(score * 100);
    if (pct >= 80) return 'bg-emerald-600';
    if (pct >= 65) return 'bg-blue-600';
    return 'bg-amber-600';
  };

  const avgRelevance = evidenceList.length > 0
    ? Math.round((evidenceList.reduce((acc, curr) => acc + curr.relevanceScore, 0) / evidenceList.length) * 100)
    : 0;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200">
        
        {/* Modal Top Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-lg">
                  RAG Context Evidence Inspector
                </h3>
                <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-blue-600" /> Audit Trail
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Candidate: <strong className="text-slate-800">{candidate.candidateName}</strong> • Overall Match: <strong className="text-blue-700">{candidate.overallMatchScore}%</strong> • Vector Avg Similarity: <strong className="text-emerald-700">{avgRelevance}%</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              onClick={handleCopyAllEvidence}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shadow-2xs"
              title="Copy formatted evidence report to clipboard"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              {copiedAll ? 'Report Copied!' : 'Copy Audit Report'}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="px-5 pt-3 bg-white border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('chunks')}
            className={`pb-3 text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 px-1 ${
              activeTab === 'chunks'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            Retrieved Context Chunks ({evidenceList.length})
          </button>

          <button
            onClick={() => setActiveTab('breakdown')}
            className={`pb-3 text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 px-1 ${
              activeTab === 'breakdown'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            Similarity Heatmap
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 px-1 ${
              activeTab === 'audit'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-4 h-4" />
            RAG Bias Guard & Rules
          </button>
        </div>

        {/* TAB 1: RETRIEVED CHUNKS VIEW */}
        {activeTab === 'chunks' && (
          <div className="p-6 overflow-y-auto space-y-4 bg-slate-50/50 flex-1">
            {/* Context Notice Banner */}
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed flex items-start gap-2.5 shadow-2xs">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-blue-950 block">Cosine Vector Retrieval & Semantic Grounding</span>
                These vector chunks were retrieved directly from <strong>{candidate.candidateName}'s</strong> resume using semantic vector search against the Job Description. Only these verified chunks were provided to Gemini AI to generate the matching score without bias.
              </div>
            </div>

            {/* Filter & Search Bar inside Evidence Inspector */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search inside evidence text..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {uniqueSections.length > 1 && (
                <div className="flex items-center gap-1.5 w-full sm:w-auto">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={filterSection}
                    onChange={(e) => setFilterSection(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-semibold text-slate-700 focus:outline-none cursor-pointer w-full sm:w-auto"
                  >
                    <option value="all">All Sections ({evidenceList.length})</option>
                    {uniqueSections.map((sec, i) => (
                      <option key={i} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* List of Evidence Chunks */}
            <div className="space-y-3">
              {filteredEvidence.length === 0 ? (
                <div className="p-8 bg-white rounded-xl border border-slate-200 text-center space-y-2">
                  <p className="text-xs font-semibold text-slate-600">No evidence chunks match your search keywords.</p>
                  <button
                    onClick={() => { setSearchTerm(''); setFilterSection('all'); }}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredEvidence.map((chunk, idx) => {
                  const pct = Math.round(chunk.relevanceScore * 100);
                  const isExpanded = expandedChunks[idx] ?? true;

                  return (
                    <div key={idx} className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs space-y-3 hover:border-blue-300 transition-colors">
                      {/* Chunk Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-slate-100 font-extrabold text-slate-700 text-xs flex items-center justify-center shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-blue-600" /> Section: {chunk.section}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto">
                          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${getScoreBadgeColor(chunk.relevanceScore)}`}>
                            {pct}% Relevance Match
                          </span>

                          <button
                            onClick={() => handleCopyChunk(chunk.snippet, idx)}
                            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            title="Copy snippet text"
                          >
                            {copiedIndex === idx ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Score Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-500">
                          <span>Vector Cosine Distance Metric</span>
                          <span>{pct} / 100</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getScoreBarColor(chunk.relevanceScore)}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Evidence Snippet Text Container */}
                      <div className="relative">
                        <pre className={`text-xs font-mono text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-200 leading-relaxed whitespace-pre-wrap ${
                          !isExpanded ? 'max-h-24 overflow-hidden' : ''
                        }`}>
                          {chunk.snippet}
                        </pre>

                        {chunk.snippet.length > 220 && (
                          <button
                            onClick={() => toggleExpandChunk(idx)}
                            className="mt-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                          >
                            {isExpanded ? (
                              <>Show Less <ChevronUp className="w-3 h-3" /></>
                            ) : (
                              <>Read Full Snippet ({chunk.snippet.length} chars) <ChevronDown className="w-3 h-3" /></>
                            )}
                          </button>
                        )}
                      </div>

                      {/* Grounding Criteria */}
                      <div className="text-[11px] text-slate-600 font-medium flex items-center gap-1.5 pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{chunk.matchedCriteria}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SIMILARITY HEATMAP */}
        {activeTab === 'breakdown' && (
          <div className="p-6 overflow-y-auto space-y-6 bg-slate-50/50 flex-1">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-blue-600" /> Section Similarity Score Distribution
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  How candidate resume sections scored during vector similarity matching against Job Description criteria.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {evidenceList.map((item, idx) => {
                  const pct = Math.round(item.relevanceScore * 100);

                  return (
                    <div key={idx} className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-blue-600" /> #{idx + 1} {item.section}
                        </span>
                        <span className="text-blue-700">{pct}% Match</span>
                      </div>

                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getScoreBarColor(item.relevanceScore)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-slate-500 truncate pt-0.5">
                        "{item.snippet.slice(0, 100)}..."
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AUDIT TRAIL & BIAS GUARD */}
        {activeTab === 'audit' && (
          <div className="p-6 overflow-y-auto space-y-4 bg-slate-50/50 flex-1">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">RAG AI Unbiased Evaluation Protocol</h4>
                  <p className="text-xs text-slate-500">How AI Studio prevents discrimination and halluncinations</p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Strictly Grounded Prompting
                  </span>
                  <p className="text-slate-600">
                    The Gemini AI evaluation prompt is constrained strictly to the {evidenceList.length} retrieved resume vector chunks above. The system is instructed to state "Not mentioned" if a requirement is absent from the resume rather than making assumptions.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Demographic Blind Evaluation
                  </span>
                  <p className="text-slate-600">
                    Personal demographic attributes (age, gender, race, nationality, address, photos) are scrubbed and ignored during vector retrieval and qualification scoring.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Audit Trail Vector Metrics
                  </span>
                  <p className="text-slate-600">
                    Vector embedding cosine similarity metrics provide an objective audit log for HR compliance and candidate feedback.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-b-2xl">
          <span className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /> Grounded in retrieved vector embedding facts only.
          </span>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors w-full sm:w-auto"
          >
            Close Inspector
          </button>
        </div>

      </div>
    </div>
  );
};
