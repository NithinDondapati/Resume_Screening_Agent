import express from 'express';
import path from 'path';
import multer from 'multer';
import * as pdfParseModule from 'pdf-parse';
import mammoth from 'mammoth';
import { createServer as createViteServer } from 'vite';
import {
  analyzeJobDescriptionServer,
  callGeminiWithFallback,
  chunkResumeText,
  evaluateCandidateRAG,
  extractTextWithGemini,
  getGeminiClient,
  handleAIChatbotServer,
  retrieveRelevantChunks
} from './src/server/ragEngine';
import { CandidateResult, JDAnalysisData } from './src/types';

function cleanExtractedResumeText(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(/--\s*\d+\s*of\s*\d+\s*--/gi, '') // Remove PDFParse page markers
    .replace(/Page\s+\d+\s+of\s+\d+/gi, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '') // Remove control characters & null bytes
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ') // Collapse multiple spaces
    .replace(/\n{3,}/g, '\n\n') // Collapse excessive blank lines
    .trim();
}

function runWithTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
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

async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  let parsedText = '';

  // 1. Primary: Use PDFParse class (pdf-parse v2)
  try {
    const PDFClass = (pdfParseModule as any)?.PDFParse || (pdfParseModule as any)?.default?.PDFParse;
    if (PDFClass) {
      const parser = new PDFClass({ data: new Uint8Array(buffer) });
      const loadPromise = (async () => {
        await parser.load();
        const res = await parser.getText();
        return res?.text || '';
      })();
      parsedText = await runWithTimeout(loadPromise, 15000, '');
    }
  } catch (pdfErr) {
    console.warn('PDFParse v2 Error:', pdfErr);
  }

  // 2. Fallback: pdf-parse v1 function signature if available
  if (!parsedText || parsedText.trim().length < 20) {
    try {
      const pdfFn = typeof pdfParseModule === 'function' 
        ? pdfParseModule 
        : (pdfParseModule as any)?.default;
      if (typeof pdfFn === 'function') {
        const parsed = await runWithTimeout(pdfFn(buffer), 15000, null);
        if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
          parsedText = parsed.text.trim();
        }
      }
    } catch (err) {
      console.warn('PDFParse v1 fallback error:', err);
    }
  }

  parsedText = cleanExtractedResumeText(parsedText);

  // Check if extracted text is valid and clean
  const isBinaryJunk = parsedText.includes('%PDF-') || parsedText.includes('endobj') || parsedText.includes('xref') || parsedText.includes('stream');
  const wordMatches = parsedText.match(/[a-zA-Z]{2,}/g) || [];
  const isGarbage = !parsedText || parsedText.length < 30 || isBinaryJunk || wordMatches.length < 8;

  // 3. Fallback: Gemini AI OCR (for scanned or image PDFs)
  if (isGarbage) {
    try {
      const geminiText = await runWithTimeout(extractTextWithGemini(buffer, 'application/pdf'), 20000, '');
      if (geminiText && geminiText.length > 20) {
        return cleanExtractedResumeText(geminiText);
      }
    } catch (gErr) {
      console.error('Gemini PDF Extraction fallback failed:', gErr);
    }

    // 4. Fallback: Extract printable string sequences from PDF stream
    try {
      const strMatches = buffer.toString('utf-8', 0, Math.min(buffer.length, 500000)).match(/[A-Za-z0-9\s.,;:'"()\/\-@#&%$+=!?]{4,}/g);
      if (strMatches && strMatches.length > 0) {
        const printableText = cleanExtractedResumeText(strMatches.join(' '));
        const words = printableText.match(/[a-zA-Z]{2,}/g) || [];
        if (printableText.length > 30 && words.length >= 8) {
          return printableText;
        }
      }
    } catch (e) {
      // ignore
    }
  }

  if (parsedText && !isBinaryJunk) {
    return parsedText;
  }

  return parsedText || '';
}

async function parseDocxBuffer(buffer: Buffer): Promise<string> {
  let rawText = '';
  try {
    const docResult = await mammoth.extractRawText({ buffer });
    rawText = docResult.value || '';
  } catch (docErr) {
    console.warn('Docx Parse Error, trying XML fallback:', docErr);
  }

  rawText = cleanExtractedResumeText(rawText);
  const wordMatches = rawText.match(/[a-zA-Z]{2,}/g) || [];

  if (rawText && wordMatches.length >= 8) {
    return rawText;
  }

  // Fallback 1: Extract text from word/document.xml if buffer is a zip/docx archive
  try {
    const strBuf = buffer.toString('utf-8', 0, Math.min(buffer.length, 500000));
    const xmlMatches = strBuf.match(/<w:t[^>]*>(.*?)<\/w:t>/gi);
    if (xmlMatches && xmlMatches.length > 0) {
      const xmlText = xmlMatches.map(m => m.replace(/<[^>]+>/g, '')).join(' ').trim();
      const cleanedXml = cleanExtractedResumeText(xmlText);
      if (cleanedXml.length > 30) {
        return cleanedXml;
      }
    }
  } catch (e) {
    console.warn('Docx XML extraction fallback error:', e);
  }

  // Fallback 2: Gemini OCR / AI Vision
  try {
    const geminiText = await runWithTimeout(extractTextWithGemini(buffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), 20000, '');
    if (geminiText && geminiText.length > 20) {
      return cleanExtractedResumeText(geminiText);
    }
  } catch (e) {
    // ignore
  }

  // Fallback 3: Extract printable ASCII/UTF-8 string sequences from buffer
  const strMatches = buffer.toString('utf-8').match(/[A-Za-z0-9\s.,;:'"()\/\-@#&%$+=!?]{4,}/g);
  if (strMatches && strMatches.length > 0) {
    const printableText = cleanExtractedResumeText(strMatches.join(' '));
    if (printableText.length > 30) {
      return printableText;
    }
  }

  return rawText;
}

function parseTextOrHtmlBuffer(buffer: Buffer, ext: string): string {
  let str = buffer.toString('utf-8');

  if (ext === '.rtf') {
    str = str.replace(/\\par/gi, '\n')
      .replace(/\\[a-z0-9]+\b/gi, ' ')
      .replace(/[{}]/g, ' ');
  } else if (ext === '.html' || ext === '.htm') {
    str = str.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<\/div>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');
  }

  return cleanExtractedResumeText(str);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // Multer memory storage configuration for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit per file
  });

  // Health Check Endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Resume Screening Agent with JD Matching (RAG)' });
  });

  // 1. File Text Extraction Endpoint with Multer Error Handler
  const handleUploadMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    upload.array('files')(req, res, (err: any) => {
      if (err) {
        console.error('Multer file upload error:', err);
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File size too large. Individual files must be under 10MB.' });
          }
          return res.status(400).json({ error: `File upload error: ${err.message}` });
        }
        return res.status(400).json({ error: err.message || 'Failed to upload files.' });
      }
      next();
    });
  };

  app.post('/api/extract-files', handleUploadMiddleware, async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded.' });
      }

      const extractedResults = await Promise.all(
        files.map(async (file) => {
          try {
            const fileName = file.originalname || 'uploaded_file';
            const ext = path.extname(fileName).toLowerCase();
            let rawText = '';
            let fileType: 'pdf' | 'docx' | 'txt' = 'txt';

            if (ext === '.pdf') {
              fileType = 'pdf';
              rawText = await parsePdfBuffer(file.buffer);
            } else if (ext === '.docx' || ext === '.doc') {
              fileType = 'docx';
              rawText = await parseDocxBuffer(file.buffer);
            } else if (['.png', '.jpg', '.jpeg', '.webp', '.tiff', '.bmp'].includes(ext)) {
              fileType = 'txt';
              const mimeMap: Record<string, string> = {
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.webp': 'image/webp',
                '.tiff': 'image/tiff',
                '.bmp': 'image/bmp'
              };
              const ocrText = await runWithTimeout(
                extractTextWithGemini(file.buffer, mimeMap[ext] || 'image/png'),
                8000,
                ''
              );
              rawText = cleanExtractedResumeText(ocrText);
            } else {
              fileType = 'txt';
              rawText = parseTextOrHtmlBuffer(file.buffer, ext);
              if (!rawText || rawText.length < 20) {
                const ocrText = await runWithTimeout(
                  extractTextWithGemini(file.buffer, 'text/plain'),
                  8000,
                  ''
                );
                if (ocrText && ocrText.length > 20) {
                  rawText = cleanExtractedResumeText(ocrText);
                }
              }
            }

            // Final sanitation
            rawText = cleanExtractedResumeText(rawText);

            // Smart Candidate Email & Name Extraction
            const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            const candidateEmail = emailMatch ? emailMatch[0].toLowerCase() : '';

            let candidateName = '';
            const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

            for (let i = 0; i < Math.min(6, lines.length); i++) {
              const line = lines[i];
              const isEmailOrPhoneOrUrl = /@|\d{7,}|http|www|github|linkedin|resume|curriculum|vitae|summary|objective|profile|page\s*\d/i.test(line);
              const words = line.split(/\s+/);
              if (!isEmailOrPhoneOrUrl && words.length >= 2 && words.length <= 4 && line.length < 40) {
                const cleanName = line.replace(/[^a-zA-Z\s.]/g, '').trim();
                if (cleanName.length > 3) {
                  candidateName = cleanName;
                  break;
                }
              }
            }

            if (!candidateName) {
              candidateName = fileName
                .replace(/\.[^/.]+$/, '')
                .replace(/[_\-]/g, ' ')
                .replace(/\b(resume|cv|curriculum|vitae|2023|2024|2025|2026|final|updated|doc|docx|pdf)\b/gi, '')
                .trim();
            }

            if (!candidateName || candidateName.length < 2) {
              candidateName = 'Candidate ' + Math.floor(100 + Math.random() * 900);
            }

            return {
              id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              fileName,
              fileType,
              fileSize: `${((file.size || 0) / 1024).toFixed(1)} KB`,
              rawText: rawText || 'No text could be extracted from this document automatically. You can edit the candidate text manually.',
              candidateName,
              candidateEmail,
              uploadDate: new Date().toISOString().split('T')[0]
            };
          } catch (fileErr: any) {
            console.error(`Error parsing file ${file.originalname}:`, fileErr);
            const fileName = file.originalname || 'uploaded_file';
            let fallbackText = '';
            try {
              fallbackText = file.buffer ? file.buffer.toString('utf-8').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').trim() : '';
            } catch (e) {}

            const cleanFallback = cleanExtractedResumeText(fallbackText);
            const fallbackEmailMatch = cleanFallback.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            const candidateEmail = fallbackEmailMatch ? fallbackEmailMatch[0].toLowerCase() : '';

            const candidateName = fileName
              .replace(/\.[^/.]+$/, '')
              .replace(/[_\-]/g, ' ')
              .replace(/\b(resume|cv|curriculum|vitae|doc|docx|pdf)\b/gi, '')
              .trim() || 'Candidate';

            return {
              id: `file-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              fileName,
              fileType: 'txt',
              fileSize: `${((file.size || 0) / 1024).toFixed(1)} KB`,
              rawText: (cleanFallback && cleanFallback.length > 20) 
                ? cleanFallback 
                : 'Text extraction notice: Unable to automatically extract plain text from this file. Click to edit or paste text manually.',
              candidateName,
              candidateEmail,
              uploadDate: new Date().toISOString().split('T')[0]
            };
          }
        })
      );

      res.json({ success: true, resumes: extractedResults });
    } catch (error: any) {
      console.error('File extraction error:', error);
      res.status(500).json({ error: error?.message || 'Failed to extract text from files.' });
    }
  });

  // 2. AI Text Cleaning & Formatting Endpoint
  app.post('/api/clean-text', async (req, res) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text content is required for AI cleaning.' });
      }

      const gemini = getGeminiClient();
      if (!gemini) {
        return res.json({ success: true, cleanedText: cleanExtractedResumeText(text) });
      }

      const response = await callGeminiWithFallback(gemini, {
        contents: `You are an expert HR Resume Parsing Assistant. Clean up and reformat the following raw candidate resume text into clear, well-structured plain text.
Fix broken words, restore proper section headers (e.g. SUMMARY, EXPERIENCE, SKILLS, EDUCATION, PROJECTS), organize bullet points cleanly, and fix line wraps while preserving ALL dates, job titles, companies, names, and contact details.
Return ONLY clean reformatted plain text without markdown wrappers or conversational filler.

RAW TEXT:
${text}`
      });

      const cleaned = response?.text?.trim() || cleanExtractedResumeText(text);
      res.json({ success: true, cleanedText: cleaned });
    } catch (err: any) {
      console.warn('AI clean-text error, using regex clean:', err);
      res.json({ success: true, cleanedText: cleanExtractedResumeText(req.body.text || '') });
    }
  });

  // 2. Job Description Analysis Endpoint
  app.post('/api/analyze-jd', async (req, res) => {
    try {
      const { rawText } = req.body;
      if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
        return res.status(400).json({ error: 'Please provide a valid Job Description text.' });
      }

      const analyzedData: JDAnalysisData = await analyzeJobDescriptionServer(rawText);
      res.json({ success: true, analyzedData });
    } catch (error: any) {
      console.error('JD Analysis error:', error);
      res.status(500).json({ error: error?.message || 'Failed to analyze Job Description.' });
    }
  });

  // 3. RAG Screening & Matching Endpoint
  app.post('/api/screen-resumes', async (req, res) => {
    try {
      const { jobDescriptionText, analyzedJd, resumes } = req.body;

      if (!jobDescriptionText || !jobDescriptionText.trim()) {
        return res.status(400).json({ error: 'Job Description is required for screening.' });
      }

      if (!resumes || !Array.isArray(resumes) || resumes.length === 0) {
        return res.status(400).json({ error: 'At least one candidate resume is required for screening.' });
      }

      let jdAnalysisData: JDAnalysisData = analyzedJd;
      if (!jdAnalysisData) {
        jdAnalysisData = await analyzeJobDescriptionServer(jobDescriptionText);
      }

      const results: CandidateResult[] = await Promise.all(
        resumes.map(async (candidate) => {
          // 1. Chunking
          const chunks = chunkResumeText(candidate.id, candidate.rawText || '');

          // 2. Vector Retrieval
          const topChunks = await retrieveRelevantChunks(jobDescriptionText, chunks, 5);

          // 3. Gemini RAG Evaluation with automatic rate-limit retries & model fallbacks
          return await evaluateCandidateRAG(
            jobDescriptionText,
            jdAnalysisData,
            candidate.candidateName || candidate.fileName || 'Candidate',
            candidate.id,
            topChunks,
            candidate.rawText || '',
            candidate.candidateEmail || ''
          );
        })
      );

      // Rank candidates from highest match score to lowest
      results.sort((a, b) => b.overallMatchScore - a.overallMatchScore);
      results.forEach((cand, idx) => {
        cand.rank = idx + 1;
      });

      res.json({
        success: true,
        analyzedJd: jdAnalysisData,
        candidates: results,
        processedCount: results.length
      });
    } catch (error: any) {
      console.error('Screening error:', error);
      res.status(500).json({ error: error?.message || 'Failed to perform RAG screening.' });
    }
  });

  // 4. AI HR Chatbot Endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history, jobDescriptionText, analyzedJd, screeningResults, candidates } = req.body;

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message content is required.' });
      }

      const responseText = await handleAIChatbotServer({
        userMessage: message,
        history,
        jobDescriptionText,
        analyzedJd,
        screeningResults,
        candidates
      });

      res.json({ success: true, reply: responseText });
    } catch (error: any) {
      console.error('AI Chatbot endpoint error:', error);
      res.status(500).json({ error: error?.message || 'Failed to process AI chatbot request.' });
    }
  });

  // Catch-all 404 handler for any unmatched /api routes (prevents Vite SPA from serving index.html)
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.method} ${req.originalUrl} not found.` });
  });

  // Express JSON Error Handler for /api routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api') || req.originalUrl.startsWith('/api')) {
      console.error('API Error Middleware caught error:', err);
      const statusCode = typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : (typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500);

      if (!res.headersSent) {
        return res.status(statusCode).json({
          error: err.message || 'An internal server error occurred.'
        });
      }
    }
    next(err);
  });

  // Vite Middleware integration for dev/prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Resume Screening Agent server running on http://localhost:${PORT}`);
  });
}

startServer();
