import { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import { FileText, Upload, Trash2, CheckCircle, Sparkles, PlusCircle, X } from 'lucide-react';

export default function Resumes() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [savingBuilder, setSavingBuilder] = useState(false);
  const [builderForm, setBuilderForm] = useState({
    title: '',
    fullName: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    skillsText: '',
    experienceTitle: '',
    experienceCompany: '',
    experienceDuration: '',
    experienceDescription: '',
    educationInstitution: '',
    educationDegree: '',
    educationYear: '',
    projectName: '',
    projectTech: '',
    projectDescription: '',
    isPrimary: true,
  });
  const fileInputRef = useRef();

  const fetchResumes = () => {
    api.get('/jobseeker/resumes')
      .then((r) => setResumes(r.data?.data?.resumes || []))
      .catch(() => toast.error('Failed to load resumes'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchResumes(); }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error('Only PDF files are allowed'); return; }
    setUploading(true);
    const fd = new FormData();
    fd.append('resume', file);
    fd.append('title', file.name.replace(/\.pdf$/i, ''));
    try {
      await api.post('/jobseeker/resumes/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Resume uploaded and parsed!');
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveBuilder = async (e) => {
    e.preventDefault();
    if (!builderForm.fullName.trim()) {
      toast.error('Full Name is required');
      return;
    }
    setSavingBuilder(true);
    try {
      const skills = builderForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean);
      const structuredData = {
        fullName: builderForm.fullName,
        email: builderForm.email,
        phone: builderForm.phone,
        location: builderForm.location,
        summary: builderForm.summary,
        skills,
        experience: builderForm.experienceTitle
          ? [{
              title: builderForm.experienceTitle,
              company: builderForm.experienceCompany,
              duration: builderForm.experienceDuration,
              description: builderForm.experienceDescription,
            }]
          : [],
        education: builderForm.educationInstitution
          ? [{
              institution: builderForm.educationInstitution,
              degree: builderForm.educationDegree,
              year: builderForm.educationYear,
            }]
          : [],
        projects: builderForm.projectName
          ? [{
              name: builderForm.projectName,
              tech: builderForm.projectTech,
              description: builderForm.projectDescription,
            }]
          : [],
      };
      await api.post('/jobseeker/resumes/builder', {
        title: builderForm.title || `${builderForm.fullName} Resume`,
        structuredData,
        isPrimary: builderForm.isPrimary,
      });
      toast.success('Resume built and saved!');
      setShowBuilder(false);
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save resume');
    } finally {
      setSavingBuilder(false);
    }
  };

  const handleAnalyze = async (resume) => {
    setAnalyzingId(resume._id);
    try {
      const res = await api.post('/ai/analyze-resume', { resumeId: resume._id });
      setAnalysisResult({ title: resume.title, ...res.data?.data });
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI analysis failed');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await api.patch(`/jobseeker/resumes/${id}/primary`);
      setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r._id === id })));
      toast.success('Primary resume updated');
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resume?')) return;
    try {
      await api.delete(`/jobseeker/resumes/${id}`);
      setResumes((prev) => prev.filter((r) => r._id !== id));
      toast.success('Resume deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return (
    <div className="animate-pulse space-y-4">
      {Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
    </div>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Resumes</h1>
          <p className="text-slate-500 text-sm mt-1">{resumes.length} resume{resumes.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowBuilder(true)}
            className="inline-flex items-center gap-2 border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Build Resume
          </button>
          <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleUpload} />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload PDF Resume'}
          </button>
        </div>
      </div>

      {/* AI Analysis Result Panel */}
      {analysisResult && (
        <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-indigo-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" /> AI Resume Analysis — {analysisResult.title}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-indigo-700 bg-white px-3 py-0.5 rounded-full border border-indigo-200">
                {analysisResult.overallScore}/100
              </span>
              <button onClick={() => setAnalysisResult(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {analysisResult.strengths?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-green-700 mb-1">Strengths</p>
              <ul className="text-xs text-slate-700 space-y-1">
                {analysisResult.strengths.map((s, i) => <li key={i}>✓ {s}</li>)}
              </ul>
            </div>
          )}
          {analysisResult.weaknesses?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-amber-700 mb-1">Areas to Improve</p>
              <ul className="text-xs text-slate-700 space-y-1">
                {analysisResult.weaknesses.map((w, i) => <li key={i}>• {w}</li>)}
              </ul>
            </div>
          )}
          {analysisResult.suggestions?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-blue-700 mb-1">Actionable Suggestions</p>
              <ul className="text-xs text-slate-700 space-y-1">
                {analysisResult.suggestions.map((sg, i) => <li key={i}>→ {sg}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-700 mb-1">No resumes yet</h3>
          <p className="text-sm text-slate-500 mb-4">Upload a PDF resume or build one with our Resume Builder</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => setShowBuilder(true)} className="border border-blue-200 text-blue-600 text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-blue-50">
              Build Resume
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors"
            >
              <Upload className="w-4 h-4" /> Upload PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {resumes.map((resume) => (
            <div key={resume._id} className={`bg-white rounded-xl border transition-all p-5 ${resume.isPrimary ? 'border-blue-300 shadow-sm' : 'border-slate-100'}`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${resume.isPrimary ? 'bg-blue-100' : 'bg-slate-100'}`}>
                    <FileText className={`w-5 h-5 ${resume.isPrimary ? 'text-blue-600' : 'text-slate-400'}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-900 truncate">{resume.title}</h3>
                      {resume.isPrimary && (
                        <span className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                          <CheckCircle className="w-3 h-3" /> Primary
                        </span>
                      )}
                      {resume.aiAnalysis?.overallScore && (
                        <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-semibold">
                          AI Score: {resume.aiAnalysis.overallScore}/100
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize">{resume.type} · {new Date(resume.createdAt).toLocaleDateString()}</p>
                    {resume.extractedSkills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {resume.extractedSkills.slice(0, 6).map((s) => (
                          <span key={s} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">{s}</span>
                        ))}
                        {resume.extractedSkills.length > 6 && (
                          <span className="text-xs text-slate-400">+{resume.extractedSkills.length - 6} more</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleAnalyze(resume)}
                    disabled={analyzingId === resume._id}
                    className="inline-flex items-center gap-1 text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg font-medium disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzingId === resume._id ? 'Analyzing...' : 'AI Analyze'}
                  </button>
                  {resume.fileUrl && (
                    <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline px-2">
                      View PDF
                    </a>
                  )}
                  {!resume.isPrimary && (
                    <button
                      onClick={() => handleSetPrimary(resume._id)}
                      className="text-xs text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600 px-2 py-1 rounded-lg transition-colors"
                    >
                      Set Primary
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(resume._id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resume Builder Modal */}
      {showBuilder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form onSubmit={handleSaveBuilder} className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Resume Builder</h2>
              <button type="button" onClick={() => setShowBuilder(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <input type="text" placeholder="Resume Title (e.g. Full Stack Resume)" value={builderForm.title}
                onChange={(e) => setBuilderForm((f) => ({ ...f, title: e.target.value }))}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-2" />
              <input type="text" required placeholder="Full Name *" value={builderForm.fullName}
                onChange={(e) => setBuilderForm((f) => ({ ...f, fullName: e.target.value }))}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input type="email" placeholder="Email" value={builderForm.email}
                onChange={(e) => setBuilderForm((f) => ({ ...f, email: e.target.value }))}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input type="text" placeholder="Phone" value={builderForm.phone}
                onChange={(e) => setBuilderForm((f) => ({ ...f, phone: e.target.value }))}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input type="text" placeholder="Location" value={builderForm.location}
                onChange={(e) => setBuilderForm((f) => ({ ...f, location: e.target.value }))}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>

            <textarea placeholder="Professional Summary" rows={3} value={builderForm.summary}
              onChange={(e) => setBuilderForm((f) => ({ ...f, summary: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none" />

            <input type="text" placeholder="Skills (comma-separated, e.g. React, Node.js, MongoDB)" value={builderForm.skillsText}
              onChange={(e) => setBuilderForm((f) => ({ ...f, skillsText: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-600 mb-2">Recent Experience</p>
              <div className="grid sm:grid-cols-3 gap-2">
                <input type="text" placeholder="Job Title" value={builderForm.experienceTitle}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, experienceTitle: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Company" value={builderForm.experienceCompany}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, experienceCompany: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Duration (e.g. 2023-2025)" value={builderForm.experienceDuration}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, experienceDuration: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <textarea placeholder="Key achievements / responsibilities" rows={2} value={builderForm.experienceDescription}
                onChange={(e) => setBuilderForm((f) => ({ ...f, experienceDescription: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none mt-2" />
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-600 mb-2">Education</p>
              <div className="grid sm:grid-cols-3 gap-2">
                <input type="text" placeholder="Institution" value={builderForm.educationInstitution}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, educationInstitution: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Degree" value={builderForm.educationDegree}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, educationDegree: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Graduation Year" value={builderForm.educationYear}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, educationYear: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-600 mb-2">Featured Project</p>
              <div className="grid sm:grid-cols-2 gap-2">
                <input type="text" placeholder="Project Name" value={builderForm.projectName}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, projectName: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <input type="text" placeholder="Tech Stack" value={builderForm.projectTech}
                  onChange={(e) => setBuilderForm((f) => ({ ...f, projectTech: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <textarea placeholder="Project description" rows={2} value={builderForm.projectDescription}
                onChange={(e) => setBuilderForm((f) => ({ ...f, projectDescription: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm resize-none mt-2" />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={builderForm.isPrimary}
                onChange={(e) => setBuilderForm((f) => ({ ...f, isPrimary: e.target.checked }))} />
              Set as Primary Resume
            </label>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowBuilder(false)} className="flex-1 border border-slate-200 text-slate-700 py-2.5 rounded-xl text-sm font-medium">
                Cancel
              </button>
              <button type="submit" disabled={savingBuilder} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60">
                {savingBuilder ? 'Saving...' : 'Save Built Resume'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
