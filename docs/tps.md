# Notre usine logicielle, façon Toyota Production System

Nous avons construit le musée « Les Archives de demain » comme une ligne de production : chaque changement avance par petits lots, chaque défaut arrête la ligne, et la qualité est construite à chaque poste au lieu d'être contrôlée à la fin.

## Jidoka : arrêter la ligne au premier défaut

Aucune modification n'entre dans `main` sans passer trois contrôles automatiques, exigés par la protection de la branche :

| Poste | Ce qui est vérifié | Où |
|-------|-------------------|----|
| Qualité | types TypeScript, tests, build de production | `.github/workflows/ci.yml` |
| Quality Gate | analyse SonarCloud de la PR, avec les mêmes paramètres que l'usine Toyota, verdict attendu avant fusion | `.github/workflows/sonar-pr.yml` |
| Sécurité | secrets (gitleaks), dépendances vulnérables (osv-scanner), revue des nouvelles dépendances, audit des workflows (zizmor) | `.github/workflows/securite.yml` |

La branche `main` refuse le push direct, le force push et la suppression, sans exception pour l'administrateur. Une PR dont un contrôle est rouge ne peut pas être fusionnée.

## Andon : rendre le défaut visible tout de suite

- Chaque PR affiche ses contrôles et la décoration SonarCloud : le défaut est visible là où il naît, pas après la fusion.
- Le journal de l'usine Toyota et le leaderboard rendent visible la santé de `main` toutes les 15 minutes.
- Le serveur MCP du musée journalise chaque appel d'IA (outil, statut, durée), sans donnée personnelle.

## Poka-yoke : rendre l'erreur impossible

- **Installation des dépendances** : `.npmrc` interdit les scripts d'installation (vecteur des vers de la chaîne npm) et refuse les versions publiées depuis moins de 7 jours. Dependabot applique le même délai.
- **Actions GitHub** : toutes épinglées par empreinte SHA, et zizmor l'exige (`.github/zizmor.yml`). L'unique exception est la ligne d'appel imposée par le défi, qui ne peut pas être modifiée.
- **Entrées de l'IA** : chaque tool MCP valide ses arguments avec un schéma strict et borné ; les liens produits sont signés, ce qui empêche de forger une page sur le domaine du musée.
- **Hasard** : le quiz utilise le générateur cryptographique (`lib/melange.ts`) ; les visuels utilisent un générateur déterministe documenté (`lib/prng.ts`), protégé par des valeurs de référence.

## Kaizen : améliorer un peu, souvent, et le prouver

Chaque amélioration est une PR courte, avec une mesure avant et après :

| Étape | Avant | Après |
|-------|-------|-------|
| Couverture des lignes | 14 % | 68 % (tests du catalogue, des scènes canvas, du rendu des pages) |
| Issues SonarCloud | 5 | 0 (dont une suggestion refusée car elle aurait cassé le générateur des visuels : corrigée autrement, preuve à l'appui) |
| Logique testable | dans les composants React | extraite dans `lib/` (mélange, hasard déterministe, navigation entre vitrines) |

Nous corrigeons la cause, jamais le symptôme : aucune issue SonarCloud n'est ignorée. La seule acceptée est celle que l'organisateur autorise sur la ligne d'appel imposée.

## Heijunka : un rythme régulier plutôt que des rafales

Les commits arrivent sur `main` à un rythme stable, par petits lots d'une heure, chacun fusionné seulement quand toute la ligne est verte. Pas de rafale de fin de nuit : la ligne s'arrête de livrer avant la fin pour que la dernière mesure porte sur un état stable.

## Genchi genbutsu : aller voir sur place

Nous ne déclarons rien de vérifié sans l'avoir observé : chaque page modifiée est ouverte dans un navigateur sur le build de production, et chaque refactorisation de la navigation est rejouée (clic, flèches du clavier) avant d'être poussée.
