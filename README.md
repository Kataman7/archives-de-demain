# Les Archives de demain

Le musée des réussites de l’humanité, de **2006 à 2046**, par **Kernel Zombies** pour la Nuit de l’Info 2026.

Le hall présente le nœud de mémoire, une sculpture calculée dans Canvas. Les huit vitrines rassemblent cinq archives sourcées et trois fictions prospectives. Chaque vitrine propose un geste, une animation et un cartel. Le parcours conseillé relie James Webb, l’Accord de Paris et un refuge de fraîcheur imaginé pour 2046.

## Ouvrir le musée

Placez `index.html`, `musee.css` et `musee.js` dans le même dossier. Dans le projet Windows, ouvrez `C:\NuitInfo\index.html` dans le navigateur. Les illustrations, animations, filtres, cartels et le défi fonctionnent à cette adresse, y compris hors connexion. Le catalogue est intégré au document. Les liens vers les sources historiques s’ouvrent sur le Web.

## Démarrer l’API locale

Avec Node.js 18 ou une version plus récente, ouvrez un terminal dans le dossier du musée.

```sh
node server.js
```

Ouvrez **http://127.0.0.1:5173/**. Sur cette adresse, le site charge le catalogue via l’API et utilise le catalogue intégré en cas d’indisponibilité. Le serveur lit les mêmes données que la version statique. **Ctrl+C** arrête le serveur.

| Route GET | Résultat |
| --- | --- |
| `/api/vitrines` | Période, nombre de vitrines et catalogue chronologique |
| `/api/vitrines?salle=sciences` | Vitrines de la salle Sciences |
| `/api/vitrines?salle=planete` | Vitrines de la salle Planète |
| `/api/vitrines?salle=avenir` | Vitrines des futurs possibles |
| `/api/vitrines/2` | Cartel et données de la vitrine James Webb |

```sh
curl http://127.0.0.1:5173/api/vitrines/2
```

Les réponses sont en JSON. Une salle inconnue renvoie un statut `400`. Une vitrine inconnue renvoie `404`. Le serveur écoute sur la boucle locale. Il suffit de publier les trois fichiers frontaux pour retrouver la version statique sur GitHub Pages.

## Visiter au clavier

- **Tab** et **Entrée** permettent de choisir une vitrine et d’utiliser les commandes.
- **←** et **→** passent à la vitrine précédente ou suivante. Sur la barre d’avancement, elles déplacent la tête de lecture.
- **Échap** ferme la vitrine.
- Avec le réglage de réduction des mouvements, l’animation s’affiche à son état final. La barre d’avancement permet toujours d’explorer les étapes.

La mémoire 2046 commence à **84 %** et baisse doucement quand la page est inactive. Consulter une vitrine ou ajouter un souvenir la ramène à **100 %**. Le carnet est conservé dans le stockage du navigateur quand celui-ci le permet. Son bouton de téléchargement exporte un texte avec les sources des souvenirs enregistrés.

## Modifier le projet

| Fichier | Contenu |
| --- | --- |
| `index.html` | Sections de l’exposition, cartels de secours et catalogue JSON |
| `musee.css` | Grille architecturale, repères, mise en page et adaptation mobile |
| `musee.js` | Sculpture et objets Canvas, mémoire, navigation, carnet et quiz |
| `server.js` | Serveur HTTP et API avec la bibliothèque standard de Node.js |

Pour retoucher un cartel, éditez l’entrée correspondante du bloc `catalogue` dans `index.html` et son texte de secours dans `<noscript>`. Les liens historiques se trouvent dans chaque cartel.
