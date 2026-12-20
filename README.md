# GeoPop 🌍

Un jeu de géographie mobile-first, coloré et fluide pour apprendre les **pays sur la mappemonde**, les **capitales & grandes villes** et les **drapeaux** par continent. Conçu pour des adolescentes (13–16 ans) avec profils locaux séparés, XP, combos, badges et niveaux (*Collège*, *Lycée*, *Expert*).

## Fonctionnalités

- **Mappemonde interactive tactile (60 FPS)** : projection *Natural Earth*, navigation par continent avec zoom/pan tactile (pinch-to-zoom, glisser, boutons `+/−` et recentrage), pastilles confortables pour les petits pays.
- **3 modes de jeu** :
  1. **Mappemonde (Pays)** : trouver le pays demandé directement sur la carte avec indices progressifs (capitale puis zone).
  2. **Capitales & Grandes Villes** : QCM rapide (capitale d’un pays ou pays d’une grande ville) et mode **épingle sur la carte** avec distance en km.
  3. **Drapeaux** : drapeaux vectoriels SVG nets en format *Drapeau → Pays*, *Pays → Drapeau* ou *Mixte*.
- **188 pays & 103 grandes villes** vérifiés en français, avec anecdotes courtes après chaque réponse.
- **Profils locaux séparés (`localStorage`)** : chacune son prénom, avatar, couleur, XP, séries, badges (12 à débloquer), maîtrise par continent et révision intelligente des erreurs.
- **Audio léger Web Audio API** activable/désactivable (zéro fichier audio externe).
- **Applications natives Android (`.apk`) + iOS (Xcode / Capacitor)** et **Web PWA hors-ligne**.

## 1. Installer la vraie appli Android (Pixel 9a / Android)

1. Télécharge **`GeoPop-v1.0.0.apk`** depuis les [Releases GitHub](https://github.com/ovarloud/geopop/releases/latest) (ou directement via le bouton **Installer** dans l’app).
2. Ouvre le fichier téléchargé.
3. Si Android le demande, autorise **« Installer des applis inconnues »** pour ton navigateur / Gestionnaire de fichiers, puis touche **Installer**.

*(100 % autonome, hors-ligne, aucune pub, icône native GeoPop.)*

## 2. Installer sur iPhone en 10 secondes (sans Mac)

1. Ouvre **https://ovarloud.github.io/geopop/** dans **Safari** sur l’iPhone.
2. Touche **Partager** → **« Sur l’écran d’accueil »** → **« Ajouter »**.
3. Lance l’icône **GeoPop** depuis l’écran d’accueil (plein écran sans Safari, hors-ligne).

*(Pour compiler le projet natif iOS dans `ios/` avec un Mac + Xcode : `npm run ios:sync && npm run ios:open`.)*

## Commandes locales

```bash
npm install
npm run validate      # Vérifie 100 % des pays, IDs carte, drapeaux SVG et coordonnées
npm run dev           # Lance le serveur de développement
npm run build         # Vérifie TypeScript et génère dist/ (base relative ./)
npm run android:sync  # Compile et met à jour le projet Android dans android/
npm run ios:sync      # Compile et met à jour le projet Xcode dans ios/
```
