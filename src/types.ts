export type ActiveTab = 
  | 'dashboard' 
  | 'jd' 
  | 'upload' 
  | 'screening' 
  | 'results' 
  | 'comparison';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedActions?: string[];
}

export interface JobDescription {
  id: string;
  title: string;
  company?: string;
  rawText: string;
  analyzedData?: JDAnalysisData;
}

export interface JDAnalysisData {
  jobTitle: string;
  summary: string;
  requiredSkills: string[];
  technicalSkills: string[];
  preferredSkills: string[];
  minYearsExperience: number | string;
  minEducation: string;
  certifications: string[];
  keyResponsibilities: string[];
  domainKnowledge: string[];
}

export interface CandidateResume {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'preset';
  fileSize?: string;
  rawText: string;
  candidateName: string;
  candidateEmail?: string;
  uploadDate: string;
}

export interface ResumeChunk {
  id: string;
  candidateId: string;
  sectionHeader: string;
  content: string;
  similarityScore?: number;
}

export interface CategoryScores {
  skillsMatch: number;
  experienceMatch: number;
  educationMatch: number;
  projectsMatch: number;
  jobResponsibilityMatch: number;
}

export type RecommendationType = 'Strong Match' | 'Good Match' | 'Moderate Match' | 'Low Match';

export interface CandidateResult {
  candidateId: string;
  candidateName: string;
  candidateEmail?: string;
  overallMatchScore: number;
  categoryScores: CategoryScores;
  matchSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  experienceAnalysis: string;
  educationAnalysis: string;
  projectAnalysis: string;
  recommendation: RecommendationType;
  recommendationReason: string;
  retrievedEvidence: {
    section: string;
    snippet: string;
    relevanceScore: number;
    matchedCriteria: string;
  }[];
  rank?: number;
}

export interface RAGStepProgress {
  step: 'idle' | 'extracting' | 'chunking' | 'embedding' | 'vector_search' | 'gemini_eval' | 'complete' | 'error';
  message: string;
  progressPercent: number;
  details?: {
    chunksCount?: number;
    vectorsGenerated?: number;
    retrievedContexts?: number;
  };
}
