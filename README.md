# Dernier Tri

Jeu de révision en réseaux informatiques, niveau CCNA 1 (Introduction to Networks). Il est en français et pensé pour le téléphone : douze guichets d'un centre de tri à rallumer, un par chapitre.

## Mettre le jeu en ligne

1. **Settings → General → Danger Zone → Change visibility** : rendre le dépôt public.
2. **Settings → Pages** : branche `main`, dossier `/ (root)`, puis **Save**.

L'adresse s'affiche après une ou deux minutes. Sur téléphone, « Ajouter à l'écran d'accueil ». Après une première visite, le jeu marche hors ligne.

## Les fichiers

| Fichier | Contenu |
|---|---|
| `data1.js`, `data2.js` | Les 12 chapitres : essentiel, questions, enquêtes. Pour un QCM, la bonne réponse est toujours la première de la liste. |
| `calculs.js` | Les exercices aux valeurs aléatoires, avec leur résolution étape par étape. |
| `cisco.js` | La comparaison des commandes et le mini-terminal. |
| `corrige.js` | L'explication de ce qui est faux dans une réponse tapée. |
| `labs.js` | Les six labos et les missions du terminal. |
| `oral.js` | Les sujets de défense orale. |
| `app.js`, `style.css` | Le jeu lui-même. |

## Bon à savoir

- La progression reste dans le navigateur. Le carnet donne un code pour la copier sur un autre appareil.
- Aucune donnée personnelle ici : la date d'examen et la progression restent sur l'appareil.
- Les questions sont originales, écrites à partir du programme public du cours CCNA. Ce projet n'est pas lié à Cisco. Cisco et Packet Tracer sont des marques de Cisco.
- Le mini-terminal est une simulation simplifiée. Il ne remplace pas Packet Tracer.
- Après une modification, augmente le numéro de version dans `sw.js` et dans `app.js` (`VERSION`).
- Polices : Barlow Condensed, Atkinson Hyperlegible et JetBrains Mono (licence SIL OFL).
