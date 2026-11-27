import { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { User, Mail, Phone, MapPin, Link as LinkIcon, Github, Linkedin, Plus, Trash2, Save, Upload, CheckCircle } from 'lucide-react';

const InputField = ({ label, value, onChange, placeholder, type = 'text', icon: Icon }) => (
  <div>
    <label className="text-sm font-medium text-slate-700 mb-1 block">{label}</label>
    <div className="relative">
      {Icon && <Icon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />}
      <input
        type={type}
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full border border-slate-200 rounded-xl py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${Icon ? 'pl-9 pr-4' : 'px-4'}`}
      />
    </div>
  </div>
);

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const avatarInputRef = useRef();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({});
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    api.get('/jobseeker/profile').then(r => {
      const p = r.data?.data?.profile;
      setProfile(p);
      setForm({
        name: p?.user?.name || '',
        phone: p?.user?.phone || '',
        headline: p?.headline || '',
        bio: p?.bio || '',
        location: p?.location || '',
        experienceYears: p?.experienceYears || 0,
        expectedSalary: p?.expectedSalary || '',
        preferredWorkMode: p?.preferredWorkMode || 'any',
        portfolioUrl: p?.portfolioUrl || '',
        githubUrl: p?.githubUrl || '',
        linkedinUrl: p?.linkedinUrl || '',
        openToWork: p?.openToWork ?? true,
      });
      setSkills(p?.skills || []);
    }).catch(() => toast.error('Failed to load profile'))
    .finally(() => setLoading(false));
  }, []);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) {
      setSkills(prev => [...prev, s]);
      setSkillInput('');
    }
  };

  const removeSkill = (s) => setSkills(prev => prev.filter(x => x !== s));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/jobseeker/profile', { ...form, skills, experienceYears: Number(form.experienceYears) });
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

  if (loading) return (
    <div className="animate-pulse space-y-5 max-w-3xl">
      <div className="h-8 bg-slate-200 rounded w-1/3" />
      <div className="h-64 bg-slate-200 rounded-xl" />
    </div>
  );

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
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
                onChange={e => setForm(f => ({ ...f, openToWork: e.target.checked }))}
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
          <InputField label="Full Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Your full name" icon={User} />
          <InputField label="Email" value={user?.email} onChange={() => {}} placeholder="" type="email" icon={Mail} />
          <InputField label="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1 234 567 8900" icon={Phone} />
          <InputField label="Location" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="City, Country" icon={MapPin} />
          <div className="sm:col-span-2">
            <InputField label="Professional Headline" value={form.headline} onChange={e => setForm(f => ({ ...f, headline: e.target.value }))} placeholder="e.g. Senior React Developer at Google" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Experience (years)</label>
            <input
              type="number"
              min={0}
              value={form.experienceYears || 0}
              onChange={e => setForm(f => ({ ...f, experienceYears: e.target.value }))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Expected Salary</label>
            <input
              type="text"
              value={form.expectedSalary || ''}
              onChange={e => setForm(f => ({ ...f, expectedSalary: e.target.value }))}
              placeholder="e.g. $80,000/year"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Preferred Work Mode</label>
            <select
              value={form.preferredWorkMode || 'any'}
              onChange={e => setForm(f => ({ ...f, preferredWorkMode: e.target.value }))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="any">Any</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </select>
          </div>
        </div>
        <div className="mt-4">
          <label className="text-sm font-medium text-slate-700 mb-1 block">Bio / Summary</label>
          <textarea
            value={form.bio || ''}
            onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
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
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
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
          {skills.map(s => (
            <span key={s} className="flex items-center gap-1 bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full">
              {s}
              <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-600 ml-1">×</button>
            </span>
          ))}
        </div>
      </div>

      {/* Links */}
      <div className="bg-white rounded-xl border border-slate-100 p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Social Links</h2>
        <div className="space-y-3">
          <InputField label="Portfolio / Website" value={form.portfolioUrl} onChange={e => setForm(f => ({ ...f, portfolioUrl: e.target.value }))} placeholder="https://yourportfolio.com" icon={LinkIcon} />
          <InputField label="GitHub" value={form.githubUrl} onChange={e => setForm(f => ({ ...f, githubUrl: e.target.value }))} placeholder="https://github.com/username" icon={Github} />
          <InputField label="LinkedIn" value={form.linkedinUrl} onChange={e => setForm(f => ({ ...f, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/username" icon={Linkedin} />
        </div>
      </div>
    </form>
  );
}
