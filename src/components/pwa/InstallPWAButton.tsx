import React, { useState, useEffect } from 'react';
import { Smartphone, Share2, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function InstallPWAButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [showIOSGuide, setShowIOSGuide] = useState<boolean>(false);

  useEffect(() => {
    // Check if already running in standalone PWA mode
    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsStandalone(isStandaloneMode);

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent default mini-infobar
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else if (isIOS && !isStandalone) {
      setShowIOSGuide(true);
    } else {
      alert('Ứng dụng đã sẵn sàng! Bạn có thể cài đặt bằng cách chọn biểu tượng "Cài đặt ứng dụng" trên thanh địa chỉ trình duyệt.');
    }
  };

  // If already installed and running as PWA, do not show button
  if (isStandalone) {
    return null;
  }

  // Show if deferredPrompt is available OR on iOS (where beforeinstallprompt is not supported)
  const canPrompt = Boolean(deferredPrompt) || (isIOS && !isStandalone);

  if (!canPrompt) {
    return null;
  }

  return (
    <>
      <button
        onClick={handleInstallClick}
        className="flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40 shadow-sm transition-all duration-200 active:scale-95 animate-in fade-in"
        title="Cài đặt Tổ Chuyên Môn 360 vào màn hình chính"
      >
        <Smartphone size={14} className="text-amber-600 dark:text-amber-400" />
        <span className="hidden sm:inline">📱 Cài đặt App</span>
        <span className="sm:hidden">📱 Cài App</span>
      </button>

      {/* iOS Installation Instruction Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-in zoom-in-95">
            <button
              onClick={() => setShowIOSGuide(false)}
              className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X size={18} />
            </button>

            <div className="text-center mb-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md">
                <Smartphone size={24} className="text-amber-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Cài đặt trên iPhone / iPad
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Thêm ứng dụng vào màn hình chính để dùng toàn màn hình và offline.
              </p>
            </div>

            <div className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-700/60 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  Bấm nút <strong>Chia sẻ (Share)</strong>{' '}
                  <Share2 size={13} className="inline text-blue-500" /> ở thanh công cụ Safari.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  Cuộn xuống và chọn <strong>"Thêm vào MH chính" (Add to Home Screen)</strong>{' '}
                  <PlusSquare size={13} className="inline text-slate-600 dark:text-slate-300" />.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  Bấm <strong>Thêm (Add)</strong> ở góc trên bên phải.
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full mt-4 py-2.5 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors shadow"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
}
