import { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { User, Mail, Phone, MapPin, Link as LinkIcon, Github, Linkedin, Plus, Trash2, Save, Upload, Lock, GraduationCap, Briefcase } from 'lucide-react';

const InputField = ({ label, value, onChange, placeholder, type = 'text', icon: Icon, disabled }) => (
  <div>
    <label className="text-sm font-medium text-slate-700 mb-1 block">{label}</label>
    <div className="relative">
      {Icon && <Icon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />}
      <input
        type={type}
        value={value ?? ''}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full border border-slate-200 rounded-xl py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500 ${Icon ? 'pl-9 pr-4' : 'px-4'}`}
      />
    </div>
  </div>
);

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const avatarInputRef = useRef();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    headline: '',
    bio: '',
    location: '',
    experienceYears: 0,
    expectedSalaryMin: '',
    expectedSalaryMax: '',
    expectedSalaryCurrency: 'USD',
    preferredWorkMode: 'any',
    portfolioUrl: '',
    githubUrl: '',
    linkedinUrl: '',
    openToWork: true,
  });
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);

  // Change password state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    api.get('/jobseeker/profile').then((r) => {
      const p = r.data?.data?.profile;
      setForm({
        name: p?.user?.name || '',
        phone: p?.user?.phone || '',
        headline: p?.headline || '',
        bio: p?.bio || '',
        location: p?.location || '',
        experienceYears: p?.experienceYears || 0,
        expectedSalaryMin: p?.expectedSalary?.min || '',
        expectedSalaryMax: p?.expectedSalary?.max || '',
        expectedSalaryCurrency: p?.expectedSalary?.currency || 'USD',
        preferredWorkMode: p?.preferredWorkMode || 'any',
        portfolioUrl: p?.portfolioUrl || '',
        githubUrl: p?.githubUrl || '',
        linkedinUrl: p?.linkedinUrl || '',
        openToWork: p?.openToWork ?? true,
      });
      setSkills(p?.skills || []);
      setEducation(p?.education || []);
      setExperience(p?.experience || []);
    }).catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) {
      setSkills((prev) => [...prev, s]);
      setSkillInput('');
    }
  };

  const removeSkill = (s) => setSkills((prev) => prev.filter((x) => x !== s));

  const addEducation = () => {
    setEducation((prev) => [...prev, { institution: '', degree: '', fieldOfStudy: '', startYear: '', endYear: '', grade: '' }]);
  };

  const updateEducation = (idx, key, val) => {
    setEducation((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  };

  const removeEducation = (idx) => {
    setEducation((prev) => prev.filter((_, i) => i !== idx));
  };

  const addExperience = () => {
    setExperience((prev) => [...prev, { title: '', company: '', location: '', startDate: '', endDate: '', description: '' }]);
  };

  const updateExperience = (idx, key, val) => {
    setExperience((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  };

  const removeExperience = (idx) => {
    setExperience((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        headline: form.headline,
        bio: form.bio,
        location: form.location,
        experienceYears: Number(form.experienceYears) || 0,
        expectedSalary: {
          min: Number(form.expectedSalaryMin) || 0,
          max: Number(form.expectedSalaryMax) || 0,
          currency: form.expectedSalaryCurrency || 'USD',
        },
        preferredWorkMode: form.preferredWorkMode,
        portfolioUrl: form.portfolioUrl,
        githubUrl: form.githubUrl,
        linkedinUrl: form.linkedinUrl,
        openToWork: form.openToWork,
        skills,
        education: education.filter((ed) => ed.institution && ed.degree),
        experience: experience.filter((ex) => ex.title && ex.company),
      };
      await api.put('/jobseeker/profile', payload);
      await refreshUser();
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      await api.post('/jobseeker/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshUser();
      toast.success('Profile picture updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingAvatar(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    setChangingPw(true);
    try {
      await api.put('/auth/change-password', pwForm);
      toast.success('Password updated successfully!');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPw(false);
    }
  };

  if (loading) return (
    <div className="animate-pulse space-y-5 max-w-3xl">
      <div className="h-8 bg-slate-200 rounded w-1/3" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Avatar */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Profile Photo</h2>
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                {user?.avatar?.url ? (
                  <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
                ) : user?.name?.charAt(0).toUpperCase()}
              </div>
              {form.openToWork && (
                <div className="absolute -bottom-1 -right-1 bg-green-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">Open</div>
              )}
            </div>
            <div>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="flex items-center gap-2 border border-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
              </button>
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.openToWork || false}
                  onChange={(e) => setForm((f) => ({ ...f, openToWork: e.target.checked }))}
                  className="rounded"
                />
                <span className="text-sm text-slate-600">Open to Work</span>
              </label>
            </div>
          </div>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Basic Information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <InputField label="Full Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your full name" icon={User} />
            <InputField label="Email" value={user?.email} onChange={() => {}} placeholder="" type="email" icon={Mail} disabled />
            <InputField label="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+1 234 567 8900" icon={Phone} />
            <InputField label="Location" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="City, Country" icon={MapPin} />
            <div className="sm:col-span-2">
              <InputField label="Professional Headline" value={form.headline} onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))} placeholder="e.g. Full Stack React & Node.js Developer" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Experience (years)</label>
              <input
                type="number"
                min={0}
                value={form.experienceYears || 0}
                onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Preferred Work Mode</label>
              <select
                value={form.preferredWorkMode || 'any'}
                onChange={(e) => setForm((f) => ({ ...f, preferredWorkMode: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="any">Any</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Expected Min Salary</label>
              <input
                type="number"
                min={0}
                value={form.expectedSalaryMin}
                onChange={(e) => setForm((f) => ({ ...f, expectedSalaryMin: e.target.value }))}
                placeholder="60000"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-sm font-medium text-slate-700 mb-1 block">Expected Max Salary</label>
                <input
                  type="number"
                  min={0}
                  value={form.expectedSalaryMax}
                  onChange={(e) => setForm((f) => ({ ...f, expectedSalaryMax: e.target.value }))}
                  placeholder="90000"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1 block">Currency</label>
                <select
                  value={form.expectedSalaryCurrency}
                  onChange={(e) => setForm((f) => ({ ...f, expectedSalaryCurrency: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-2 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option>USD</option><option>INR</option><option>EUR</option><option>GBP</option>
                </select>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Bio / Summary</label>
            <textarea
              value={form.bio || ''}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              rows={4}
              placeholder="Tell employers about yourself..."
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Skills</h2>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
              placeholder="Add a skill (press Enter)"
              className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addSkill}
              className="bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="flex items-center gap-1 bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full">
                {s}
                <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-600 ml-1">×</button>
              </span>
            ))}
          </div>
        </div>

        {/* Work Experience */}
        <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Briefcase className="w-4 h-4 text-blue-600" /> Work Experience</h2>
            <button type="button" onClick={addExperience} className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>
          {experience.length === 0 ? (
            <p className="text-xs text-slate-400">No work experience added yet.</p>
          ) : (
            experience.map((exp, idx) => (
              <div key={idx} className="p-4 border border-slate-100 rounded-xl space-y-3 bg-slate-50/50">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-500">Experience #{idx + 1}</span>
                  <button type="button" onClick={() => removeExperience(idx)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input type="text" placeholder="Job Title" value={exp.title || ''} onChange={(e) => updateExperience(idx, 'title', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="Company" value={exp.company || ''} onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="Start Date (e.g. 2022-06)" value={exp.startDate || ''} onChange={(e) => updateExperience(idx, 'startDate', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="End Date (or Present)" value={exp.endDate || ''} onChange={(e) => updateExperience(idx, 'endDate', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                </div>
                <textarea placeholder="Description" value={exp.description || ''} onChange={(e) => updateExperience(idx, 'description', e.target.value)} rows={2}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white resize-none" />
              </div>
            ))
          )}
        </div>

        {/* Education */}
        <div className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2"><GraduationCap className="w-4 h-4 text-blue-600" /> Education</h2>
            <button type="button" onClick={addEducation} className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Education
            </button>
          </div>
          {education.length === 0 ? (
            <p className="text-xs text-slate-400">No education added yet.</p>
          ) : (
            education.map((edu, idx) => (
              <div key={idx} className="p-4 border border-slate-100 rounded-xl space-y-3 bg-slate-50/50">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-500">Education #{idx + 1}</span>
                  <button type="button" onClick={() => removeEducation(idx)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input type="text" placeholder="Institution / University" value={edu.institution || ''} onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="Degree (e.g. B.Tech)" value={edu.degree || ''} onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="Field of Study" value={edu.fieldOfStudy || ''} onChange={(e) => updateEducation(idx, 'fieldOfStudy', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                  <input type="text" placeholder="Grade / GPA" value={edu.grade || ''} onChange={(e) => updateEducation(idx, 'grade', e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Links */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Social Links</h2>
          <div className="space-y-3">
            <InputField label="Portfolio / Website" value={form.portfolioUrl} onChange={(e) => setForm((f) => ({ ...f, portfolioUrl: e.target.value }))} placeholder="https://yourportfolio.com" icon={LinkIcon} />
            <InputField label="GitHub" value={form.githubUrl} onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))} placeholder="https://github.com/username" icon={Github} />
            <InputField label="LinkedIn" value={form.linkedinUrl} onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/username" icon={Linkedin} />
          </div>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Lock className="w-4 h-4 text-slate-500" /> Change Password</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <InputField label="Current Password" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))} placeholder="••••••" />
          <InputField label="New Password" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))} placeholder="Min. 6 characters" />
        </div>
        <button type="submit" disabled={changingPw} className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-4 py-2 rounded-xl disabled:opacity-60">
          {changingPw ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
