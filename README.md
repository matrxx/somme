# Somme

Site vitrine d'une marque de literie imaginaire : oreillers, couettes et matelas en duvet, laine et lin, cousus à Roubaix. Même famille de techniques que Braise (`../cuisine`), adaptées à un thème « nuages et oreillers ».

## Ce qu'il contient

- **Loader « une nuit en accéléré »** : l'horloge passe de 0 h à 8 h, puis les nuages s'écartent et dévoilent le ciel du hero.
- **Hero** : ciel bleu procédural en WebGL (nuages fbm éclairés par le soleil du matin). Le curseur souffle sur les nuages et les dégage ; la trouée se referme derrière lui. Oreillers en apesanteur, parallaxe à la souris, et on peut les presser.
- **Anatomie du matelas** : section épinglée, le matelas (construit en CSS 3D) s'ouvre couche par couche au défilement.
- **Collection** : aperçu qui suit la souris (bureau), vignettes dans la liste (mobile).
- **Matières** : plume, laine et lin tombent en se balançant ; un clic les fait s'envoler.
- **Trouver mon oreiller** : trois questions, recommandation en direct, pluie de duvet à la validation.
- **Une journée** : la couleur de la page suit les heures (ciel du matin, lin, heure dorée, crépuscule) et l'horloge à droite va de 07:00 à 23:00. Le pied de page est la nuit.

Images générées avec Runway (originaux dans `raw/`, non versionnés). `npm run media` régénère `public/media` à partir de `raw/`.

Stack : Vite, GSAP + ScrollTrigger, Lenis, Three.js.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5175
```

## Mettre en ligne

```bash
npm run build
```

Envoyer le contenu de `dist/` à la racine d'un domaine ou sous-domaine (les médias sont chargés depuis `/media`).
