import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import { Save, Plus, ArrowLeft, Sparkles } from 'lucide-react';

const CATEGORIES = ['Software Engineering', 'Frontend Development', 'Backend & Cloud', 'AI & Data Science', 'DevOps & SRE', 'Product & Design', 'Technology', 'Marketing', 'Sales', 'Finance', 'Healthcare', 'Education', 'HR', 'Operations', 'Other'];

const InputField = ({ label, value, onChange, type = 'text', placeholder, required }) => (
  <div>
    <label className="text-sm font-medium text-slate-700 mb-1 block">{label}{required && <span className="text-red-500 ml-1">*</span>}</label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
    />
  </div>
);

const SelectField = ({ label, value, onChange, options }) => (
  <div>
    <label className="text-sm font-medium text-slate-700 mb-1 block">{label}</label>
    <select
      value={value}
      onChange={onChange}
      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
    >
      {options.map((o) => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
    </select>
  </div>
);

const ListBuilder = ({ label, items, input, setInput, onAdd, onRemove, required }) => (
  <div>
    <label className="text-sm font-medium text-slate-700 mb-1 block">
      {label}{required && <span className="text-red-500 ml-1">*</span>}
    </label>
    <div className="flex gap-2 mb-2">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onAdd())}
        placeholder="Type item and press Enter or click +"
        className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500"
      />
      <button type="button" onClick={onAdd} className="bg-purple-600 text-white px-3 py-2.5 rounded-xl hover:bg-purple-700">
        <Plus className="w-4 h-4" />
      </button>
    </div>
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="flex items-center gap-1 bg-purple-50 text-purple-700 text-sm px-3 py-1 rounded-full">
          {item}
          <button type="button" onClick={() => onRemove(item)} className="hover:text-red-600 ml-1">×</button>
        </span>
      ))}
    </div>
  </div>
);

export default function PostJob() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Software Engineering',
    employmentType: 'full-time',
    workMode: 'onsite',
    location: '',
    experienceLevel: 'mid',
    minExperienceYears: 0,
    maxExperienceYears: 5,
    salaryMin: '',
    salaryMax: '',
    salaryCurrency: 'USD',
    openings: 1,
    deadline: '',
    status: 'active',
    skillsRequired: [],
    responsibilities: [],
    requirements: [],
  });
  const [skillInput, setSkillInput] = useState('');
  const [responsibilityInput, setResponsibilityInput] = useState('');
  const [requirementInput, setRequirementInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);

  useEffect(() => {
    if (isEdit) {
      api.get(`/jobs/${id}`).then((r) => {
        const job = r.data?.data?.job;
        if (job) {
          setForm({
            title: job.title || '',
            description: job.description || '',
            category: job.category || 'Software Engineering',
            employmentType: job.employmentType || 'full-time',
            workMode: job.workMode || 'onsite',
            location: job.location || '',
            experienceLevel: job.experienceLevel || 'mid',
            minExperienceYears: job.minExperienceYears || 0,
            maxExperienceYears: job.maxExperienceYears || 5,
            salaryMin: job.salaryMin || '',
            salaryMax: job.salaryMax || '',
            salaryCurrency: job.salaryCurrency || 'USD',
            openings: job.openings || 1,
            deadline: job.deadline ? job.deadline.substring(0, 10) : '',
            status: job.status || 'active',
            skillsRequired: job.skillsRequired || [],
            responsibilities: job.responsibilities || [],
            requirements: job.requirements || [],
          });
        }
      }).catch(() => toast.error('Failed to load job'))
        .finally(() => setFetchLoading(false));
    }
  }, [id]);

  const setF = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const addToList = (key, input, setter) => {
    const v = input.trim();
    if (v && !form[key].includes(v)) {
      setF(key, [...form[key], v]);
      setter('');
    }
  };

  const removeFromList = (key, item) => setF(key, form[key].filter((x) => x !== item));

  const handleGenerateJD = async () => {
    if (!form.title.trim()) {
      toast.error('Please enter a Job Title first');
      return;
    }
    setGeneratingAi(true);
    try {
      const res = await api.post('/ai/generate-job-description', {
        title: form.title,
        skills: form.skillsRequired,
        experienceLevel: form.experienceLevel,
        workMode: form.workMode,
        employmentType: form.employmentType,
      });
      const generated = res.data?.data;
      if (generated) {
        setForm((f) => ({
          ...f,
          description: generated.description || f.description,
          responsibilities: generated.responsibilities?.length ? generated.responsibilities : f.responsibilities,
          requirements: generated.requirements?.length ? generated.requirements : f.requirements,
          skillsRequired: f.skillsRequired.length ? f.skillsRequired : (generated.suggestedSkills || []),
        }));
        toast.success('Job description generated with AI!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI generation failed');
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.title.trim().length < 3) {
      toast.error('Job title must be at least 3 characters');
      return;
    }
    if (!form.description.trim() || form.description.trim().length < 20) {
      toast.error('Job description must be at least 20 characters');
      return;
    }
    if (!form.location.trim()) {
      toast.error('Location is required');
      return;
    }
    if (form.skillsRequired.length === 0) {
      toast.error('Please add at least 1 required skill');
      return;
    }

    setLoading(true);
    const payload = {
      ...form,
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      minExperienceYears: Number(form.minExperienceYears) || 0,
      maxExperienceYears: Number(form.maxExperienceYears) || 0,
      openings: Number(form.openings) || 1,
      deadline: form.deadline || undefined,
    };
    try {
      if (isEdit) {
        await api.put(`/jobs/${id}`, payload);
        toast.success('Job updated successfully!');
      } else {
        await api.post('/jobs', payload);
        toast.success('Job posted successfully!');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save job');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <div className="animate-pulse h-96 bg-slate-200 rounded-xl" />;

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-purple-600 mb-1">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Job' : 'Post a New Job'}</h1>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {loading ? 'Saving...' : isEdit ? 'Update Job' : 'Post Job'}
        </button>
      </div>

      {/* Basic Info */}
      <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-semibold text-slate-900">Basic Information</h2>
          <button
            type="button"
            onClick={handleGenerateJD}
            disabled={generatingAi}
            className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generatingAi ? 'Generating JD...' : 'Generate Description with AI'}
          </button>
        </div>

        <InputField label="Job Title" value={form.title} onChange={(e) => setF('title', e.target.value)} placeholder="e.g. Senior React Developer" required />
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Description <span className="text-red-500">*</span> (min 20 chars)</label>
          <textarea
            value={form.description}
            onChange={(e) => setF('description', e.target.value)}
            rows={6}
            required
            placeholder="Describe the role, what the team does, and what success looks like..."
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500 resize-none"
          />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <SelectField label="Category" value={form.category} onChange={(e) => setF('category', e.target.value)} options={CATEGORIES} />
          <SelectField label="Employment Type" value={form.employmentType} onChange={(e) => setF('employmentType', e.target.value)} options={[
            { value: 'full-time', label: 'Full Time' },
            { value: 'part-time', label: 'Part Time' },
            { value: 'contract', label: 'Contract' },
            { value: 'internship', label: 'Internship' },
            { value: 'freelance', label: 'Freelance' },
          ]} />
          <SelectField label="Work Mode" value={form.workMode} onChange={(e) => setF('workMode', e.target.value)} options={[
            { value: 'remote', label: 'Remote' },
            { value: 'hybrid', label: 'Hybrid' },
            { value: 'onsite', label: 'Onsite' },
          ]} />
          <InputField label="Location" value={form.location} onChange={(e) => setF('location', e.target.value)} placeholder="City, Country or Remote" required />
          <SelectField label="Experience Level" value={form.experienceLevel} onChange={(e) => setF('experienceLevel', e.target.value)} options={[
            { value: 'entry', label: 'Entry Level' },
            { value: 'mid', label: 'Mid Level' },
            { value: 'senior', label: 'Senior Level' },
            { value: 'lead', label: 'Lead / Manager' },
          ]} />
          <InputField label="Number of Openings" value={form.openings} onChange={(e) => setF('openings', e.target.value)} type="number" placeholder="1" />
        </div>
      </div>

      {/* Salary & Experience */}
      <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900">Compensation & Experience</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InputField label="Min Salary" value={form.salaryMin} onChange={(e) => setF('salaryMin', e.target.value)} type="number" placeholder="50000" />
          <InputField label="Max Salary" value={form.salaryMax} onChange={(e) => setF('salaryMax', e.target.value)} type="number" placeholder="80000" />
          <SelectField label="Currency" value={form.salaryCurrency} onChange={(e) => setF('salaryCurrency', e.target.value)} options={['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']} />
          <InputField label="Application Deadline" value={form.deadline} onChange={(e) => setF('deadline', e.target.value)} type="date" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <InputField label="Min Experience (years)" value={form.minExperienceYears} onChange={(e) => setF('minExperienceYears', e.target.value)} type="number" />
          <InputField label="Max Experience (years)" value={form.maxExperienceYears} onChange={(e) => setF('maxExperienceYears', e.target.value)} type="number" />
        </div>
      </div>

      {/* Lists */}
      <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-5">
        <h2 className="font-semibold text-slate-900">Details</h2>
        <ListBuilder
          label="Required Skills"
          required
          items={form.skillsRequired}
          input={skillInput}
          setInput={setSkillInput}
          onAdd={() => addToList('skillsRequired', skillInput, setSkillInput)}
          onRemove={(item) => removeFromList('skillsRequired', item)}
        />
        <ListBuilder
          label="Responsibilities"
          items={form.responsibilities}
          input={responsibilityInput}
          setInput={setResponsibilityInput}
          onAdd={() => addToList('responsibilities', responsibilityInput, setResponsibilityInput)}
          onRemove={(item) => removeFromList('responsibilities', item)}
        />
        <ListBuilder
          label="Requirements"
          items={form.requirements}
          input={requirementInput}
          setInput={setRequirementInput}
          onAdd={() => addToList('requirements', requirementInput, setRequirementInput)}
          onRemove={(item) => removeFromList('requirements', item)}
        />
      </div>

      {/* Status */}
      <div className="bg-white rounded-xl border border-slate-100 p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Job Status</h2>
        <div className="flex gap-4">
          {['active', 'draft', 'paused'].map((s) => (
            <label key={s} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="status"
                value={s}
                checked={form.status === s}
                onChange={() => setF('status', s)}
                className="accent-purple-600"
              />
              <span className="text-sm font-medium text-slate-700 capitalize">{s}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-8 py-3 rounded-xl transition-colors disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {loading ? 'Saving...' : isEdit ? 'Update Job' : 'Post Job'}
        </button>
      </div>
    </form>
  );
}
