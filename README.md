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
- **PWA installable** sur l’écran d’accueil iOS et Android (hors-ligne inclus).

## Commandes locales

```bash
npm install
npm run validate   # Vérifie 100 % des pays, IDs carte, drapeaux SVG et coordonnées
npm run dev        # Lance le serveur de développement
npm run build      # Vérifie TypeScript et génère dist/ (base relative ./)
```

## Déployer sur GitHub Pages

Un workflow GitHub Actions est déjà prêt dans `.github/workflows/deploy-pages.yml`.

1. Crée un dépôt GitHub (par exemple `geopop`) et pousse ce projet sur la branche `main`.
2. Sur GitHub, va dans **Settings → Pages → Build and deployment → Source** et sélectionne **GitHub Actions**.
3. À chaque push sur `main`, le jeu est validé (`npm run validate`), compilé (`npm run build`) et publié automatiquement sur `https://<ton-compte>.github.io/geopop/`.

## Installer sur smartphone

- **iPhone / iPad (Safari)** : ouvre l’URL GitHub Pages → bouton **Partager** → **Sur l’écran d’accueil**.
- **Android (Chrome)** : ouvre l’URL GitHub Pages → menu **⋮** → **Installer l’application** / **Ajouter à l’écran d’accueil**.
