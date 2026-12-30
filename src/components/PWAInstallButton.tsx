import React, {useState} from 'react';
import {Check, Copy, Download, ExternalLink, Smartphone, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWA.ts';

const SHARED_APP_URL = 'https://ais-pre-4423mfhhkpfbabg4qwbkq7-90184736566.asia-southeast1.run.app';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const publicUrl =
    typeof window !== 'undefined' &&
    window.location.origin &&
    !window.location.origin.includes('localhost') &&
    !window.location.origin.includes('127.0.0.1') &&
    !window.location.origin.includes('ais-dev-')
      ? window.location.origin
      : SHARED_APP_URL;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (isInstalled) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5FA052] hover:bg-[#528F46] text-white px-4 py-2.5 text-xs font-extrabold cursor-pointer min-h-[40px] shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            Pasang Aplikasi
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3E241B] hover:bg-[#523024] dark:bg-[#F1E9DC] dark:hover:bg-white text-white dark:text-[#241712] px-4 py-2.5 text-xs font-extrabold cursor-pointer min-h-[40px] shadow-sm transition"
        >
          <Smartphone className="w-4 h-4" />
          {isIOS ? 'Pasang di iPhone' : 'Pasang / Buat APK'}
        </button>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-[#FFFDF8] dark:bg-[#2A1B15] text-[#1E1916] dark:text-[#FFF6EB] border border-black/10 dark:border-white/15 p-6 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold leading-tight">
                  Pasang WUNA di HP &amp; Buat APK
                </h3>
                <p className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD] mt-1">
                  Ikon resmi PNG dan manifest Android sudah siap digunakan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan"
                className="w-9 h-9 rounded-xl bg-black/6 dark:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option 1: Direct Android Install */}
            <div className="p-4 rounded-2xl bg-[#5FA052]/12 border border-[#5FA052]/30 space-y-2">
              <div className="text-xs font-extrabold text-[#2D6E26] dark:text-[#98DF88]">
                1. Pasang Langsung di HP Android (Gratis &amp; Instan)
              </div>
              <ol className="text-xs leading-relaxed text-[#3E322B] dark:text-[#EDE0D4] space-y-1 list-decimal list-inside">
                <li>Buka tautan publik WUNA di Google Chrome HP.</li>
                <li>Ketuk menu <strong>titik tiga (⋮)</strong> di pojok kanan atas.</li>
                <li>Pilih <strong>Pasang aplikasi / Tambahkan ke layar utama</strong>.</li>
              </ol>
            </div>

            {/* Option 2: Real APK via PWABuilder */}
            <div className="p-4 rounded-2xl bg-[#7B4F3E]/10 dark:bg-white/8 border border-black/8 dark:border-white/12 space-y-3">
              <div className="text-xs font-extrabold text-[#6E402F] dark:text-[#FFE099]">
                2. Unduh File .APK Asli (via PWABuilder)
              </div>
              <p className="text-xs leading-relaxed text-[#4E423B] dark:text-[#E5D3C5]">
                Karena server ini tidak memiliki Android SDK untuk kompilasi lokal, kamu bisa membuat
                file <strong>.apk</strong> bertanda tangan resmi lewat PWABuilder (gratis):
              </p>
              <ol className="text-xs leading-relaxed text-[#3E322B] dark:text-[#EDE0D4] space-y-1 list-decimal list-inside">
                <li>Salin URL aplikasi publik WUNA di bawah.</li>
                <li>Tempelkan ke <strong>pwabuilder.com</strong> lalu klik <strong>Start</strong>.</li>
                <li>Pilih <strong>Package for Stores → Android → Generate</strong> lalu unduh file <strong>.apk</strong>.</li>
              </ol>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void copyUrl()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white dark:bg-[#3A2720] border border-black/10 dark:border-white/15 text-xs font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#5FA052]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'URL Tersalin' : 'Salin URL'}
                </button>
                <a
                  href="https://www.pwabuilder.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#7B4F3E] text-white text-xs font-extrabold"
                >
                  Buka PWABuilder
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {isIOS && (
              <div className="p-4 rounded-2xl bg-black/5 dark:bg-white/6 space-y-1">
                <div className="text-xs font-extrabold">Untuk iPhone / iPad (Safari)</div>
                <p className="text-xs leading-relaxed text-[#5E524A] dark:text-[#D5BEAD]">
                  Ketuk ikon <strong>Bagikan</strong> di Safari lalu pilih{' '}
                  <strong>Tambahkan ke Layar Utama</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-black/8 dark:bg-white/12 text-xs font-extrabold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#7A422B] text-[#F1E9DC] px-4 py-2 text-xs font-bold shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      Mode luring — menampilkan arsip yang tersimpan
    </div>
  );
};
