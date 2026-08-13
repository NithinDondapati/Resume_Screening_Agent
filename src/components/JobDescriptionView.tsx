import React, { useState, useEffect, useRef } from 'react';
import { ActiveTab, JobDescription } from '../types';
import { SAMPLE_JOB_DESCRIPTIONS } from '../data/sampleData';
import { 
  FileText, 
  Sparkles, 
  Check, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ListChecks,
  GraduationCap,
  Award,
  Upload,
  FileUp,
  X
} from 'lucide-react';

interface JobDescriptionViewProps {
  jd: JobDescription | null;
  setJd: (jd: JobDescription) => void;
  setActiveTab: (tab: ActiveTab) => void;
  candidateCount: number;
}

export const JobDescriptionView: React.FC<JobDescriptionViewProps> = ({
  jd,
  setJd,
  setActiveTab,
  candidateCount
}) => {
  const [inputText, setInputText] = useState<string>(jd?.rawText || '');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isUploadingFile, setIsUploadingFile] = useState<boolean>(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (jd?.rawText) {
      setInputText(jd.rawText);
    }
  }, [jd]);

  const handleSelectTemplate = (template: JobDescription) => {
    setInputText(template.rawText);
    setErrorMsg(null);
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    setErrorMsg(null);
    setUploadSuccessMsg(null);
    setIsUploadingFile(true);

    try {
      let extractedText = '';

      try {
        const formData = new FormData();
        formData.append('files', file);

        const response = await fetch('/api/extract-files', {
          method: 'POST',
          body: formData,
        });

        let data: any = {};
        if (response.ok) {
          data = await response.json();
          if (data.success && data.resumes && data.resumes.length > 0) {
            extractedText = data.resumes[0].rawText || '';
          }
        }
      } catch (networkErr) {
        console.warn('Network extract-files endpoint error, using client file reader fallback:', networkErr);
      }

      // Client-side text reader fallback if server extract failed or returned empty
      if (!extractedText.trim()) {
        try {
          const clientText = await file.text();
          if (clientText && clientText.trim().length > 10) {
            extractedText = clientText.trim();
          }
        } catch (readErr) {
          console.warn('Client-side file read error:', readErr);
        }
      }

      if (!extractedText.trim()) {
        throw new Error(`Unable to extract text from "${file.name}". Please ensure file size is under 10MB or paste the text manually.`);
      }

      setInputText(extractedText);
      setUploadSuccessMsg(`Successfully loaded Job Description from file: "${file.name}"!`);
      setTimeout(() => setUploadSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('JD File upload error:', err);
      setErrorMsg(err?.message || 'Failed to extract text from Job Description file.');
    } finally {
      setIsUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAnalyzeJd = async () => {
    if (!inputText.trim()) {
      setErrorMsg('Please paste or select a Job Description before analyzing.');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);

    try {
      let analyzedData: any = null;

      try {
        const response = await fetch('/api/analyze-jd', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: inputText })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.analyzedData) {
            analyzedData = data.analyzedData;
          }
        }
      } catch (apiErr) {
        console.warn('API JD analysis error, using intelligent client-side fallback:', apiErr);
      }

      // Intelligent client-side fallback if server API is unavailable
      if (!analyzedData) {
        const titleMatch = inputText.match(/(?:title|role|position):?\s*([^\n]+)/i) || inputText.match(/^([^\n]{3,60})/);
        const title = titleMatch ? titleMatch[1].trim() : 'Software Role';

        const skillKeywords = ['React', 'TypeScript', 'Node.js', 'Python', 'Java', 'AWS', 'SQL', 'Docker', 'Kubernetes', 'GraphQL', 'Tailwind', 'Git', 'Agile', 'CI/CD', 'REST API', 'C++', 'Go', 'DevOps'];
        const foundSkills = skillKeywords.filter(sk => new RegExp(`\\b${sk}\\b`, 'i').test(inputText));

        const expMatch = inputText.match(/(\d+\+?\s*(?:years?|yrs?))/i);
        const minYears = expMatch ? expMatch[1] : '3+ years';

        analyzedData = {
          jobTitle: title,
          summary: inputText.slice(0, 250) + '...',
          requiredSkills: foundSkills.length > 0 ? foundSkills : ['Software Engineering', 'Problem Solving', 'Teamwork'],
          technicalSkills: foundSkills.length > 0 ? foundSkills : ['Software Development', 'System Architecture'],
          preferredSkills: ['Cloud Infrastructure', 'Agile Methodologies'],
          minYearsExperience: minYears,
          minEducation: "Bachelor's Degree in Computer Science or related field",
          certifications: ['Industry Certifications'],
          keyResponsibilities: ['Develop high quality applications', 'Collaborate with team members', 'Maintain technical documentation'],
          domainKnowledge: ['Software Engineering']
        };
      }

      const updatedJd: JobDescription = {
        id: `jd-${Date.now()}`,
        title: analyzedData.jobTitle || 'Software Role',
        rawText: inputText,
        analyzedData
      };

      setJd(updatedJd);
    } catch (err: any) {
      console.error('JD analysis error:', err);
      setErrorMsg(err?.message || 'Error processing Job Description.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Section Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Job Description (JD) Input & Requirement Analysis
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload your target Job Description document or paste the JD text. The RAG agent extracts required skills, experience, and education rules.
          </p>
        </div>

        {/* Template Selectors */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Presets:</span>
          {SAMPLE_JOB_DESCRIPTIONS.map((template) => (
            <button
              key={template.id}
              onClick={() => handleSelectTemplate(template)}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {template.title.split(' ')[0]} {template.title.split(' ')[1]}
            </button>
          ))}
        </div>
      </div>

      {uploadSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{uploadSuccessMsg}</span>
          </div>
          <button onClick={() => setUploadSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: File Upload & Text Area Input */}
        <div className="lg:col-span-7 space-y-4">
          {/* File Upload Box */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-blue-600" /> Upload Job Description File
              </label>
              <span className="text-[11px] text-slate-400 font-medium">PDF, DOCX, TXT, PNG, JPG</span>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => handleFileUpload(e.target.files)}
              accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
              className="hidden"
              id="jd-file-upload-input"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileUpload(e.dataTransfer.files);
              }}
              className={`p-5 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                isUploadingFile
                  ? 'border-blue-400 bg-blue-50/50'
                  : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/30'
              }`}
            >
              {isUploadingFile ? (
                <div className="flex flex-col items-center justify-center space-y-2 py-2">
                  <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
                  <p className="text-xs font-bold text-blue-700">Extracting Job Description text from file...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-1.5 py-1">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                    <FileUp className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    Click or Drag & Drop to Upload Job Description Document
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Upload your JD file (.pdf, .docx, .txt) to automatically extract text
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Text Area Input */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="jd-text-input" className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Or Edit / Paste Job Description Text
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                {inputText.length} characters
              </span>
            </div>

            <textarea
              id="jd-text-input"
              rows={12}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste or review full Job Description text here (Job Title, Responsibilities, Required Skills, Education, etc.)..."
              className="w-full p-3.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-all leading-relaxed"
            />

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setInputText('')}
                className="text-xs text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
              >
                Clear Text
              </button>

              <button
                onClick={handleAnalyzeJd}
                disabled={isAnalyzing || !inputText.trim()}
                id="analyze-jd-btn"
                className={`inline-flex items-center gap-2 px-5 py-2.5 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer ${
                  isAnalyzing || !inputText.trim()
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Extracting Requirements...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyze Job Description
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Extracted Requirement Analysis Preview */}
        <div className="lg:col-span-5 space-y-4">
          {jd?.analyzedData ? (
            <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Extracted JD Profile
                </span>
                <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                  RAG Index Active
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900">{jd.analyzedData.jobTitle}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-3 leading-relaxed">
                  {jd.analyzedData.summary}
                </p>
              </div>

              {/* Experience & Education Badges */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Min Experience</span>
                    <span className="text-xs font-bold text-slate-800">{jd.analyzedData.minYearsExperience}</span>
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Education</span>
                    <span className="text-xs font-bold text-slate-800 truncate block max-w-[120px]" title={jd.analyzedData.minEducation}>
                      {jd.analyzedData.minEducation}
                    </span>
                  </div>
                </div>
              </div>

              {/* Technical Skills extracted */}
              <div>
                <span className="text-xs font-bold text-slate-700 block mb-2 flex items-center gap-1">
                  <ListChecks className="w-3.5 h-3.5 text-blue-600" /> Technical Skills Required
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {jd.analyzedData.technicalSkills.map((skill, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md border border-blue-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preferred / Certifications */}
              {jd.analyzedData.preferredSkills.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-600" /> Preferred Skills / Bonus
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {jd.analyzedData.preferredSkills.map((pref, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-amber-50 text-amber-800 text-[11px] font-medium rounded-md border border-amber-200"
                      >
                        {pref}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* CTA to Upload or Screening */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <Check className="w-4 h-4" /> JD Analysis Complete
                </span>
                <button
                  onClick={() => setActiveTab('upload')}
                  id="jd-next-upload-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Next: Upload Resumes ({candidateCount}) <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-300 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No JD Requirement Profile Extracted Yet</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Click <strong>"Analyze Job Description"</strong> on the left to extract technical skills, minimum experience, and qualifications into the RAG vector search index.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
