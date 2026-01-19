import React, { useEffect, useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useAuth } from '../contexts/AuthContext';
import { changePassword, logout } from '../services/AuthService';

const Settings = () => {
  const { language, setLanguage, preference, setPreference, t, saveSettings } = useSettings();
  const { user, setUser, setIsAuthenticated } = useAuth();

  useEffect(() => {
    try { document.documentElement.lang = language; } catch (e) {}
  }, [language]);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);

  const handleLogout = async () => {
    if (!window.confirm(t('signout_confirm'))) return;
    try {
      const res = await logout();
      if (res.success) {
        setUser(null);
        setIsAuthenticated(false);
        // navigate away is handled by Layout's logout or the app router
      } else {
        window.alert(res.error || 'Logout failed');
      }
    } catch (e) {
      console.error(e);
      window.alert(t('logout') + ' failed');
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      window.alert(t('password_mismatch') || 'Passwords do not match');
      return;
    }
    setChanging(true);
    try {
      const res = await changePassword(oldPassword, newPassword);
      if (res.success) {
        window.alert(t('password_changed') || 'Password changed');
        setOldPassword(''); setNewPassword(''); setConfirmPassword('');
      } else {
        window.alert(res.error || 'Could not change password');
      }
    } catch (e) {
      console.error(e);
      window.alert('Error changing password');
    } finally { setChanging(false); }
  };

  const savePrefs = () => {
    saveSettings(preference, {});
    try { window.alert(t('saved_msg')); } catch (e) {}
  };

  const isDark = preference?.theme === 'dark';

  const containerClass = isDark
    ? 'min-h-screen bg-dark text-white p-4'
    : 'min-h-screen bg-light text-dark p-4';

  const setTheme = (dark) => {
    const next = { ...preference, theme: dark ? 'dark' : 'light' };
    setPreference(next);
    try { saveSettings(next); } catch (e) {}
  };

  const setNotifications = (enabled) => {
    const next = { ...preference, notifications: !!enabled };
    setPreference(next);
    try { saveSettings(next); } catch (e) {}
  };

  return (
    <div className={containerClass}>
      <div className="container-md">
        <div className="mb-4">
          <h2 className={isDark ? 'text-white' : 'text-dark'}>{t('title')}</h2>
          <p className={isDark ? 'text-muted text-light' : 'text-muted text-dark'}>{t('description')}</p>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <section className={`card p-3 ${isDark ? 'bg-dark text-white' : ''}`}>
              <h5 className={isDark ? 'text-white' : 'text-dark'}>{t('preferences')}</h5>
              <div className="mt-3">
                <div className="mb-3">
                  <label className={isDark ? 'form-label text-white' : 'form-label text-dark'}>{t('theme')}</label>
                  <div className="form-check form-switch mt-2">
                    <input className="form-check-input" type="checkbox" id="themeSwitch" checked={isDark} onChange={(e) => setTheme(e.target.checked)} />
                    <label className="form-check-label" htmlFor="themeSwitch">{isDark ? t('dark_mode') || 'Dark mode' : t('light_mode') || 'Light mode'}</label>
                  </div>
                </div>

                <div className="mb-3">
                  <label className={isDark ? 'form-label text-white' : 'form-label text-dark'}>{t('notifications')}</label>
                  <div className="form-check form-switch mt-2">
                    <input className="form-check-input" type="checkbox" id="notifSwitch" checked={!!preference.notifications} onChange={(e) => setNotifications(e.target.checked)} />
                    <label className="form-check-label" htmlFor="notifSwitch">{preference.notifications ? t('enabled') || 'Enabled' : t('disabled') || 'Disabled'}</label>
                  </div>
                </div>

                <div className="d-flex" style={{ gap: '0.5rem' }}>
                  <button className="btn btn-primary" onClick={savePrefs}>{t('save')}</button>
                  <button className="btn btn-secondary" onClick={() => { const next = { theme: 'dark', notifications: true }; setPreference(next); saveSettings(next); }}>{t('reset')}</button>
                </div>
              </div>
            </section>
          </div>

          <div className="col-12 col-md-6">
            <section className={`card p-3 ${isDark ? 'bg-dark text-white' : ''}`}>
              <h5 className={isDark ? 'text-white' : 'text-dark'}>{t('language')}</h5>
              <div className="mt-3">
                <select value={language} onChange={(e) => setLanguage(e.target.value)} className={`form-select ${isDark ? 'bg-secondary text-white' : ''}`} aria-label={t('select_language_aria')}>
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
              </div>
            </section>

            <section className={`card p-3 mt-3 ${isDark ? 'bg-dark text-white' : ''}`}>
              <h5 className={isDark ? 'text-white' : 'text-dark'}>{t('account') || 'Account'}</h5>
              <div className="mt-3">
                <div className="mb-2">
                  <label className={isDark ? 'form-label text-white' : 'form-label text-dark'}>{t('name') || 'Name'}</label>
                  <div className={isDark ? 'text-white' : 'text-dark'}>{user?.displayName || user?.email || t('unknown_user') || 'Unknown'}</div>
                </div>
                <div className="mb-2">
                  <label className={isDark ? 'form-label text-white' : 'form-label text-dark'}>{t('email') || 'Email'}</label>
                  <div className={isDark ? 'text-white' : 'text-dark'}>{user?.email || '-'}</div>
                </div>

                <div className="mb-2">
                  <label className={isDark ? 'form-label text-white' : 'form-label text-dark'}>{t('reset_password') || 'Reset Password'}</label>
                  <div className="mt-2">
                    <input type="password" placeholder={t('old_password') || 'Old password'} className={`form-control mb-2 ${isDark ? 'bg-secondary text-white' : ''}`} value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
                    <input type="password" placeholder={t('new_password') || 'New password'} className={`form-control mb-2 ${isDark ? 'bg-secondary text-white' : ''}`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                    <input type="password" placeholder={t('confirm_password') || 'Confirm new password'} className={`form-control mb-2 ${isDark ? 'bg-secondary text-white' : ''}`} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    <div className="d-flex" style={{ gap: '0.5rem' }}>
                      <button className="btn btn-primary" onClick={handleChangePassword} disabled={changing}>{t('change_password') || 'Change password'}</button>
                      <button className="btn btn-danger" onClick={handleLogout}>{t('logout')}</button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
