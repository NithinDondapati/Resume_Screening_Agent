import React, { useState, useRef } from 'react';
import { ActiveTab, CandidateResume, JobDescription } from '../types';
import { SAMPLE_CANDIDATE_RESUMES } from '../data/sampleData';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  Trash2, 
  Eye, 
  Plus, 
  Sparkles, 
  AlertCircle, 
  Loader2, 
  Zap, 
  User, 
  FileCheck,
  X,
  Edit3,
  Save,
  ClipboardList
} from 'lucide-react';

interface ResumeUploadViewProps {
  candidates: CandidateResume[];
  setCandidates: React.Dispatch<React.SetStateAction<CandidateResume[]>>;
  jd: JobDescription | null;
  setActiveTab: (tab: ActiveTab) => void;
  onScreenResumes: () => void;
  isProcessing: boolean;
}

export const ResumeUploadView: React.FC<ResumeUploadViewProps> = ({
  candidates,
  setCandidates,
  jd,
  setActiveTab,
  onScreenResumes,
  isProcessing
}) => {
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  // Selected candidate preview/edit modal
  const [selectedPreview, setSelectedPreview] = useState<CandidateResume | null>(null);
  const [editedText, setEditedText] = useState<string>('');
  const [editedName, setEditedName] = useState<string>('');
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Paste manual candidate state
  const [showPasteModal, setShowPasteModal] = useState<boolean>(false);
  const [pasteName, setPasteName] = useState<string>('');
  const [pasteText, setPasteText] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploadError(null);
    setIsUploading(true);

    try {
      let extractedResumes: CandidateResume[] = [];

      try {
        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
          formData.append('files', files[i]);
        }

        const response = await fetch('/api/extract-files', {
          method: 'POST',
          body: formData,
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && Array.isArray(data.resumes)) {
            extractedResumes = data.resumes;
          }
        }
      } catch (networkErr) {
        console.warn('Network file extract error, using client file reader fallback:', networkErr);
      }

      // Client-side text reader fallback if server extract failed or missed files
      if (extractedResumes.length === 0) {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          let rawText = '';
          try {
            rawText = await file.text();
          } catch (e) {
            rawText = '';
          }

          const fileName = file.name || `Candidate_${i + 1}`;
          const cleanName = fileName.replace(/\.[^/.]+$/, '').replace(/[_\-]/g, ' ').trim();
          const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

          extractedResumes.push({
            id: `file-client-${Date.now()}-${i}`,
            fileName,
            fileType: file.name.endsWith('.pdf') ? 'pdf' : file.name.endsWith('.docx') ? 'docx' : 'txt',
            fileSize: `${(file.size / 1024).toFixed(1)} KB`,
            rawText: (rawText && rawText.length > 20)
              ? rawText.trim()
              : 'Resume uploaded. Click "View / Edit Resume Text" to inspect or edit the extracted contents.',
            candidateName: cleanName || `Candidate ${i + 1}`,
            candidateEmail: emailMatch ? emailMatch[0].toLowerCase() : '',
            uploadDate: new Date().toISOString().split('T')[0]
          });
        }
      }

      setCandidates(prev => [...prev, ...extractedResumes]);
      setSaveToast(`Extracted text from ${extractedResumes.length} resume file(s) successfully!`);
      setTimeout(() => setSaveToast(null), 3000);
    } catch (err: any) {
      console.error('File upload error:', err);
      setUploadError(err?.message || 'Error extracting text from uploaded files.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSampleCandidates = () => {
    const existingIds = new Set(candidates.map(c => c.id));
    const newSamples = SAMPLE_CANDIDATE_RESUMES.filter(s => !existingIds.has(s.id));
    
    if (newSamples.length > 0) {
      setCandidates(prev => [...prev, ...newSamples]);
    } else {
      setCandidates(SAMPLE_CANDIDATE_RESUMES);
    }
  };

  const handleRemoveCandidate = (id: string) => {
    setCandidates(prev => prev.filter(c => c.id !== id));
  };

  const openPreviewModal = (cand: CandidateResume) => {
    setSelectedPreview(cand);
    setEditedName(cand.candidateName);
    setEditedText(cand.rawText);
    setCopySuccess(false);
  };

  const handleAICleanText = async () => {
    if (!editedText.trim() || isCleaning) return;
    setIsCleaning(true);
    try {
      const res = await fetch('/api/clean-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editedText })
      });
      const data = await res.json();
      if (data.cleanedText) {
        setEditedText(data.cleanedText);
        setSaveToast('AI successfully formatted and cleaned resume text!');
        setTimeout(() => setSaveToast(null), 3000);
      }
    } catch (e) {
      console.error('AI clean text error:', e);
    } finally {
      setIsCleaning(false);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(editedText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!selectedPreview) return;
    const blob = new Blob([editedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${editedName.replace(/\s+/g, '_')}_Resume_Extracted.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePreviewEdit = () => {
    if (!selectedPreview) return;
    setCandidates(prev => prev.map(c => c.id === selectedPreview.id ? {
      ...c,
      candidateName: editedName.trim() || c.candidateName,
      rawText: editedText.trim()
    } : c));
    setSelectedPreview(null);
    setSaveToast(`Updated resume text for ${editedName || selectedPreview.candidateName}`);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleAddPastedCandidate = () => {
    if (!pasteText.trim()) return;
    const newCand: CandidateResume = {
      id: `manual-${Date.now()}`,
      candidateName: pasteName.trim() || 'Manual Candidate',
      fileName: 'Pasted_Text.txt',
      fileType: 'txt',
      fileSize: `${(pasteText.length / 1024).toFixed(1)} KB`,
      rawText: pasteText.trim(),
      uploadDate: new Date().toISOString().split('T')[0]
    };

    setCandidates(prev => [...prev, newCand]);
    setPasteName('');
    setPasteText('');
    setShowPasteModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-600" />
            Resume Upload & Candidate Pipeline ({candidates.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload PDF, DOCX, Images (OCR), or TXT candidate resumes for automated RAG vector chunking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPasteModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
            Paste Resume Text
          </button>

          <button
            onClick={handleLoadSampleCandidates}
            id="load-sample-candidates-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Add Sample Candidates
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveToast}</span>
          </div>
          <button onClick={() => setSaveToast(null)} className="text-emerald-600 hover:text-emerald-800 text-xs cursor-pointer font-bold">
            Dismiss
          </button>
        </div>
      )}

      {uploadError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Upload Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFileUpload(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
          isUploading
            ? 'border-blue-400 bg-blue-50/50'
            : 'border-slate-300 hover:border-blue-500 hover:bg-slate-50/80 bg-white'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => handleFileUpload(e.target.files)}
          multiple
          accept=".pdf,.docx,.doc,.txt,.rtf,.html,.htm,.md,.png,.jpg,.jpeg,.webp"
          className="hidden"
        />

        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100 shadow-xs">
            {isUploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            ) : (
              <Upload className="w-6 h-6 text-blue-600" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              {isUploading ? 'Extracting text with AI OCR & Parsers...' : 'Click or Drag & Drop Candidate Resumes'}
            </p>
            <p className="text-xs text-slate-500">
              Supports <strong>PDF, DOCX, DOC, TXT, RTF, HTML, Markdown, and Images (PNG/JPG OCR)</strong> up to 10MB each.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-600 rounded-md">
              PDFParse & Gemini OCR
            </span>
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-600 rounded-md">
              Mammoth DOCX/DOC
            </span>
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-600 rounded-md">
              RTF & Plain Text
            </span>
          </div>
        </div>
      </div>

      {/* Candidate List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" /> Uploaded Candidates ({candidates.length})
          </h3>
          {candidates.length > 0 && (
            <button
              onClick={() => setCandidates([])}
              className="text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
            >
              Clear All Resumes
            </button>
          )}
        </div>

        {candidates.length === 0 ? (
          <div className="p-8 text-center text-slate-400 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">No candidate resumes uploaded yet.</p>
            <p className="text-xs text-slate-400">
              Upload files above, paste resume text manually, or click "Add Sample Candidates".
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {candidates.map((cand) => (
              <div
                key={cand.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center shrink-0">
                    {cand.candidateName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{cand.candidateName}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-600">
                        {cand.fileName}
                      </span>
                      <span>•</span>
                      <span className="uppercase text-[10px] font-bold text-blue-600">{cand.fileType}</span>
                      {cand.fileSize && (
                        <>
                          <span>•</span>
                          <span>{cand.fileSize}</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="text-[10px] text-emerald-700 font-semibold">{cand.rawText.length} chars extracted</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => openPreviewModal(cand)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" /> Inspect & Edit Text
                  </button>
                  <button
                    onClick={() => handleRemoveCandidate(cand.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Remove candidate"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Screening Execution Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            {jd ? (
              <span className="font-semibold text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Job Description set: "{jd.title}"
              </span>
            ) : (
              <span className="font-semibold text-amber-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Please add a Job Description before screening
              </span>
            )}
          </div>

          <button
            onClick={onScreenResumes}
            disabled={!jd || candidates.length === 0 || isProcessing}
            id="screen-resumes-btn"
            className={`inline-flex items-center gap-2 px-6 py-2.5 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer ${
              jd && candidates.length > 0 && !isProcessing
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Running RAG Screening Engine...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" /> Screen Resumes ({candidates.length})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Raw Resume Text Preview & Edit Modal */}
      {selectedPreview && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <FileCheck className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Inspect & Edit Extracted Resume Text</h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                    <span>{selectedPreview.fileName}</span>
                    <span>•</span>
                    <span className="uppercase text-blue-600 font-bold">{selectedPreview.fileType}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleAICleanText}
                  disabled={isCleaning || !editedText.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  title="Use Gemini AI to reformat messy text, fix broken words, and clean section headers"
                >
                  {isCleaning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  )}
                  {isCleaning ? 'Cleaning with AI...' : 'AI Auto-Clean & Format'}
                </button>

                <button
                  onClick={() => setSelectedPreview(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 bg-white flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Name</label>
                  <input
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
                  />
                </div>

                <div className="flex items-end gap-2 pb-0.5">
                  <button
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    {copySuccess ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardList className="w-3.5 h-3.5 text-slate-500" />}
                    {copySuccess ? 'Copied!' : 'Copy Text'}
                  </button>

                  <button
                    onClick={handleDownloadTxt}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    Export TXT
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Extracted Resume Plain Text
                  </label>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                    <span>{editedText.length} chars</span>
                    <span>•</span>
                    <span>{(editedText.match(/\S+/g) || []).length} words</span>
                  </div>
                </div>

                <textarea
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  rows={15}
                  className="w-full p-4 font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Review or edit candidate's extracted resume text here..."
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-500">
                Editing text directly updates the candidate's vector chunking pipeline for RAG screening.
              </span>
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => setSelectedPreview(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePreviewEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Paste Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">Paste Resume Text Manually</h3>
              </div>
              <button
                onClick={() => setShowPasteModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 bg-white flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Name</label>
                <input
                  type="text"
                  value={pasteName}
                  onChange={(e) => setPasteName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Resume Text Content</label>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={12}
                  className="w-full p-3 font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Paste work experience, skills, education, and summary here..."
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 rounded-b-2xl">
              <span className="text-xs text-slate-500">Will be added directly to the candidate pipeline.</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowPasteModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPastedCandidate}
                  disabled={!pasteText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Candidate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

