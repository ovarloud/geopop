import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { playTap } from '../utils/sound';

const DISMISS_KEY = 'geopop_install_dismissed_v1';
const APP_URL = 'https://ovarloud.github.io/geopop/';
const APK_DOWNLOAD_URL = 'https://ovarloud.github.io/geopop/GeoPop-v1.0.0.apk';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as unknown as { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'ionic:'
  );
}

function getPlatformInfo() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isIosSafari: false, isIosOtherBrowser: false, isAndroid: false };
  }
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua);
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isOtherIos = isIos && /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua);
  const isIosSafari = isIos && !isOtherIos && /Safari/.test(ua);
  return { isIos, isIosSafari, isIosOtherBrowser: isOtherIos, isAndroid };
}

export function useInstallApp() {
  const [standalone] = useState<boolean>(() => isStandaloneMode());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const triggerNativePrompt = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return res.outcome === 'accepted';
  };

  return {
    standalone,
    dismissed,
    dismiss,
    canPromptNative: !!deferredPrompt,
    triggerNativePrompt,
    platform: getPlatformInfo(),
  };
}

interface InstallAppBannerProps {
  onOpenModal: () => void;
  onDismiss: () => void;
}

export function InstallAppBanner({ onOpenModal, onDismiss }: InstallAppBannerProps) {
  const { isAndroid } = getPlatformInfo();

  return (
    <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-pink-50 border-2 border-blue-200/80 shadow-[0_3px_0_#DBEAFE]">
      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
        <Smartphone className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-extrabold text-slate-900 leading-tight">
          {isAndroid ? 'Télécharger l’app Android (.apk)' : 'Installer l’app hors navigateur'}
        </div>
        <div className="text-[11px] font-semibold text-slate-500 truncate">
          Plein écran &amp; icône sur ton écran d’accueil
        </div>
      </div>
      <button
        type="button"
        id="install-banner-btn"
        onClick={() => {
          playTap();
          onOpenModal();
        }}
        className="px-3 h-8 rounded-xl bg-blue-600 text-white text-xs font-extrabold shrink-0 shadow-[0_2px_0_#1D4ED8] active:translate-y-[1px] transition"
      >
        Installer
      </button>
      <button
        type="button"
        id="install-banner-close"
        aria-label="Masquer la bannière d’installation"
        onClick={() => {
          playTap();
          onDismiss();
        }}
        className="w-7 h-7 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

interface InstallAppModalProps {
  canPromptNative: boolean;
  onTriggerNativePrompt: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallAppModal({
  canPromptNative,
  onTriggerNativePrompt,
  onClose,
}: InstallAppModalProps) {
  const { isIosOtherBrowser, isAndroid } = getPlatformInfo();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    playTap();
    try {
      await navigator.clipboard.writeText(APP_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-[1.75rem] border-2 border-white shadow-2xl p-5 sm:p-6 animate-pop-in max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="./apple-touch-icon.png"
              alt="Icône GeoPop"
              className="w-12 h-12 rounded-2xl shadow-md border border-slate-200 shrink-0"
            />
            <div>
              <h2 className="text-xl font-bold text-slate-900 leading-tight">
                Installer GeoPop
              </h2>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Vraie appli plein écran, sans barre de navigateur !
              </p>
            </div>
          </div>
          <button
            type="button"
            id="install-modal-close"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="Fermer"
            className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isAndroid ? (
          <div className="space-y-3">
            <a
              href={APK_DOWNLOAD_URL}
              download="GeoPop-v1.0.0.apk"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playTap()}
              className="w-full h-12 text-white text-sm btn-arcade flex items-center justify-center gap-2 no-underline"
              style={{ backgroundColor: '#16A34A', ['--btn-shadow' as string]: '#15803D' }}
            >
              <Download className="w-4 h-4" /> Télécharger l’app Android (.apk)
            </a>
            <p className="text-xs font-medium text-slate-600 leading-relaxed">
              Une fois téléchargée, ouvre le fichier <strong>GeoPop-v1.0.0.apk</strong> sur ton Pixel/Android. Si demandé, autorise <em>« Installer des applis inconnues »</em> pour ton navigateur.
            </p>
            {canPromptNative && (
              <button
                type="button"
                onClick={async () => {
                  playTap();
                  const ok = await onTriggerNativePrompt();
                  if (ok) onClose();
                }}
                className="w-full h-11 btn-arcade-soft text-xs font-extrabold text-slate-700 flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4 text-blue-600" /> Ou ajouter rapidement via Chrome
              </button>
            )}
          </div>
        ) : canPromptNative ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              Ton navigateur permet d’installer GeoPop directement sur ton appareil comme une vraie application.
            </p>
            <button
              type="button"
              onClick={async () => {
                playTap();
                const ok = await onTriggerNativePrompt();
                if (ok) onClose();
              }}
              className="w-full h-12 text-white text-sm btn-arcade flex items-center justify-center gap-2"
              style={{ backgroundColor: '#3B82F6', ['--btn-shadow' as string]: '#1D4ED8' }}
            >
              <Download className="w-4 h-4" /> Installer maintenant
            </button>
            <a
              href={APK_DOWNLOAD_URL}
              download="GeoPop-v1.0.0.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 btn-arcade-soft text-xs font-extrabold text-slate-700 flex items-center justify-center gap-2 no-underline"
            >
              <Download className="w-4 h-4 text-emerald-600" /> Télécharger le fichier .apk (Android)
            </a>
          </div>
        ) : isIosOtherBrowser ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-sm font-semibold text-amber-900 leading-snug">
              Sur iPhone, Apple autorise l’installation d’applications web uniquement depuis <strong>Safari</strong>.
            </div>
            <p className="text-xs font-medium text-slate-600 leading-relaxed">
              Copie le lien ci-dessous, ouvre-le dans <strong>Safari</strong>, puis touche <strong>Partager → Sur l’écran d’accueil</strong>.
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="w-full h-12 text-white text-sm btn-arcade flex items-center justify-center gap-2"
              style={{ backgroundColor: '#3B82F6', ['--btn-shadow' as string]: '#1D4ED8' }}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Lien copié ! Ouvre Safari' : 'Copier le lien pour Safari'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Sur iPhone / iPad (Safari) — 3 gestes
            </p>
            <ol className="space-y-2.5">
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div className="text-sm text-slate-700 font-medium leading-snug">
                  Touche le bouton <strong>Partager</strong>{' '}
                  <Share className="w-4 h-4 inline-block text-blue-600 -mt-0.5" /> en bas de Safari.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="w-7 h-7 rounded-full bg-pink-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div className="text-sm text-slate-700 font-medium leading-snug">
                  Fais défiler et choisis <strong>« Sur l’écran d’accueil »</strong>{' '}
                  <PlusSquare className="w-4 h-4 inline-block text-pink-500 -mt-0.5" />.
                </div>
              </li>
              <li className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="w-7 h-7 rounded-full bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div className="text-sm text-slate-700 font-medium leading-snug">
                  Touche <strong>« Ajouter »</strong> en haut à droite. GeoPop apparaît comme une vraie appli plein écran, sans barre Safari !
                </div>
              </li>
            </ol>

            <a
              href={APK_DOWNLOAD_URL}
              download="GeoPop-v1.0.0.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 btn-arcade-soft text-xs font-extrabold text-emerald-700 border-emerald-200 bg-emerald-50 flex items-center justify-center gap-2 no-underline"
            >
              <Download className="w-4 h-4" /> Sur Android ? Télécharger le .apk
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="w-full h-11 btn-arcade-soft text-xs font-extrabold text-slate-700 flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Lien copié !' : 'Copier le lien de l’app'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
