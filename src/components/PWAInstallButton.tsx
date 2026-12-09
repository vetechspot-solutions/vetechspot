import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#19191C] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#19191C] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Zioelite App on iOS"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-lg border border-[#E5E0D5] dark:border-[#2A2926] bg-white dark:bg-[#141416] p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Install Zioelite on iPhone / iPad
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
                1. Tap the <strong>Share</strong> icon in your Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for instant offline access.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-md bg-[#141311] dark:bg-[#C89B3C] py-2 text-sm font-semibold text-white dark:text-[#0B0B0C]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
