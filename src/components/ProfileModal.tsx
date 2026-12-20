import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { AVATARS, PROFILE_COLORS } from '../data/badges';

interface ProfileModalProps {
  isFirstLaunch?: boolean;
  initialName?: string;
  initialAvatarId?: string;
  initialColor?: string;
  title?: string;
  submitLabel?: string;
  onSave: (name: string, avatarId: string, accentColor: string) => void;
  onClose?: () => void;
}

export function ProfileModal({
  isFirstLaunch = false,
  initialName = '',
  initialAvatarId = AVATARS[0].id,
  initialColor = PROFILE_COLORS[0].value,
  title,
  submitLabel,
  onSave,
  onClose,
}: ProfileModalProps) {
  const [name, setName] = useState(initialName);
  const [avatarId, setAvatarId] = useState(initialAvatarId);
  const [accentColor, setAccentColor] = useState(initialColor);

  const selectedColorMeta =
    PROFILE_COLORS.find((c) => c.value === accentColor) ?? PROFILE_COLORS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    onSave(cleaned, avatarId, accentColor);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-[1.75rem] border-2 border-white shadow-2xl p-5 sm:p-6 animate-pop-in max-h-[92dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              {isFirstLaunch ? (
                <>
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  Bienvenue sur GeoPop
                </>
              ) : (
                title || 'Nouveau profil'
              )}
            </h2>
            <p className="text-sm text-slate-500 font-medium mt-0.5">
              {isFirstLaunch
                ? 'Crée ton profil pour suivre tes XP, tes badges et ta carte. Tu pourras ajouter un 2e profil juste après !'
                : 'Choisis ton prénom, ton avatar et ta couleur.'}
            </p>
          </div>
          {!isFirstLaunch && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="profile-name-input" className="block text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-1.5">
              Ton prénom
            </label>
            <input
              id="profile-name-input"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Léa, Inès, Chloé..."
              autoFocus
              className="w-full h-12 px-4 rounded-2xl border-2 border-slate-200 bg-slate-50 text-base font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500 transition"
            />
          </div>

          <div>
            <span className="block text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-2">
              Ton avatar
            </span>
            <div className="grid grid-cols-4 gap-2.5">
              {AVATARS.map((av) => {
                const active = av.id === avatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`h-14 rounded-2xl flex items-center justify-center text-2xl transition border-2 ${
                      active
                        ? 'scale-[1.04] shadow-md'
                        : 'border-slate-200/80 opacity-85 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: av.bg,
                      borderColor: active ? selectedColorMeta.value : undefined,
                    }}
                    aria-label={av.label}
                  >
                    {av.emoji}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-2">
              Ta couleur
            </span>
            <div className="flex items-center gap-2.5">
              {PROFILE_COLORS.map((col) => {
                const active = col.value === accentColor;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setAccentColor(col.value)}
                    aria-label={`Couleur ${col.id}`}
                    className={`w-10 h-10 rounded-full transition border-[3px] ${
                      active ? 'scale-110 border-slate-900 shadow-md' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: col.value }}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            id="profile-save-btn"
            disabled={!name.trim()}
            className="w-full h-13 text-white text-base btn-arcade mt-2"
            style={{
              backgroundColor: selectedColorMeta.value,
              ['--btn-shadow' as string]: selectedColorMeta.dark,
            }}
          >
            {submitLabel || (isFirstLaunch ? 'C’est parti !' : 'Enregistrer le profil')}
          </button>
        </form>
      </div>
    </div>
  );
}
