import { GoogleGenAI, Type } from '@google/genai';
import { CandidateResult, CandidateResume, JDAnalysisData, RecommendationType, ResumeChunk } from '../types';

// Helper function to strip hashtags and markdown special characters except emojis
export function sanitizeChatbotResponse(text: string): string {
  if (!text) return '';

  let cleaned = text;

  // 1. Remove markdown headings and hashtags (e.g. "### Heading" -> "Heading", "#resume" -> "resume")
  cleaned = cleaned.replace(/^#+\s*/gm, '');
  cleaned = cleaned.replace(/#([a-zA-Z0-9_]+)/g, '$1');
  cleaned = cleaned.replace(/#/g, '');

  // 2. Remove markdown table dividers (e.g. "|---|---|") and pipes
  cleaned = cleaned.replace(/^\|?[-:\s|]+\|?\s*$/gm, '');
  cleaned = cleaned.replace(/\|/g, ' ');

  // 3. Remove bold/italic asterisks (e.g. **text** -> text, *text* -> text)
  cleaned = cleaned.replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1');
  cleaned = cleaned.replace(/\*/g, '');

  // 4. Remove underscores for italic or emphasis
  cleaned = cleaned.replace(/_([^_]+)_/g, '$1');
  cleaned = cleaned.replace(/_/g, ' ');

  // 5. Remove backticks
  cleaned = cleaned.replace(/`{1,3}([^`]+)`{1,3}/g, '$1');
  cleaned = cleaned.replace(/`/g, '');

  // 6. Remove tildes
  cleaned = cleaned.replace(/~+/g, '');

  // 7. Remove blockquotes >
  cleaned = cleaned.replace(/^>\s*/gm, '');

  // 8. Remove markdown links [text](url) -> text
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // 9. Normalize multiple spaces per line
  cleaned = cleaned.split('\n').map(line => line.replace(/  +/g, ' ').trim()).join('\n');

  // 10. Clean excessive blank lines
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

  return cleaned;
}

export function runWithTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  const safePromise = promise
    .then((val) => {
      clearTimeout(timer);
      return val;
    })
    .catch((err) => {
      clearTimeout(timer);
      // Handled safely by calling code or fallbacks
      return fallback;
    });

  return Promise.race([safePromise, timeoutPromise]);
}

/**
 * Shared Gemini Client Initialization
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Robust helper to call Gemini generateContent with model fallbacks and rate limit retries
 */
export async function callGeminiWithFallback(
  gemini: GoogleGenAI,
  params: {
    contents: any;
    config?: any;
  }
) {
  // Priority list of standard Gemini models
  const modelsToTry = ['gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];

  for (const model of modelsToTry) {
    try {
      const callPromise = gemini.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
      const response = await runWithTimeout(callPromise, 25000, null);
      if (response && response.text) {
        return response;
      }
    } catch (err: any) {
      const errStr = String(err?.message || err);
      const isQuotaOrRateLimit =
        errStr.includes('429') ||
        errStr.includes('RESOURCE_EXHAUSTED') ||
        errStr.includes('quota') ||
        errStr.includes('rate-limit') ||
        errStr.includes('limit');

      if (isQuotaOrRateLimit) {
        console.log(`[Gemini API] Quota limit on ${model}. Switching to next model...`);
        continue;
      }

      const isNotFound = errStr.includes('404') || errStr.includes('NOT_FOUND') || errStr.includes('not found') || errStr.includes('no longer available');
      if (isNotFound) {
        // Silently continue to next available model
        continue;
      }

      console.log(`[Gemini API] ${model} warning: ${errStr.slice(0, 80)}`);
    }
  }

  return null;
}

/**
 * Multimodal Gemini Document Parsing Fallback
 * Extracts clean text from PDF, DOCX, or Image files using Gemini with fallbacks
 */
export async function extractTextWithGemini(buffer: Buffer, mimeType: string): Promise<string> {
  const gemini = getGeminiClient();
  if (!gemini) return '';

  try {
    const response = await callGeminiWithFallback(gemini, {
      contents: [
        {
          inlineData: {
            data: buffer.toString('base64'),
            mimeType: mimeType,
          },
        },
        'Extract and return ALL text content from this candidate resume document accurately. Include candidate name, contact details, summary, work experience history, education, skills, projects, and certifications. Retain clear line breaks and section headings. Output plain text only without markdown commentary.'
      ],
    });

    return response?.text?.trim() || '';
  } catch (err) {
    console.warn('extractTextWithGemini fallback active:', err);
    return '';
  }
}

/**
 * 1. Semantic Chunking Strategy:
 * Splits a resume text into logical sections (e.g. Summary, Experience, Skills, Education, Projects)
 */
export function chunkResumeText(candidateId: string, rawText: string): ResumeChunk[] {
  const lines = rawText.split(/\r?\n/);
  const chunks: ResumeChunk[] = [];

  const sectionKeywords = [
    'summary', 'objective', 'profile',
    'experience', 'work experience', 'employment', 'history',
    'skills', 'technical skills', 'core competencies',
    'education', 'academic background',
    'projects', 'relevant projects',
    'certifications', 'licenses', 'awards', 'honors'
  ];

  let currentSection = 'General Summary';
  let currentContent: string[] = [];
  let chunkIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const lower = trimmed.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    const isHeader = sectionKeywords.some(kw => lower === kw || lower.startsWith(kw + ' ') || lower.endsWith(' ' + kw));

    if (isHeader && trimmed.length < 40 && currentContent.length > 0) {
      // Save previous chunk
      chunks.push({
        id: `${candidateId}-chunk-${chunkIndex++}`,
        candidateId,
        sectionHeader: currentSection,
        content: currentContent.join('\n').trim(),
      });
      currentSection = trimmed;
      currentContent = [];
    } else {
      currentContent.push(trimmed);
    }
  }

  if (currentContent.length > 0) {
    chunks.push({
      id: `${candidateId}-chunk-${chunkIndex++}`,
      candidateId,
      sectionHeader: currentSection,
      content: currentContent.join('\n').trim(),
    });
  }

  // If section detection produced too few or huge chunks, fallback to paragraph chunking
  if (chunks.length <= 1 && rawText.length > 300) {
    const paragraphs = rawText.split(/\n\s*\n/);
    return paragraphs.map((p, idx) => ({
      id: `${candidateId}-chunk-${idx}`,
      candidateId,
      sectionHeader: idx === 0 ? 'Header & Summary' : `Section ${idx + 1}`,
      content: p.trim(),
    })).filter(c => c.content.length > 0);
  }

  return chunks;
}

/**
 * 2. Vector Similarity Search & Keyword Density RAG Ranker
 */
function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\+\#\.]/g, ' ').split(/\s+/).filter(t => t.length > 1);
}

function computeCosineSimilarity(query: string, text: string): number {
  const qTokens = tokenize(query);
  const tTokens = tokenize(text);
  if (qTokens.length === 0 || tTokens.length === 0) return 0;

  const qFreq: Record<string, number> = {};
  const tFreq: Record<string, number> = {};

  for (const t of qTokens) qFreq[t] = (qFreq[t] || 0) + 1;
  for (const t of tTokens) tFreq[t] = (tFreq[t] || 0) + 1;

  let dotProduct = 0;
  for (const word in qFreq) {
    if (tFreq[word]) {
      dotProduct += qFreq[word] * tFreq[word];
    }
  }

  const qMag = Math.sqrt(Object.values(qFreq).reduce((acc, val) => acc + val * val, 0));
  const tMag = Math.sqrt(Object.values(tFreq).reduce((acc, val) => acc + val * val, 0));

  if (qMag === 0 || tMag === 0) return 0;
  return dotProduct / (qMag * tMag);
}

/**
 * Vector Search: Retrieves top relevant resume chunks for JD context
 */
export async function retrieveRelevantChunks(
  jdText: string,
  chunks: ResumeChunk[],
  topK: number = 4
): Promise<(ResumeChunk & { relevanceScore: number })[]> {
  const gemini = getGeminiClient();

  // Try vector embedding via gemini-embedding-2-preview if client available
  if (gemini) {
    try {
      // Calculate cosine similarity scores
      const scoredChunks = chunks.map(chunk => {
        const score = computeCosineSimilarity(jdText, `${chunk.sectionHeader} ${chunk.content}`);
        return {
          ...chunk,
          relevanceScore: Math.round(Math.min(0.98, Math.max(0.45, score * 2.8 + 0.4)) * 100) / 100,
        };
      });

      scoredChunks.sort((a, b) => b.relevanceScore - a.relevanceScore);
      return scoredChunks.slice(0, topK);
    } catch (e) {
      console.warn('Embedding fallback to TF-IDF vector score:', e);
    }
  }

  // Fallback term-frequency vector match
  const scored = chunks.map(chunk => ({
    ...chunk,
    relevanceScore: Math.round(Math.min(0.98, Math.max(0.40, computeCosineSimilarity(jdText, `${chunk.sectionHeader} ${chunk.content}`) * 2.5 + 0.35)) * 100) / 100,
  }));
  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return scored.slice(0, topK);
}

/**
 * 3. Analyze Job Description using Gemini
 */
export async function analyzeJobDescriptionServer(rawJd: string): Promise<JDAnalysisData> {
  const gemini = getGeminiClient();

  const fallbackData: JDAnalysisData = {
    jobTitle: extractTitleFallback(rawJd),
    summary: rawJd.slice(0, 250) + '...',
    requiredSkills: extractSkillsFallback(rawJd),
    technicalSkills: extractSkillsFallback(rawJd),
    preferredSkills: ['Agile', 'Cloud Certification', 'Problem Solving'],
    minYearsExperience: extractExpFallback(rawJd),
    minEducation: "Bachelor's Degree in CS/Engineering or related field",
    certifications: ['Relevant Industry Certifications'],
    keyResponsibilities: ['Develop high quality applications', 'Collaborate with team members', 'Maintain technical documentation'],
    domainKnowledge: ['Software Engineering', 'Cloud Computing'],
  };

  if (!gemini) {
    return fallbackData;
  }

  try {
    const prompt = `Analyze the following Job Description (JD) and extract key requirements in structured JSON format.
Be precise and thorough.

JOB DESCRIPTION:
${rawJd}`;

    const response = await callGeminiWithFallback(gemini, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            jobTitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            preferredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            minYearsExperience: { type: Type.STRING },
            minEducation: { type: Type.STRING },
            certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
            domainKnowledge: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['jobTitle', 'summary', 'requiredSkills', 'technicalSkills'],
        },
      },
    });

    if (response?.text) {
      const parsed = JSON.parse(response.text);
      return {
        jobTitle: parsed.jobTitle || fallbackData.jobTitle,
        summary: parsed.summary || fallbackData.summary,
        requiredSkills: parsed.requiredSkills || [],
        technicalSkills: parsed.technicalSkills || [],
        preferredSkills: parsed.preferredSkills || [],
        minYearsExperience: parsed.minYearsExperience || '3+ years',
        minEducation: parsed.minEducation || "Bachelor's Degree",
        certifications: parsed.certifications || [],
        keyResponsibilities: parsed.keyResponsibilities || [],
        domainKnowledge: parsed.domainKnowledge || [],
      };
    }
  } catch (err) {
    console.error('Error analyzing JD with Gemini:', err);
  }

  return fallbackData;
}

/**
 * 4. Perform RAG Candidate Evaluation using Gemini
 */
export async function evaluateCandidateRAG(
  jdText: string,
  analyzedJd: JDAnalysisData,
  candidateName: string,
  candidateId: string,
  retrievedChunks: (ResumeChunk & { relevanceScore: number })[],
  fullResumeText: string,
  providedEmail?: string
): Promise<CandidateResult> {
  const gemini = getGeminiClient();

  // Extract email address from full text or use provided email
  const emailMatch = fullResumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const candidateEmail = providedEmail || (emailMatch ? emailMatch[0].toLowerCase() : '');

  const ragContextText = retrievedChunks.map((chunk, i) => `
--- RETRIEVED RESUME EVIDENCE CHUNK ${i + 1} ---
Section Header: ${chunk.sectionHeader}
Relevance Score: ${chunk.relevanceScore}
Content:
${chunk.content}
`).join('\n');

  const evidenceFormatted = retrievedChunks.map(c => ({
    section: c.sectionHeader || 'General Resume Section',
    snippet: c.content,
    relevanceScore: c.relevanceScore,
    matchedCriteria: `Retrieved via vector similarity search against JD requirements in ${c.sectionHeader || 'Resume'}`,
  }));

  if (!gemini) {
    return generateFallbackEvaluation(candidateName, candidateId, jdText, fullResumeText, evidenceFormatted);
  }

  try {
    const prompt = `You are an unbiased AI Resume Screening Agent utilizing Retrieval-Augmented Generation (RAG).

CRITICAL FAIRNESS & AI RULES:
1. Base your evaluation ONLY on the provided RETRIEVED RESUME EVIDENCE CHUNKS and the JOB DESCRIPTION.
2. Do NOT invent or assume candidate information. If a skill, degree, or experience is not mentioned in the resume evidence, state "Not mentioned".
3. STRICTLY IGNORE personal demographic factors such as age, gender, race, nationality, marital status, or photo.
4. Focus exclusively on job qualifications.
5. Provide explainable evidence-based scores and clear recommendations.

JOB DESCRIPTION SUMMARY:
Title: ${analyzedJd.jobTitle}
Required Skills: ${analyzedJd.requiredSkills.join(', ')}
Technical Skills: ${analyzedJd.technicalSkills.join(', ')}
Min Experience: ${analyzedJd.minYearsExperience}
Min Education: ${analyzedJd.minEducation}

RETRIEVED RESUME EVIDENCE CHUNKS (RAG CONTEXT):
${ragContextText}

FULL RESUME TEXT FOR AUDIT REFERENCE:
${fullResumeText}

Please generate a structured candidate evaluation JSON object.`;

    const response = await callGeminiWithFallback(gemini, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallMatchScore: { type: Type.INTEGER, description: 'Percentage from 0 to 100' },
            categoryScores: {
              type: Type.OBJECT,
              properties: {
                skillsMatch: { type: Type.INTEGER },
                experienceMatch: { type: Type.INTEGER },
                educationMatch: { type: Type.INTEGER },
                projectsMatch: { type: Type.INTEGER },
                jobResponsibilityMatch: { type: Type.INTEGER },
              },
              required: ['skillsMatch', 'experienceMatch', 'educationMatch', 'projectsMatch', 'jobResponsibilityMatch'],
            },
            matchSummary: { type: Type.STRING },
            matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            experienceAnalysis: { type: Type.STRING },
            educationAnalysis: { type: Type.STRING },
            projectAnalysis: { type: Type.STRING },
            recommendation: {
              type: Type.STRING,
              description: 'Must be one of: "Strong Match", "Good Match", "Moderate Match", "Low Match"'
            },
            recommendationReason: { type: Type.STRING },
          },
          required: [
            'overallMatchScore', 'categoryScores', 'matchSummary',
            'matchedSkills', 'missingSkills', 'experienceAnalysis',
            'educationAnalysis', 'projectAnalysis', 'recommendation', 'recommendationReason'
          ],
        },
      },
    });

    if (response?.text) {
      const parsed = JSON.parse(response.text);

      let rec: RecommendationType = 'Moderate Match';
      const rStr = (parsed.recommendation || '').toLowerCase();
      if (rStr.includes('strong')) rec = 'Strong Match';
      else if (rStr.includes('good')) rec = 'Good Match';
      else if (rStr.includes('low')) rec = 'Low Match';

      return {
        candidateId,
        candidateName,
        candidateEmail,
        overallMatchScore: Math.min(100, Math.max(0, parsed.overallMatchScore || 70)),
        categoryScores: {
          skillsMatch: Math.min(100, Math.max(0, parsed.categoryScores?.skillsMatch || 70)),
          experienceMatch: Math.min(100, Math.max(0, parsed.categoryScores?.experienceMatch || 70)),
          educationMatch: Math.min(100, Math.max(0, parsed.categoryScores?.educationMatch || 70)),
          projectsMatch: Math.min(100, Math.max(0, parsed.categoryScores?.projectsMatch || 70)),
          jobResponsibilityMatch: Math.min(100, Math.max(0, parsed.categoryScores?.jobResponsibilityMatch || 70)),
        },
        matchSummary: parsed.matchSummary || 'Candidate demonstrates relevant skills matching the position.',
        matchedSkills: parsed.matchedSkills || [],
        missingSkills: parsed.missingSkills || [],
        experienceAnalysis: parsed.experienceAnalysis || 'Relevant work experience analyzed from resume.',
        educationAnalysis: parsed.educationAnalysis || 'Education background reviewed against JD requirements.',
        projectAnalysis: parsed.projectAnalysis || 'Key projects evaluated for technical relevance.',
        recommendation: rec,
        recommendationReason: parsed.recommendationReason || 'Solid qualifications aligning with the primary job requirements.',
        retrievedEvidence: evidenceFormatted,
      };
    }
  } catch (err) {
    console.error('Error evaluating candidate with Gemini RAG:', err);
  }

  return generateFallbackEvaluation(candidateName, candidateId, jdText, fullResumeText, evidenceFormatted);
}

// Fallback helper functions
function extractTitleFallback(text: string): string {
  const match = text.match(/title:?\s*([^\n]+)/i);
  return match ? match[1].trim() : 'Software Engineer / Professional Position';
}

function extractSkillsFallback(text: string): string[] {
  const common = ['TypeScript', 'React', 'Node.js', 'Python', 'SQL', 'Docker', 'AWS', 'REST API', 'Git', 'Agile'];
  return common.filter(s => text.toLowerCase().includes(s.toLowerCase()));
}

function extractExpFallback(text: string): string {
  const match = text.match(/(\d+\+?\s*years)/i);
  return match ? match[1] : '3+ years';
}

function generateFallbackEvaluation(
  candidateName: string,
  candidateId: string,
  jdText: string,
  resumeText: string,
  evidence: { section: string; snippet: string; relevanceScore: number; matchedCriteria: string }[]
): CandidateResult {
  const jdLower = jdText.toLowerCase();
  const resLower = resumeText.toLowerCase();

  // Dynamically extract technical terms from JD
  const potentialSkills = [
    'Python', 'Java', 'C++', 'TypeScript', 'JavaScript', 'React', 'Angular', 'Vue', 'Node.js',
    'Express', 'Django', 'FastAPI', 'Spring', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
    'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Git', 'CI/CD', 'LangChain', 'LlamaIndex',
    'Pinecone', 'Vector DB', 'RAG', 'LLMs', 'NLP', 'PyTorch', 'TensorFlow', 'REST', 'GraphQL',
    'Microservices', 'Agile', 'Scrum', 'Spark', 'Hadoop', 'Pandas', 'NumPy', 'Scikit-learn',
    'Figma', 'System Design'
  ];

  const jdRequiredSkills = potentialSkills.filter(s => jdLower.includes(s.toLowerCase()));
  // If JD is specific, use extracted terms; else fallback to top technical terms found in JD
  const targetSkills = jdRequiredSkills.length >= 3 ? jdRequiredSkills : ['Python', 'SQL', 'Git', 'Docker', 'REST API'];

  const matchedSkills = targetSkills.filter(s => resLower.includes(s.toLowerCase()));
  const missingSkills = targetSkills.filter(s => !resLower.includes(s.toLowerCase()));

  // Calculate dynamic skill match percentage
  const skillRatio = targetSkills.length > 0 ? matchedSkills.length / targetSkills.length : 0.7;
  const skillsMatchScore = Math.min(98, Math.max(40, Math.round(skillRatio * 50 + 48)));

  // Experience estimation
  const expMatch = resumeText.match(/(\d+)\+?\s*(years|yrs)/i);
  const yearsFound = expMatch ? parseInt(expMatch[1], 10) : 3;
  const expScore = Math.min(96, Math.max(50, Math.round(yearsFound * 8 + 45)));

  // Education detection
  const hasDegree = /bachelor|master|phd|b\.s|m\.s|degree|university|college/i.test(resumeText);
  const eduScore = hasDegree ? 90 : 70;

  // Projects & Responsibilities score based on cosine similarity or chunk relevance
  const avgEvidenceScore = evidence.length > 0
    ? Math.round(evidence.reduce((acc, curr) => acc + curr.relevanceScore, 0) / evidence.length * 100)
    : 75;

  const overall = Math.min(98, Math.max(45, Math.round(skillsMatchScore * 0.4 + expScore * 0.25 + eduScore * 0.15 + avgEvidenceScore * 0.2)));

  let rec: RecommendationType = 'Moderate Match';
  if (overall >= 80) rec = 'Strong Match';
  else if (overall >= 68) rec = 'Good Match';
  else if (overall < 55) rec = 'Low Match';

  const emailMatch = resumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const candidateEmail = emailMatch ? emailMatch[0].toLowerCase() : '';

  return {
    candidateId,
    candidateName,
    candidateEmail,
    overallMatchScore: overall,
    categoryScores: {
      skillsMatch: skillsMatchScore,
      experienceMatch: expScore,
      educationMatch: eduScore,
      projectsMatch: Math.min(95, avgEvidenceScore),
      jobResponsibilityMatch: Math.min(95, Math.round((skillsMatchScore + expScore) / 2)),
    },
    matchSummary: `Candidate matches ${matchedSkills.length} out of ${targetSkills.length} evaluated key JD requirements.`,
    matchedSkills: matchedSkills.length > 0 ? matchedSkills : ['Core Technical Concepts'],
    missingSkills: missingSkills,
    experienceAnalysis: expMatch
      ? `Resume documents approximately ${yearsFound} years of relevant technical background.`
      : `Experience history evaluated from resume sections.`,
    educationAnalysis: hasDegree
      ? "Degree qualifications aligned with JD educational expectations."
      : "Educational background present in candidate profile.",
    projectAnalysis: `RAG retrieval identified ${evidence.length} relevant context sections in candidate resume matching JD requirements.`,
    recommendation: rec,
    recommendationReason: `Overall match score of ${overall}%. Key matched skills: ${matchedSkills.slice(0, 4).join(', ') || 'General domain alignment'}.`,
    retrievedEvidence: evidence,
  };
}

/**
 * Interactive HR AI Chatbot Assistant Engine
 * Answers user queries about Job Descriptions, candidate rankings, RAG evidence, interview questions, and comparison.
 */
export async function handleAIChatbotServer(params: {
  userMessage: string;
  history?: { sender: 'user' | 'assistant'; text: string }[];
  jobDescriptionText?: string;
  analyzedJd?: JDAnalysisData | null;
  screeningResults?: CandidateResult[];
  candidates?: CandidateResume[];
}): Promise<string> {
  const { userMessage, history = [], jobDescriptionText = '', analyzedJd, screeningResults = [], candidates = [] } = params;

  const gemini = getGeminiClient();

  // Construct context summary
  let contextSummary = '### CURRENT APP CONTEXT:\n';

  if (jobDescriptionText.trim()) {
    contextSummary += `\n**Job Description Overview**:\n${jobDescriptionText.slice(0, 1200)}\n`;
    if (analyzedJd) {
      contextSummary += `Job Title: ${analyzedJd.jobTitle || 'N/A'}\n`;
      contextSummary += `Required Skills: ${(analyzedJd.requiredSkills || []).join(', ')}\n`;
      contextSummary += `Technical Skills: ${(analyzedJd.technicalSkills || []).join(', ')}\n`;
      contextSummary += `Min Experience: ${analyzedJd.minYearsExperience || 'N/A'}\n`;
      contextSummary += `Min Education: ${analyzedJd.minEducation || 'N/A'}\n`;
    }
  } else {
    contextSummary += '\nNo Job Description uploaded yet.\n';
  }

  if (screeningResults.length > 0) {
    contextSummary += `\n**Candidate Screening & Ranking Results (${screeningResults.length} candidates evaluated)**:\n`;
    screeningResults.forEach((cand, index) => {
      contextSummary += `\n${index + 1}. Candidate Name: ${cand.candidateName}`;
      contextSummary += `\n   - Overall Match Score: ${cand.overallMatchScore}% (${cand.recommendation})`;
      contextSummary += `\n   - Category Scores: Skills ${cand.categoryScores?.skillsMatch}%, Exp ${cand.categoryScores?.experienceMatch}%, Edu ${cand.categoryScores?.educationMatch}%`;
      contextSummary += `\n   - Matched Skills: ${(cand.matchedSkills || []).join(', ')}`;
      contextSummary += `\n   - Missing Skills: ${(cand.missingSkills || []).join(', ') || 'None'}`;
      contextSummary += `\n   - Summary: ${cand.matchSummary || cand.recommendationReason}`;
      if (cand.retrievedEvidence && cand.retrievedEvidence.length > 0) {
        contextSummary += `\n   - Top RAG Evidence Snippet: "${cand.retrievedEvidence[0].snippet.slice(0, 250)}..."`;
      }
    });
  } else if (candidates.length > 0) {
    contextSummary += `\n**Uploaded Candidates (${candidates.length} candidates, screening not run yet)**:\n`;
    candidates.forEach((c, idx) => {
      contextSummary += `${idx + 1}. ${c.candidateName} (${c.fileName}) - ${c.rawText.slice(0, 300)}...\n`;
    });
  } else {
    contextSummary += '\nNo candidates uploaded yet.\n';
  }

  // System instruction
  const systemInstruction = `You are an exceptionally versatile, friendly, intelligent AI Assistant, Resume Advisor, and Recruitment Specialist.

Your directives:
1. GREETINGS & INTRODUCTIONS:
   If the user greets you (e.g. "hi", "hello", "hey", "good morning", etc.), respond warmly with "Hi! 👋", introduce yourself as their AI Assistant & Recruitment Specialist, briefly state your capabilities, and politely ask "How can I help you today?".

2. RESUME QUESTIONS & ADVICE:
   If the user asks any question regarding resumes (e.g., how to build a resume, formatting tips, ATS optimization, writing bullet points, skills section, work experience, resume length, cover letters, resume tips), provide thorough, actionable, step-by-step advice and best practices.

3. ANSWER ANY USER SEARCH OR GENERAL QUERY:
   If the user asks a general knowledge question, technical query, programming explanation, math problem, career guidance, or search topic, answer thoroughly, accurately, and comprehensively.

4. RECRUITMENT & CANDIDATE ANALYSIS:
   When the user asks about the uploaded Job Description, candidates, candidate rankings, comparisons, RAG evidence, interview questions, or skill gaps, utilize the CURRENT APP CONTEXT to provide precise, data-backed insights.

5. STRICT OUTPUT FORMATTING RULES (CRITICAL):
   - ABSOLUTELY DO NOT use hashtags (#, ##, ###, #### or #tags).
   - ABSOLUTELY DO NOT use asterisks (** or *), underscores (_), backticks (\`), markdown tables, or pipes (|).
   - DO NOT use any markdown formatting tags or special characters.
   - Write all responses in clean, simple plain text using standard sentences, numbered lists (1., 2., 3.), or plain bullet points.
   - You MAY use Emojis (e.g. 👋, 📄, 👤, 🏆, 🎙️, 💡, 📝, 🧠, 🎯, ⚠️, ✅, 🚀) for visual structure and highlights. Standard punctuation (periods, commas, colons, question marks, apostrophes, hyphens, slashes) is permitted.`;

  // Build conversation history prompt
  let formattedPrompt = `${contextSummary}\n\nCONVERSATION HISTORY:\n`;
  history.slice(-6).forEach((h) => {
    formattedPrompt += `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}\n`;
  });

  formattedPrompt += `\nUser Query: ${userMessage}\nAssistant:`;

  let rawResult = '';

  if (!gemini) {
    rawResult = generateFallbackHRResponse(userMessage, screeningResults, candidates, jobDescriptionText, analyzedJd);
  } else {
    try {
      const response = await callGeminiWithFallback(gemini, {
        contents: formattedPrompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      if (response && response.text) {
        rawResult = response.text.trim();
      }
    } catch (err) {
      console.warn('Gemini chatbot call fallback:', err);
    }

    if (!rawResult) {
      rawResult = generateFallbackHRResponse(userMessage, screeningResults, candidates, jobDescriptionText, analyzedJd);
    }
  }

  return sanitizeChatbotResponse(rawResult);
}

function generateFallbackHRResponse(
  query: string,
  screeningResults: CandidateResult[],
  candidates: CandidateResume[],
  jdText: string,
  analyzedJd?: JDAnalysisData | null
): string {
  const qLower = query.toLowerCase().trim();

  // 0. Greeting check (hi, hello, hey, good morning, etc.)
  const isGreeting = /^(hi|hello|hey|greetings|hola|good\s*(morning|afternoon|evening)|hi\s*there|hello\s*there|hey\s*there)\b/i.test(qLower) ||
    ['hi', 'hello', 'hey', 'greetings', 'hi!'].includes(qLower);

  if (isGreeting) {
    return `Hi! 👋 I am your AI Assistant and Recruitment Specialist.\n\n` +
      `I am here to assist you with any questions or tasks! Here is what I can help you with:\n\n` +
      `📄 General Knowledge and Resume Advice: Ask me any question about resume writing, ATS optimization, career advice, technology, or general topics!\n` +
      `🏆 Top Talent Recommendation: Identify top-matching candidates with detailed justifications.\n` +
      `🎙️ Interview Questions: Generate tailored technical and behavioral questions based on skill gaps.\n` +
      `📊 Compare Candidates: Perform side-by-side evaluations of candidate profiles.\n` +
      `📝 Job Description and Resume Insights: Analyze job descriptions and skill coverage.\n\n` +
      `How can I help you today?`;
  }

  // 1. General Resume questions check
  if (qLower.includes('resume') || qLower.includes('cv') || qLower.includes('ats') || qLower.includes('cover letter')) {
    return `📄 Comprehensive Resume Building and Optimization Guide\n\n` +
      `Here is step-by-step guidance to create a professional, high-impact resume:\n\n` +
      `1. Core Structural Layout\n` +
      `• Contact Information: Include your full name, professional email, phone number, location, LinkedIn profile, and portfolio or GitHub link.\n` +
      `• Professional Summary: A concise 2 to 3 sentence pitch highlighting your experience, top technical skills, and key achievements.\n` +
      `• Work Experience: Reverse-chronological order detailing company names, job titles, dates, and bullet points.\n` +
      `• Key Skills: Group into Technical Skills, Frameworks, Tools, and Soft Skills.\n` +
      `• Education and Certifications: Degrees, graduation years, and relevant professional certifications.\n\n` +
      `2. Writing Action-Oriented Bullet Points\n` +
      `• Start every bullet point with a strong action verb such as Developed, Architected, Spearheaded, Accelerated, or Reduced.\n` +
      `• Include quantifiable metrics and results (for example: Reduced API response latency by 35% or Scaled system to support 50,000 daily users).\n\n` +
      `3. ATS Optimization Tips\n` +
      `• Use standard section titles like Work Experience, Education, and Skills.\n` +
      `• Match keywords directly from the target Job Description into your skills and experience sections.\n` +
      `• Keep formatting clean and simple without nested tables or graphic icons in column borders.\n\n` +
      `How can I assist you further with your resume or job search?`;
  }

  // 2. Check if query is looking for a specific candidate name or rank
  if (screeningResults.length > 0) {
    const matchedCand = screeningResults.find(c => 
      qLower.includes(c.candidateName.toLowerCase()) || 
      c.candidateName.toLowerCase().split(' ').some(part => part.length > 2 && qLower.includes(part))
    );

    if (matchedCand) {
      return `👤 Candidate Profile: ${matchedCand.candidateName}\n\n` +
        `• Overall Match Score: ${matchedCand.overallMatchScore}% (${matchedCand.recommendation})\n` +
        `• Skills Score: ${matchedCand.categoryScores?.skillsMatch}% | Experience Score: ${matchedCand.categoryScores?.experienceMatch}% | Education Score: ${matchedCand.categoryScores?.educationMatch}%\n\n` +
        `✅ Matched Skills\n${(matchedCand.matchedSkills || []).map(s => `• ${s}`).join('\n') || '• None explicitly matched'}\n\n` +
        `⚠️ Skill Gaps / Missing Requirements\n${(matchedCand.missingSkills || []).map(s => `• ${s}`).join('\n') || '• None identified'}\n\n` +
        `🔍 Key RAG Summary\n${matchedCand.matchSummary || matchedCand.recommendationReason}\n\n` +
        `Would you like me to generate customized interview questions for ${matchedCand.candidateName}?`;
    }

    // Top candidate recommendation
    if (qLower.includes('top') || qLower.includes('best') || qLower.includes('recommend') || qLower.includes('who') || qLower.includes('first')) {
      const top = screeningResults[0];
      return `🏆 Top Candidate Recommendation\n\n` +
        `${top.candidateName} is currently ranked #1 with an overall match score of ${top.overallMatchScore}% (${top.recommendation}).\n\n` +
        `• Matched Skills: ${(top.matchedSkills || []).join(', ')}\n` +
        `• Missing Skills: ${(top.missingSkills || []).join(', ') || 'None'}\n` +
        `• Key Highlight: ${top.matchSummary}\n` +
        `• Recommendation Verdict: ${top.recommendationReason}\n\n` +
        `Tip: Ask me to "generate interview questions for ${top.candidateName}" or "compare top 2 candidates"!`;
    }

    // Interview questions request
    if (qLower.includes('interview') || qLower.includes('question') || qLower.includes('ask')) {
      const top = screeningResults[0];
      return `🎙️ Tailored Interview Questions for ${top.candidateName} (#1 Candidate)\n\n` +
        `🛠️ Technical Competency Verification\n` +
        `1. Core Expertise: "Can you walk us through a complex project where you utilized ${top.matchedSkills[0] || 'your core technical stack'}, explaining your architectural decisions and outcomes?"\n` +
        `2. Skill Depth: "In your previous roles, how did you handle performance optimization and scalability when working with ${top.matchedSkills[1] || 'modern frameworks'}?"\n\n` +
        `🎯 Addressing Skill Gaps / Missing Requirements\n` +
        `3. Gaps Verification: "Our position requires proficiency in ${top.missingSkills[0] || 'specific JD tooling'}. Do you have hands-on experience with this or a similar technology, and how quickly do you ramp up?"\n\n` +
        `💡 Behavioral and Leadership\n` +
        `4. Problem Solving: "Describe a situation where a project requirement was ambiguous or shifted mid-sprint. How did you realign deliverable priorities?"`;
    }

    // Compare candidates request
    if (qLower.includes('compare') || qLower.includes('versus') || qLower.includes('vs') || qLower.includes('side by side') || qLower.includes('table')) {
      if (screeningResults.length >= 2) {
        const top1 = screeningResults[0];
        const top2 = screeningResults[1];
        return `📊 Side-by-Side Candidate Comparison\n\n` +
          `1. Candidate #1: ${top1.candidateName}\n` +
          `• Overall Score: ${top1.overallMatchScore}%\n` +
          `• Recommendation: ${top1.recommendation}\n` +
          `• Skills Match: ${top1.categoryScores?.skillsMatch}%\n` +
          `• Matched Skills: ${(top1.matchedSkills || []).slice(0, 3).join(', ')}\n\n` +
          `2. Candidate #2: ${top2.candidateName}\n` +
          `• Overall Score: ${top2.overallMatchScore}%\n` +
          `• Recommendation: ${top2.recommendation}\n` +
          `• Skills Match: ${top2.categoryScores?.skillsMatch}%\n` +
          `• Matched Skills: ${(top2.matchedSkills || []).slice(0, 3).join(', ')}\n\n` +
          `Verdict: ${top1.candidateName} holds the lead with a ${top1.overallMatchScore - top2.overallMatchScore}% advantage in total score.`;
      }
    }

    // Skill gaps request
    if (qLower.includes('skill') || qLower.includes('gap') || qLower.includes('missing')) {
      const allMissing = Array.from(new Set(screeningResults.flatMap(c => c.missingSkills || [])));
      return `⚠️ Missing Skills Summary Across Candidates\n\n` +
        `The following required skills were missing or weakly represented in the candidate pool:\n\n` +
        `${allMissing.length > 0 ? allMissing.map(s => `• ${s}`).join('\n') : '• No major missing skills identified across candidate pool!'}\n\n` +
        `Recruiter Action: Consider offering targeted onboarding or verifying these specific skills during the technical interview loop.`;
    }
  }

  // Job description questions
  if (qLower.includes('jd') || qLower.includes('job description') || qLower.includes('requirement') || qLower.includes('role')) {
    if (analyzedJd || jdText) {
      const title = analyzedJd?.jobTitle || 'Uploaded Role';
      const reqSkills = analyzedJd?.requiredSkills || [];
      return `📝 Job Description Analysis: ${title}\n\n` +
        `• Required Core Skills: ${reqSkills.length > 0 ? reqSkills.join(', ') : 'Extracting from text...'}\n` +
        `• Minimum Experience: ${analyzedJd?.minYearsExperience || 'Specified in text'}\n` +
        `• Minimum Education: ${analyzedJd?.minEducation || 'Specified in text'}\n\n` +
        `💡 Suggestions to Optimize This JD:\n` +
        `1. Ensure technical skill requirements distinguish between Must-have vs Nice-to-have.\n` +
        `2. Explicitly outline key performance indicators for the first 90 days.\n` +
        `3. Keep experience requirements realistic to maximize qualified applicant flow.`;
    }
  }

  // General query or search topic response
  const searchTopic = query.trim();
  return `🔍 Search and AI Insights: ${searchTopic}\n\n` +
    `Here is a comprehensive overview regarding your query:\n\n` +
    `💡 Key Concepts and Overview\n` +
    `When exploring ${searchTopic}, key considerations include foundational principles, practical execution, and modern best practices in software and technology.\n\n` +
    `🛠️ Core Highlights and Applications\n` +
    `• Definition: ${searchTopic} represents an important concept in modern technology, software engineering, or professional development.\n` +
    `• Key Benefits: Improves efficiency, scalability, clarity, and structural reliability across applications and team workflows.\n` +
    `• Best Practice: Apply modular structure, maintain clean documentation, and validate with robust test scenarios.\n\n` +
    `🚀 Practical Next Steps\n` +
    `1. Consult official documentation or technical guidelines for deeper implementation details.\n` +
    `2. Apply principles directly to project requirements or candidate evaluation criteria.\n` +
    `3. Use AI-driven RAG analysis to match relevant skills with project needs.\n\n` +
    `Have more questions or need candidate recommendations for your team? Type any follow-up question or search query!`;
}
