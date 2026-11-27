import { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import { FileText, Upload, Trash2, Star, Plus, CheckCircle } from 'lucide-react';

export default function Resumes() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef();

  const fetchResumes = () => {
    api.get('/jobseeker/resumes')
      .then(r => setResumes(r.data?.data?.resumes || []))
      .catch(() => toast.error('Failed to load resumes'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchResumes(); }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.pdf')) { toast.error('Only PDF files are allowed'); return; }
    setUploading(true);
    const fd = new FormData();
    fd.append('resume', file);
    fd.append('title', file.name.replace(/\.pdf$/i, ''));
    try {
      const r = await api.post('/jobseeker/resumes/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Resume uploaded successfully!');
      fetchResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await api.patch(`/jobseeker/resumes/${id}/primary`);
      setResumes(prev => prev.map(r => ({ ...r, isPrimary: r._id === id })));
      toast.success('Primary resume updated');
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resume?')) return;
    try {
      await api.delete(`/jobseeker/resumes/${id}`);
      setResumes(prev => prev.filter(r => r._id !== id));
      toast.success('Resume deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return (
    <div className="animate-pulse space-y-4">
      {Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-24 bg-slate-200 rounded-xl" />)}
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Resumes</h1>
          <p className="text-slate-500 text-sm mt-1">{resumes.length} resume{resumes.length !== 1 ? 's' : ''}</p>
        </div>
        <div>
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

      {resumes.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-700 mb-1">No resumes yet</h3>
          <p className="text-sm text-slate-500 mb-4">Upload a PDF resume to get started</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Upload className="w-4 h-4" /> Upload Resume
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {resumes.map(resume => (
            <div key={resume._id} className={`bg-white rounded-xl border transition-all p-5 ${resume.isPrimary ? 'border-blue-300 shadow-sm' : 'border-slate-100'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${resume.isPrimary ? 'bg-blue-100' : 'bg-slate-100'}`}>
                    <FileText className={`w-5 h-5 ${resume.isPrimary ? 'text-blue-600' : 'text-slate-400'}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 truncate">{resume.title}</h3>
                      {resume.isPrimary && (
                        <span className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                          <CheckCircle className="w-3 h-3" /> Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 capitalize">{resume.type} · {new Date(resume.createdAt).toLocaleDateString()}</p>
                    {resume.extractedSkills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {resume.extractedSkills.slice(0, 5).map(s => (
                          <span key={s} className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">{s}</span>
                        ))}
                        {resume.extractedSkills.length > 5 && (
                          <span className="text-xs text-slate-400">+{resume.extractedSkills.length - 5} more</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {resume.fileUrl && (
                    <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">
                      View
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

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-blue-800 mb-1">💡 AI Resume Tips</h3>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Upload a PDF resume to automatically extract your skills</li>
          <li>• Keep your primary resume up-to-date for best AI match scores</li>
          <li>• Tailor your resume keywords to match job descriptions</li>
        </ul>
      </div>
    </div>
  );
}
