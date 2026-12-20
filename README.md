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
- **Expérience iPhone plein écran (hors Safari)** + **projet natif Xcode / Capacitor** inclus dans `ios/`.

## 1. Installer sur iPhone en 10 secondes (sans Mac)

1. Ouvre **https://ovarloud.github.io/geopop/** dans **Safari** sur l’iPhone (un guide visuel s’affiche aussi directement dans l’app via le bouton **Installer**).
2. Touche le bouton **Partager** en bas de Safari.
3. Choisis **« Sur l’écran d’accueil »** puis **« Ajouter »**.
4. Lance l’icône **GeoPop** depuis l’écran d’accueil : le jeu s’ouvre **en plein écran, sans barre Safari**, et fonctionne même hors connexion.

*(Astuce : si le lien a été ouvert dans Chrome/Firefox sur iPhone, copie-le et ouvre-le dans Safari — Apple limite l’installation d’apps web à Safari.)*

## 2. Installer la vraie application native iOS (via Mac + Xcode)

Un projet natif **Capacitor iOS** complet est déjà configuré (`com.ovarloud.geopop`, icône opaque `1024×1024`, région `fr`) dans [ios/](ios/).

Sur un Mac avec Xcode installé :

```bash
git clone https://github.com/ovarloud/geopop.git
cd geopop
npm install
npm run ios:sync   # Compile dist/ et synchronise le projet iOS
npm run ios:open   # Ouvre ios/App/App.xcodeproj dans Xcode
```

Dans Xcode :
1. Sélectionne la cible **App** → **Signing & Capabilities** → choisis ton **Team** (un compte Apple ID gratuit suffit pour installer sur tes propres iPhones).
2. Branche l’iPhone en USB, sélectionne-le en haut de Xcode, puis clique sur **▶ Run**.
3. Sur l’iPhone : si demandé, autorise le développeur dans **Réglages → Général → VPN et gestion de l’appareil**.

*(Note : Apple impose macOS + Xcode pour compiler et signer un fichier `.ipa` natif ; avec un compte Apple gratuit, la signature sur l’iPhone est à renouveler tous les 7 jours, ou sans limite via un compte Apple Developer / TestFlight.)*

## Commandes locales

```bash
npm install
npm run validate   # Vérifie 100 % des pays, IDs carte, drapeaux SVG et coordonnées
npm run dev        # Lance le serveur de développement
npm run build      # Vérifie TypeScript et génère dist/ (base relative ./)
npm run ios:sync   # Compile et met à jour le projet Xcode dans ios/
npm run ios:open   # Ouvre le projet Xcode (macOS)
```

## Déployer la version web (GitHub Pages)

Un workflow GitHub Actions est prêt dans `.github/workflows/deploy-pages.yml` : à chaque push sur `main`, le jeu est validé (`npm run validate`), compilé (`npm run build`) et publié automatiquement sur `https://ovarloud.github.io/geopop/`.
