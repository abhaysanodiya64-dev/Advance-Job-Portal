import { useState, useEffect, useRef } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { Save, Upload, Building2, Plus, X } from 'lucide-react';

export default function RecruiterProfile() {
  const { user, refreshUser } = useAuth();
  const logoInputRef = useRef();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [profileForm, setProfileForm] = useState({ name: '', phone: '', designation: '', department: '', bio: '', linkedinUrl: '' });
  const [companyForm, setCompanyForm] = useState({ name: '', industry: '', companySize: '', foundedYear: '', website: '', location: '', description: '', benefits: [] });
  const [benefitInput, setBenefitInput] = useState('');
  const [company, setCompany] = useState(null);

  useEffect(() => {
    api.get('/recruiter/context').then(r => {
      const { recruiterProfile, company: c } = r.data?.data || {};
      setProfileForm({
        name: user?.name || '',
        phone: user?.phone || '',
        designation: recruiterProfile?.designation || '',
        department: recruiterProfile?.department || '',
        bio: recruiterProfile?.bio || '',
        linkedinUrl: recruiterProfile?.linkedinUrl || '',
      });
      if (c) {
        setCompany(c);
        setCompanyForm({
          name: c.name || '',
          industry: c.industry || '',
          companySize: c.companySize || '',
          foundedYear: c.foundedYear || '',
          website: c.website || '',
          location: c.location || '',
          description: c.description || '',
          benefits: c.benefits || [],
        });
      }
    }).catch(() => toast.error('Failed to load profile'))
    .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/recruiter/profile', profileForm);
      await refreshUser();
      toast.success('Profile updated!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/recruiter/company', companyForm);
      setCompany(res.data?.data?.company);
      toast.success('Company profile saved!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const res = await api.post('/recruiter/company/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setCompany(res.data?.data?.company);
      toast.success('Logo updated!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingLogo(false); e.target.value = ''; }
  };

  const addBenefit = () => {
    const v = benefitInput.trim();
    if (v && !companyForm.benefits.includes(v)) {
      setCompanyForm(f => ({ ...f, benefits: [...f.benefits, v] }));
      setBenefitInput('');
    }
  };

  const removeBenefit = (b) => setCompanyForm(f => ({ ...f, benefits: f.benefits.filter(x => x !== b) }));

  if (loading) return <div className="animate-pulse h-96 bg-slate-200 rounded-xl max-w-3xl" />;

  const InputF = ({ label, value, onChange, placeholder, type = 'text' }) => (
    <div>
      <label className="text-sm font-medium text-slate-700 mb-1 block">{label}</label>
      <input type={type} value={value || ''} onChange={onChange} placeholder={placeholder}
        className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500" />
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Profile & Company</h1>

      {/* Recruiter Profile */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
        <h2 className="font-semibold text-slate-900">Personal Information</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <InputF label="Full Name" value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} placeholder="Your name" />
          <InputF label="Phone" value={profileForm.phone} onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))} placeholder="+1 234 567 8900" />
          <InputF label="Job Title / Designation" value={profileForm.designation} onChange={e => setProfileForm(f => ({ ...f, designation: e.target.value }))} placeholder="e.g. HR Manager" />
          <InputF label="Department" value={profileForm.department} onChange={e => setProfileForm(f => ({ ...f, department: e.target.value }))} placeholder="e.g. Human Resources" />
          <InputF label="LinkedIn" value={profileForm.linkedinUrl} onChange={e => setProfileForm(f => ({ ...f, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/..." />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Bio</label>
          <textarea value={profileForm.bio || ''} onChange={e => setProfileForm(f => ({ ...f, bio: e.target.value }))} rows={3} placeholder="A short bio about you..."
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl disabled:opacity-60">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Company Profile */}
      <form onSubmit={handleSaveCompany} className="bg-white rounded-xl border border-slate-100 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Company Profile</h2>
          <div className="flex items-center gap-2">
            <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            {company?.logo?.url ? (
              <img src={company.logo.url} alt="" className="w-10 h-10 rounded-lg object-contain border border-slate-100 cursor-pointer" onClick={() => logoInputRef.current?.click()} />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center cursor-pointer" onClick={() => logoInputRef.current?.click()}>
                <Building2 className="w-5 h-5 text-slate-400" />
              </div>
            )}
            <button type="button" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo}
              className="text-xs text-purple-600 border border-purple-200 hover:bg-purple-50 px-3 py-1.5 rounded-lg disabled:opacity-60">
              {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <InputF label="Company Name" value={companyForm.name} onChange={e => setCompanyForm(f => ({ ...f, name: e.target.value }))} placeholder="Acme Corp" />
          <InputF label="Industry" value={companyForm.industry} onChange={e => setCompanyForm(f => ({ ...f, industry: e.target.value }))} placeholder="Technology" />
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Company Size</label>
            <select value={companyForm.companySize || ''} onChange={e => setCompanyForm(f => ({ ...f, companySize: e.target.value }))}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500">
              <option value="">Select size</option>
              <option>1-10</option><option>11-50</option><option>51-200</option>
              <option>201-500</option><option>501-1000</option><option>1000+</option>
            </select>
          </div>
          <InputF label="Founded Year" value={companyForm.foundedYear} onChange={e => setCompanyForm(f => ({ ...f, foundedYear: e.target.value }))} placeholder="2020" type="number" />
          <InputF label="Website" value={companyForm.website} onChange={e => setCompanyForm(f => ({ ...f, website: e.target.value }))} placeholder="https://company.com" />
          <InputF label="Location" value={companyForm.location} onChange={e => setCompanyForm(f => ({ ...f, location: e.target.value }))} placeholder="San Francisco, CA" />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">About Company</label>
          <textarea value={companyForm.description || ''} onChange={e => setCompanyForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Describe your company..."
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 mb-1 block">Benefits</label>
          <div className="flex gap-2 mb-2">
            <input type="text" value={benefitInput} onChange={e => setBenefitInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addBenefit())}
              placeholder="e.g. Health Insurance (Enter to add)"
              className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500" />
            <button type="button" onClick={addBenefit} className="bg-purple-600 text-white px-3 py-2.5 rounded-xl hover:bg-purple-700">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {companyForm.benefits.map(b => (
              <span key={b} className="flex items-center gap-1 bg-green-50 text-green-700 text-sm px-3 py-1 rounded-full">
                {b}
                <button type="button" onClick={() => removeBenefit(b)} className="hover:text-red-600">×</button>
              </span>
            ))}
          </div>
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl disabled:opacity-60">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Company'}
        </button>
      </form>
    </div>
  );
}
