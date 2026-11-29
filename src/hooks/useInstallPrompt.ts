import { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    deferredPrompt: BeforeInstallPromptEvent | null;
  }
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(window.deferredPrompt || null);

  useEffect(() => {
    const handler = () => {
      setDeferredPrompt(window.deferredPrompt);
    };

    if (window.deferredPrompt) {
      setDeferredPrompt(window.deferredPrompt);
    }

    window.addEventListener('app:beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('app:beforeinstallprompt', handler);
    };
  }, []);

  const promptToInstall = async () => {
    if (!deferredPrompt) {
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      window.deferredPrompt = null;
      setDeferredPrompt(null);
    }
  };

  return { isInstallable: !!deferredPrompt, promptToInstall };
}
