import { Download, PlusSquare, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Already running as an installed PWA (standalone)
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop native install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install app"
        title="Install Hug a Housemate app"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#D92654] hover:bg-[#C41E49] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-[11px] lg:text-xs font-extrabold cursor-pointer whitespace-nowrap ui-btn"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install</span>
      </button>
    );
  }

  // iOS / iPadOS Safari (no beforeinstallprompt; show guided Add to Home Screen modal)
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install on iPhone or iPad"
          title="Add to Home Screen (iOS)"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-[11px] lg:text-xs font-extrabold cursor-pointer whitespace-nowrap ui-btn"
        >
          <Download className="w-3.5 h-3.5 text-[#D92654] shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#221710]/75 backdrop-blur-[2px] animate-backdrop-in"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#FFF9EE] text-[#2B1B12] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] p-5 sm:p-6 animate-pop-in text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Hug a Housemate icon"
                    className="w-11 h-11 rounded-2xl border-2 border-[#2B1B12] shrink-0"
                  />
                  <div>
                    <h3 id="ios-install-title" className="font-display text-lg font-bold leading-tight">
                      Install on iPhone / iPad
                    </h3>
                    <p className="text-[11px] font-bold text-[#6E513E]">
                      Play fullscreen from your Home Screen
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="w-8 h-8 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center cursor-pointer shrink-0 ui-icon-btn"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs sm:text-sm font-bold text-[#4A3222]">
                <li className="flex items-center gap-2.5 rounded-2xl bg-[#F6E8CC] border border-[#DEC498] px-3 py-2.5 animate-card-in">
                  <Share className="w-5 h-5 text-[#244EC2] shrink-0" aria-hidden="true" />
                  <span>
                    1. Open this page in <strong>Safari</strong>, then tap the{' '}
                    <strong>Share</strong> button.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-2xl bg-[#F6E8CC] border border-[#DEC498] px-3 py-2.5 animate-card-in">
                  <PlusSquare className="w-5 h-5 text-[#D92654] shrink-0" aria-hidden="true" />
                  <span>
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2.5 rounded-2xl bg-[#2B1B12] hover:bg-[#3F291D] text-[#FFF9EE] font-display text-base font-bold cursor-pointer ui-btn"
              >
                Got it!
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
