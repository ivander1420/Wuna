import React, {useEffect, useRef, useState} from 'react';
import {motion} from 'framer-motion';
import {Sun, Moon, LogOut, Upload, Bell, Globe, ShieldCheck, Sparkles, Info, Code2} from 'lucide-react';
import {type UserProfile} from '../types/wuna.ts';
import {LANG_OPTIONS, type LangCode, UI_COPY} from '../lib/i18n.ts';
import {authFetch, logOut} from '../lib/firebase.ts';
import {PWAInstallButton} from './PWAInstallButton.tsx';
import {WunaBrandMark} from './WunaIcons.tsx';

interface ProfileViewProps {
  profile: UserProfile | null;
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  reduceMotion: boolean;
  onToggleReduceMotion: () => void;
  onRequireAuth: () => void;
  onProfileUpdated: (p: UserProfile) => void;
  onNotify: (msg: string) => void;
  isStudioRole: boolean;
  onOpenStudio: () => void;
}

interface NotifRow {
  id: number;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  lang,
  onChangeLang,
  darkMode,
  onToggleDark,
  reduceMotion,
  onToggleReduceMotion,
  onRequireAuth,
  onProfileUpdated,
  onNotify,
  isStudioRole,
  onOpenStudio,
}) => {
  const copy = UI_COPY[lang];
  const [notifs, setNotifs] = useState<NotifRow[]>([]);
  const [counts, setCounts] = useState({followers: 0, following: 0});
  const [form, setForm] = useState({
    username: profile?.username || '',
    displayName: profile?.displayName || '',
    bio: profile?.bio || '',
    location: profile?.location || '',
    website: profile?.website || '',
    avatarUrl: profile?.avatarUrl || '',
    isPrivate: profile?.isPrivate || false,
    messagePermission: profile?.messagePermission || 'everyone',
  });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      username: profile.username,
      displayName: profile.displayName,
      bio: profile.bio,
      location: profile.location,
      website: profile.website,
      avatarUrl: profile.avatarUrl,
      isPrivate: profile.isPrivate,
      messagePermission: profile.messagePermission,
    });
    authFetch('/api/social/me')
      .then((r) => r.json())
      .then((d) => setCounts({followers: d.followersCount || 0, following: d.followingCount || 0}));
    authFetch('/api/social/notifications')
      .then((r) => r.json())
      .then((d) => setNotifs(d.notifications || []));
  }, [profile?.id]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/webp', 0.82);
        setForm((f) => ({...f, avatarUrl: compressed}));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/social/me', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan profil.');
      onProfileUpdated(data.profile);
      onNotify(lang === 'en' ? 'Profile and privacy saved.' : 'Profil dan pengaturan privasi disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const markAllRead = async () => {
    await authFetch('/api/social/notifications/read-all', {method: 'POST'});
    setNotifs((prev) => prev.map((n) => ({...n, isRead: true})));
  };

  return (
    <div className="space-y-7 pb-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
            {copy.profileTitle}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD] mt-1">
            {copy.profileSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton />
          {profile && (
            <motion.button
              whileTap={{scale: 0.95}}
              onClick={() => logOut()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 dark:bg-white/10 text-xs font-extrabold cursor-pointer min-h-[40px] shadow-sm"
            >
              <LogOut className="w-4 h-4" />
              {copy.signOut}
            </motion.button>
          )}
        </div>
      </header>

      {/* Admin quick access card */}
      {isStudioRole && profile && (
        <motion.button
          whileHover={{scale: 1.01, y: -2}}
          whileTap={{scale: 0.98}}
          onClick={onOpenStudio}
          className="w-full p-5 rounded-[28px] bg-gradient-to-r from-[#3E241B] to-[#7B4F3E] text-white shadow-xl flex items-center justify-between gap-4 cursor-pointer text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/18 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#FFE5A3]" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg font-bold truncate">
                {copy.studio} (Admin Panel)
              </div>
              <div className="text-xs font-semibold text-white/80 truncate">
                {lang === 'en'
                  ? `Manage users, posts, dictionary, articles & admin roles · Role: ${profile.role}`
                  : `Kelola pengguna, postingan, kamus, artikel, & rekrut admin · Peran: ${profile.role}`}
              </div>
            </div>
          </div>
          <span className="px-4 py-2 rounded-full bg-white text-[#3E241B] text-xs font-extrabold shrink-0">
            {lang === 'en' ? 'Open' : 'Kelola'}
          </span>
        </motion.button>
      )}

      {/* Clean, Complete Language Switcher Panel */}
      <section className="p-5 sm:p-6 rounded-[30px] bg-white/88 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#42A5D8]/15 text-[#227EA8] dark:text-[#7AD2FF] flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#1E1916] dark:text-[#FFF6EB] leading-tight">
                {copy.langCardTitle}
              </h2>
              <p className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
                {copy.langCardHint}
              </p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          {LANG_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <motion.button
                key={opt.code}
                whileTap={{scale: 0.97}}
                onClick={() => {
                  onChangeLang(opt.code);
                  onNotify(`${opt.label}`);
                }}
                className={`p-4 rounded-2xl text-left border-2 transition cursor-pointer flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-[#5FA052] text-white border-[#5FA052] shadow-md'
                    : 'bg-[#F5F1EC] dark:bg-white/8 text-[#1E1916] dark:text-[#FFF6EB] border-transparent hover:border-[#5FA052]/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display text-base font-bold leading-snug">{opt.label}</div>
                  <div className={`text-[11px] font-semibold mt-0.5 ${active ? 'text-white/85' : 'text-[#6E625A] dark:text-[#D5BEAD]'}`}>
                    {opt.desc}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                    active ? 'bg-white text-[#3F7A34]' : 'bg-white/80 dark:bg-white/12 text-[#6E625A] dark:text-[#FFF6EB]'
                  }`}
                >
                  {opt.short}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Theme & Motion Cards */}
      <section className="grid sm:grid-cols-2 gap-4">
        <motion.button
          whileTap={{scale: 0.97}}
          onClick={onToggleDark}
          className="p-5 rounded-[26px] bg-white/85 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm flex items-center justify-between gap-3 cursor-pointer text-left"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#6E625A] dark:text-[#D5BEAD]">
              {darkMode ? <Moon className="w-4 h-4 text-[#F2A53B]" /> : <Sun className="w-4 h-4 text-[#F2A53B]" />}
              {copy.themeLabel}
            </div>
            <div className="font-display text-xl font-bold">{darkMode ? copy.themeDark : copy.themeLight}</div>
          </div>
          <span className="px-4 py-1.5 rounded-full bg-[#7B4F3E] text-white text-xs font-bold">{copy.changeBtn}</span>
        </motion.button>

        <motion.button
          whileTap={{scale: 0.97}}
          onClick={onToggleReduceMotion}
          className="p-5 rounded-[26px] bg-white/85 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm flex items-center justify-between gap-3 cursor-pointer text-left"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#6E625A] dark:text-[#D5BEAD]">
              <Sparkles className="w-4 h-4 text-[#5FA052]" />
              {copy.motionLabel}
            </div>
            <div className="font-display text-xl font-bold">{reduceMotion ? copy.motionReduced : copy.motionDynamic}</div>
          </div>
          <span className="px-4 py-1.5 rounded-full bg-[#5FA052] text-white text-xs font-bold">{copy.changeBtn}</span>
        </motion.button>
      </section>

      {/* Account Profile / Auth Section */}
      {!profile ? (
        <div className="py-10 px-6 text-center rounded-[30px] bg-white/80 dark:bg-white/8 border border-white/80 dark:border-white/12 space-y-4">
          <p className="text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
            {lang === 'en'
              ? 'Sign in with Google to manage your profile, privacy, notifications, and WUNA Passport.'
              : 'Masuk dengan akun Google untuk mengelola profil, privasi, notifikasi, dan WUNA Passport.'}
          </p>
          <motion.button
            whileHover={{scale: 1.04}}
            whileTap={{scale: 0.95}}
            onClick={onRequireAuth}
            className="px-6 py-3 rounded-full bg-[#3E241B] text-white text-sm font-extrabold cursor-pointer shadow-lg"
          >
            {lang === 'en' ? 'Sign in with Google' : 'Masuk dengan Google'}
          </motion.button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 p-6 rounded-[30px] bg-white/88 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm space-y-4 text-sm"
          >
            <div className="flex items-center gap-4 pb-3 border-b border-black/8 dark:border-white/10">
              <div className="w-16 h-16 rounded-full bg-[#5FA052] text-white flex items-center justify-center font-display text-2xl font-bold overflow-hidden shrink-0 shadow-md ring-3 ring-[#E1B97B]">
                {form.avatarUrl ? (
                  <img src={form.avatarUrl} alt={form.displayName} className="w-full h-full object-cover" />
                ) : (
                  form.displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="space-y-1 min-w-0">
                <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-full bg-[#EFEAE0] dark:bg-white/12 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {lang === 'en' ? 'Change Photo' : 'Ganti Foto'}
                </button>
                <div className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">
                  <span className="font-mono-tabular">{counts.followers}</span> {lang === 'en' ? 'followers' : 'pengikut'} ·{' '}
                  <span className="font-mono-tabular">{counts.following}</span> {lang === 'en' ? 'following' : 'mengikuti'} · {profile.role}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">Username</span>
                <input
                  value={form.username}
                  onChange={(e) => setForm({...form, username: e.target.value.toLowerCase()})}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold focus:outline-none focus:ring-2 focus:ring-[#5FA052]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">{lang === 'en' ? 'Display Name' : 'Nama Tampilan'}</span>
                <input
                  value={form.displayName}
                  onChange={(e) => setForm({...form, displayName: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold focus:outline-none focus:ring-2 focus:ring-[#5FA052]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">Bio</span>
              <textarea
                rows={2}
                value={form.bio}
                onChange={(e) => setForm({...form, bio: e.target.value})}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold focus:outline-none focus:ring-2 focus:ring-[#5FA052]"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">{lang === 'en' ? 'Location (optional)' : 'Lokasi (opsional)'}</span>
                <input
                  value={form.location}
                  onChange={(e) => setForm({...form, location: e.target.value})}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold focus:outline-none focus:ring-2 focus:ring-[#5FA052]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">{lang === 'en' ? 'Message Permission' : 'Izin Pesan Masuk'}</span>
                <select
                  value={form.messagePermission}
                  onChange={(e) => setForm({...form, messagePermission: e.target.value as typeof form.messagePermission})}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold focus:outline-none"
                >
                  <option value="everyone">{lang === 'en' ? 'Everyone' : 'Semua anggota'}</option>
                  <option value="followers">{lang === 'en' ? 'Followers' : 'Pengikut'}</option>
                  <option value="none">{lang === 'en' ? 'No messages' : 'Tidak menerima pesan'}</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPrivate}
                onChange={(e) => setForm({...form, isPrivate: e.target.checked})}
                className="accent-[#5FA052] w-4 h-4"
              />
              <span>{lang === 'en' ? 'Private account (new followers need approval)' : 'Akun privat (pengikut baru memerlukan persetujuan)'}</span>
            </label>
            <motion.button
              whileTap={{scale: 0.96}}
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-full bg-[#5FA052] text-white font-extrabold cursor-pointer min-h-[44px] shadow-md"
            >
              {saving ? copy.saving : copy.saveProfile}
            </motion.button>
          </form>

          <aside className="lg:col-span-5 p-6 rounded-[30px] bg-white/88 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#7B4F3E] dark:text-[#F2A53B]" />
                {copy.notificationsTitle}
              </h2>
              {notifs.length > 0 && (
                <button onClick={markAllRead} className="text-xs font-bold hover:underline cursor-pointer text-[#6E625A]">
                  {copy.markRead}
                </button>
              )}
            </div>
            {notifs.length === 0 ? (
              <p className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
                {copy.noNotifications}
              </p>
            ) : (
              <ul className="divide-y divide-black/8 dark:divide-white/10 text-xs">
                {notifs.map((n) => (
                  <li key={n.id} className={`py-3 space-y-0.5 ${n.isRead ? 'opacity-60' : ''}`}>
                    <div className="font-bold">{n.title}</div>
                    <div className="text-[#6E625A] dark:text-[#D5BEAD]">{n.body}</div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {/* About Application & Developer Credit Card: Ivander */}
      <section className="p-6 rounded-[32px] bg-gradient-to-br from-white/90 via-[#FFF8EC]/88 to-[#F3E6D3]/85 dark:from-[#34221A]/90 dark:to-[#241712]/90 border border-white/85 dark:border-white/12 shadow-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#3A2720] p-2 shadow-sm flex items-center justify-center shrink-0">
              <WunaBrandMark className="w-10 h-10" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5FA052]">
                <Info className="w-3.5 h-3.5" />
                {copy.aboutTitle}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                WUNA — Muna Digital Cultural Heritage
              </h2>
            </div>
          </div>

          <div className="px-4 py-2 rounded-full bg-[#7B4F3E]/12 dark:bg-white/10 text-xs font-mono-tabular font-bold text-[#7B4F3E] dark:text-[#FFE5A3]">
            {copy.aboutVersionLabel}: 2.0
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#4E423B] dark:text-[#EEDDCB] max-w-3xl">
          {copy.aboutDesc}
        </p>

        <div className="grid sm:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-2xl bg-white/85 dark:bg-black/25 border border-white/80 dark:border-white/10 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#5FA052] text-white flex items-center justify-center shadow-sm shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6E625A] dark:text-[#D5BEAD]">
                {copy.aboutDeveloperLabel}
              </div>
              <div className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                Ivander
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/65 dark:bg-black/20 border border-white/70 dark:border-white/10 text-xs leading-relaxed font-semibold text-[#5A4D45] dark:text-[#D5BEAD] flex items-center">
            {copy.aboutSourceNote}
          </div>
        </div>
      </section>
    </div>
  );
};
