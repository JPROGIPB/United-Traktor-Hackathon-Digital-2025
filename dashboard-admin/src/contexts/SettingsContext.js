import React, { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'dashboard_settings_v1';

const SettingsContext = createContext(null);

const translations = {
  id: {
    title: 'Pengaturan',
    description: 'Kelola preferensi, profil, dan pengaturan akun Anda.',
    preferences: 'Preferensi',
    theme: 'Tema',
    theme_dark: 'Gelap',
    theme_light: 'Terang',
    notifications: 'Notifikasi',
    language: 'Bahasa',
    profile: 'Profil',
    name: 'Nama Lengkap',
    name_placeholder: 'Nama lengkap',
    email: 'Email',
    email_placeholder: 'nama@contoh.com',
    save: 'Simpan',
    reset: 'Atur Ulang',
    logout: 'Keluar',
    account: 'Akun',
    two_factor: 'Autentikasi dua faktor',
    not_configured: 'Belum dikonfigurasi',
    danger_zone: 'Zona Berbahaya',
    delete_account: 'Hapus Akun',
    signout_confirm: 'Keluar sekarang?',
    saved_msg: 'Preferensi disimpan (lokal saja)',
    enabled: 'Aktif',
    disabled: 'Nonaktif',
    account_description: 'Kelola akun terhubung, keamanan dan preferensi.',
    select_language_aria: 'Pilih bahasa',
  reset_password: 'Atur Ulang Kata Sandi',
  old_password: 'Kata sandi lama',
  new_password: 'Kata sandi baru',
  confirm_password: 'Konfirmasi kata sandi baru',
  change_password: 'Ubah kata sandi',
  password_changed: 'Kata sandi berhasil diubah',
  password_mismatch: 'Kata sandi tidak cocok',
  unknown_user: 'Pengguna tidak diketahui',
    home: 'Beranda',
    security_access: 'Akses Keamanan',
    employee_data: 'Data Karyawan',
    visitor_requests: 'Permintaan Tamu',
    notifications_menu: 'Notifikasi',
    camera_feed: 'Tampilan Kamera',
    face_database: 'Data Wajah',
    ml_analytics: 'Sistem Analitik',
    access_log: 'Catatan Akses',
    smart_door: 'Antarmuka Pintu ',
    settings: 'Pengaturan'
  },
  en: {
    title: 'Settings',
    description: 'Manage your preferences, profile and account settings.',
    preferences: 'Preferences',
    theme: 'Theme',
    theme_dark: 'Dark',
    theme_light: 'Light',
    notifications: 'Notifications',
    language: 'Language',
    profile: 'Profile',
    name: 'Full Name',
    name_placeholder: 'Full name',
    email: 'Email',
    email_placeholder: 'you@example.com',
    save: 'Save',
    reset: 'Reset',
    logout: 'Logout',
    account: 'Account',
    two_factor: 'Two-factor authentication',
    not_configured: 'Not configured',
    danger_zone: 'Danger Zone',
    delete_account: 'Delete Account',
    signout_confirm: 'Sign out now?',
    saved_msg: 'Preferences saved (local only)',
    enabled: 'Enabled',
    disabled: 'Disabled',
    account_description: 'Manage connected accounts, security and preferences.',
    select_language_aria: 'Select language',
  reset_password: 'Reset Password',
  old_password: 'Old password',
  new_password: 'New password',
  confirm_password: 'Confirm new password',
  change_password: 'Change password',
  password_changed: 'Password changed',
  password_mismatch: 'Passwords do not match',
  unknown_user: 'Unknown user',
    home: 'Home',
    security_access: 'Security Access',
    employee_data: 'Employee Data',
    visitor_requests: 'Visitor Requests',
    notifications_menu: 'Notifications',
    camera_feed: 'Camera Feed',
    face_database: 'Face Database',
    ml_analytics: 'ML & Analytics',
    access_log: 'Access Log',
    smart_door: 'Smart Door',
    settings: 'Settings'
  }
};

export const SettingsProvider = ({ children }) => {
  const [language, setLanguage] = useState('id'); // session-scoped

  const [preference, setPreference] = useState({ theme: 'dark', notifications: true, sidebarIcon: null });
  const [profile, setProfile] = useState({ name: '', email: '' });

  // load saved preferences/profile (language intentionally not loaded)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.preference) setPreference(prev => ({ ...prev, ...parsed.preference }));
        if (parsed.profile) setProfile(parsed.profile);
        // apply theme
        if (parsed.preference?.theme === 'dark') document.body.classList.add('theme-dark');
        else document.body.classList.remove('theme-dark');
      } else {
        document.body.classList.add('theme-dark');
      }
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    // whenever preference.theme changes apply it
    try {
      if (preference?.theme === 'dark') document.body.classList.add('theme-dark');
      else document.body.classList.remove('theme-dark');
    } catch (e) {}
  }, [preference?.theme]);

  const t = (key) => (translations[language] && translations[language][key]) || translations['id'][key] || key;

  const saveToStorage = (prefs = preference, prof = profile) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ preference: prefs, profile: prof }));
    } catch (e) {
      console.warn('Could not persist settings', e);
    }
  };

  const setSidebarIconFromFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      setPreference(prev => {
        const next = { ...prev, sidebarIcon: dataUrl };
        saveToStorage(next, profile);
        // emit event for compatibility
        try { window.dispatchEvent(new CustomEvent('settings:changed', { detail: { preference: next, profile } })); } catch (e) {}
        return next;
      });
    };
    reader.readAsDataURL(file);
  };

  const saveSettings = (prefs = preference, prof = profile) => {
    setPreference(prefs);
    setProfile(prof);
    saveToStorage(prefs, prof);
    try { window.dispatchEvent(new CustomEvent('settings:changed', { detail: { preference: prefs, profile: prof } })); } catch (e) {}
  };

  return (
    <SettingsContext.Provider value={{
      language,
      setLanguage,
      preference,
      setPreference,
      profile,
      setProfile,
      t,
      saveSettings,
      setSidebarIconFromFile
    }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};

export default SettingsContext;
