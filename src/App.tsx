import React, { useState, useEffect } from 'react';
import { ActiveTab, CandidateResult, CandidateResume, JobDescription, RAGStepProgress } from './types';
import { SAMPLE_CANDIDATE_RESUMES, SAMPLE_JOB_DESCRIPTIONS } from './data/sampleData';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { JobDescriptionView } from './components/JobDescriptionView';
import { ResumeUploadView } from './components/ResumeUploadView';
import { ScreeningProcessView } from './components/ScreeningProcessView';
import { CandidateResultsView } from './components/CandidateResultsView';
import { CandidateComparisonView } from './components/CandidateComparisonView';
import { RagEvidenceModal } from './components/RagEvidenceModal';
import { CandidateDetailModal } from './components/CandidateDetailModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [jd, setJd] = useState<JobDescription | null>(null);
  const [candidates, setCandidates] = useState<CandidateResume[]>([]);
  const [screeningResults, setScreeningResults] = useState<CandidateResult[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const [progress, setProgress] = useState<RAGStepProgress>({
    step: 'idle',
    message: 'Ready to initiate screening pipeline',
    progressPercent: 0
  });

  const [inspectingEvidence, setInspectingEvidence] = useState<CandidateResult | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CandidateResult | null>(null);

  // Load initial sample data
  const handleLoadSamples = () => {
    setJd(SAMPLE_JOB_DESCRIPTIONS[0]);
    setCandidates(SAMPLE_CANDIDATE_RESUMES);
  };

  const handleReset = () => {
    setJd(null);
    setCandidates([]);
    setScreeningResults([]);
    setProgress({ step: 'idle', message: 'Ready', progressPercent: 0 });
    setActiveTab('dashboard');
  };

  // Automated RAG Screening Workflow
  const handleRunScreening = async () => {
    if (!jd || candidates.length === 0) return;

    setIsProcessing(true);
    setActiveTab('screening');

    try {
      // Step 1: Preprocessing & Text Extraction
      setProgress({
        step: 'extracting',
        message: '1. Extracting & Cleaning Resume Text...',
        progressPercent: 15
      });
      await new Promise(r => setTimeout(r, 600));

      // Step 2: Semantic Chunking
      setProgress({
        step: 'chunking',
        message: '2. Performing Semantic Section Chunking...',
        progressPercent: 35
      });
      await new Promise(r => setTimeout(r, 600));

      // Step 3: Vector Embeddings
      setProgress({
        step: 'embedding',
        message: '3. Generating Vector Embeddings for Chunks...',
        progressPercent: 55
      });
      await new Promise(r => setTimeout(r, 600));

      // Step 4: Vector Retrieval
      setProgress({
        step: 'vector_search',
        message: '4. Retrieving Top Relevant Context Chunks...',
        progressPercent: 75
      });
      await new Promise(r => setTimeout(r, 600));

      // Step 5: Gemini Evaluation API
      setProgress({
        step: 'gemini_eval',
        message: '5. Running Unbiased Gemini AI Qualification Evaluation...',
        progressPercent: 90
      });

      const response = await fetch('/api/screen-resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobDescriptionText: jd.rawText,
          analyzedJd: jd.analyzedData,
          resumes: candidates
        })
      });

      const contentType = response.headers.get('content-type') || '';
      let data: any = {};
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(`Server returned non-JSON error (${response.status}): ${text.slice(0, 100)}`);
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'RAG screening failed.');
      }

      setScreeningResults(data.candidates || []);

      if (data.analyzedJd && !jd.analyzedData) {
        setJd(prev => prev ? { ...prev, analyzedData: data.analyzedJd } : prev);
      }

      setProgress({
        step: 'complete',
        message: 'Screening Complete! Rankings and RAG evidence generated.',
        progressPercent: 100
      });

      // Switch to results view after completion
      setTimeout(() => {
        setActiveTab('results');
      }, 800);

    } catch (err: any) {
      console.error('Screening execution error:', err);
      const errText = err?.message === 'Failed to fetch'
        ? 'Connection interrupted or server timeout during screening. Please try again with fewer candidates or check server connection.'
        : (err?.message || 'Screening pipeline failed.');
      setProgress({
        step: 'error',
        message: `Error: ${errText}`,
        progressPercent: 0
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased">
      {/* Top Fixed Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        candidateCount={candidates.length}
        hasJd={Boolean(jd)}
        hasResults={screeningResults.length > 0}
        onReset={handleReset}
        onLoadSamples={handleLoadSamples}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            jd={jd}
            candidates={candidates}
            hasResults={screeningResults.length > 0}
            setActiveTab={setActiveTab}
            onLoadSamples={handleLoadSamples}
            onScreenResumes={handleRunScreening}
            isProcessing={isProcessing}
          />
        )}

        {activeTab === 'jd' && (
          <JobDescriptionView
            jd={jd}
            setJd={setJd}
            setActiveTab={setActiveTab}
            candidateCount={candidates.length}
          />
        )}

        {activeTab === 'upload' && (
          <ResumeUploadView
            candidates={candidates}
            setCandidates={setCandidates}
            jd={jd}
            setActiveTab={setActiveTab}
            onScreenResumes={handleRunScreening}
            isProcessing={isProcessing}
          />
        )}

        {activeTab === 'screening' && (
          <ScreeningProcessView
            progress={progress}
            candidateCount={candidates.length}
            setActiveTab={setActiveTab}
            hasResults={screeningResults.length > 0}
          />
        )}

        {activeTab === 'results' && (
          <CandidateResultsView
            results={screeningResults}
            setActiveTab={setActiveTab}
            onInspectEvidence={(cand) => setInspectingEvidence(cand)}
            onSelectCandidateDetail={(cand) => setSelectedDetail(cand)}
            onRunScreening={handleRunScreening}
            isProcessing={isProcessing}
          />
        )}

        {activeTab === 'comparison' && (
          <CandidateComparisonView
            results={screeningResults}
            onInspectEvidence={(cand) => setInspectingEvidence(cand)}
            onSelectCandidateDetail={(cand) => setSelectedDetail(cand)}
            onRunScreening={handleRunScreening}
            setActiveTab={setActiveTab}
            isProcessing={isProcessing}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-medium">
            Resume Screening Agent with JD Matching (RAG) • Unbiased HR AI Assistant
          </p>
          <p className="text-[11px] text-slate-400 font-mono">
            Powered by Google Gemini 3.6 Flash & RAG Vector Retrieval
          </p>
        </div>
      </footer>

      {/* Modals */}
      {inspectingEvidence && (
        <RagEvidenceModal
          candidate={inspectingEvidence}
          onClose={() => setInspectingEvidence(null)}
        />
      )}

      {selectedDetail && (
        <CandidateDetailModal
          candidate={selectedDetail}
          onClose={() => setSelectedDetail(null)}
          onInspectEvidence={(cand) => setInspectingEvidence(cand)}
        />
      )}
    </div>
  );
}
