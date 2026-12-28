import { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import api from '../../services/api';

export default function ProfileSettingsPage({ title }) {
  const { user, updateUserLocal } = useAuth();
  const { t } = useLanguage();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  // Public Contact Info (Admin only)
  const [campusLocation, setCampusLocation] = useState('');
  const [campusLocationAm, setCampusLocationAm] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [officeHours, setOfficeHours] = useState('');
  const [officeHoursAm, setOfficeHoursAm] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactErr, setContactErr] = useState('');

  useEffect(() => {
    if (user?.role !== 'admin') return;
    let ignore = false;
    api.get('/settings/contact').then((res) => {
      if (ignore || !res.data?.contact) return;
      const c = res.data.contact;
      setCampusLocation(c.campusLocation || '');
      setCampusLocationAm(c.campusLocationAm || '');
      setContactPhone(c.phone || '');
      setContactEmail(c.email || '');
      setOfficeHours(c.officeHours || '');
      setOfficeHoursAm(c.officeHoursAm || '');
    });
    return () => {
      ignore = true;
    };
  }, [user?.role]);

  const resolvedTitle =
    title ||
    (user?.role === 'admin'
      ? t('profile.adminTitle')
      : user?.role === 'teacher'
      ? t('profile.teacherTitle')
      : t('profile.parentTitle'));

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await api.put('/auth/profile', { fullName, phone });
      updateUserLocal(res.data.user);
      setProfileMsg(t('profile.profileUpdated'));
    } catch (err) {
      setProfileErr(err.response?.data?.message || t('profile.profileError'));
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    if (newPassword !== confirmPassword) {
      setPassErr(t('profile.passwordMismatch'));
      return;
    }
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      setPassMsg(res.data.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPassErr(err.response?.data?.message || t('profile.passwordError'));
    }
  }

  async function handleContactSave(e) {
    e.preventDefault();
    setContactMsg('');
    setContactErr('');
    try {
      const res = await api.put('/settings/contact', {
        campusLocation,
        campusLocationAm,
        phone: contactPhone,
        email: contactEmail,
        officeHours,
        officeHoursAm,
      });
      if (res.data?.contact) {
        setContactMsg(t('profile.contactSaved'));
      }
    } catch (err) {
      setContactErr(err.response?.data?.message || t('profile.contactError'));
    }
  }

  return (
    <DashboardLayout title={resolvedTitle}>
      <div className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">
              {t('profile.accountProfile')}
            </h2>
            {profileMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                {profileMsg}
              </div>
            )}
            {profileErr && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {profileErr}
              </div>
            )}
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('common.fullName')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('common.email')}
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('profile.phoneLabel')}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                {t('profile.saveProfile')}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">
              {t('profile.changePassword')}
            </h2>
            {passMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                {passMsg}
              </div>
            )}
            {passErr && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {passErr}
              </div>
            )}
            <form onSubmit={handlePasswordSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('profile.currentPassword')}
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('profile.newPassword')}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('profile.confirmPassword')}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                {t('profile.updatePassword')}
              </button>
            </form>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-1">
              {t('profile.publicContactTitle')}
            </h2>
            <p className="text-xs text-slate-500 mb-4">{t('profile.publicContactDesc')}</p>

            {contactMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                {contactMsg}
              </div>
            )}
            {contactErr && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {contactErr}
              </div>
            )}

            <form onSubmit={handleContactSave} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.campusEn')}
                  </label>
                  <input
                    type="text"
                    required
                    value={campusLocation}
                    onChange={(e) => setCampusLocation(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.campusAm')}
                  </label>
                  <input
                    type="text"
                    value={campusLocationAm}
                    onChange={(e) => setCampusLocationAm(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.contactPhone')}
                  </label>
                  <input
                    type="text"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.contactEmail')}
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.hoursEn')}
                  </label>
                  <input
                    type="text"
                    required
                    value={officeHours}
                    onChange={(e) => setOfficeHours(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    {t('profile.hoursAm')}
                  </label>
                  <input
                    type="text"
                    value={officeHoursAm}
                    onChange={(e) => setOfficeHoursAm(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                {t('profile.saveContact')}
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
