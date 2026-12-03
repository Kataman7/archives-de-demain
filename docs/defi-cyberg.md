# Défi Cyberg « IA qu’à demander » : notre réponse

## 1. Ce que Cyberg demande

Un serveur MCP **branché sur le site du sujet national**, au moins 3 tools utiles dont un qui agit, des noms et descriptions clairs, un README de branchement. Bonus : endpoint HTTP en ligne, sécurité (authentification, vérification des entrées, confirmation avant action sensible, protection contre l’injection de prompt), usage inattendu.
Évalué sur : intégration au site, utilité des tools, **sécurité**, effet « waouh ».

## 2. Ce que Cyberg paierait

Cyberg (Annonay, Valence, Stiring-Wendel ; 30 experts, 450 clients) vend aux PME de l’infogérance, de la cybersécurité (tests d’intrusion, campagnes d’hameçonnage), des ERP et CRM sur mesure, et de l’IA et de l’automatisation.
Leurs clients vont tous demander la même chose : « je veux que l’IA utilise mon logiciel ». Le risque pour Cyberg est de livrer une porte que leur propre équipe de pentest saurait enfoncer.

Ce que nous présentons n’est donc pas « un musée avec des tools », mais **un patron d’intégration MCP sûr par construction**, démontré sur un vrai site et transposable demain sur l’ERP d’un client :

| Principe | Dans le musée | Chez un client PME de Cyberg |
|----------|---------------|------------------------------|
| L’IA propose, l’humain dispose | Une création n’entre dans la Réserve que par le clic du visiteur | Un avoir, une suppression, un virement attendent la validation d’un humain dans l’ERP |
| Aucun lien forgeable | Liens de visite et de création signés | Liens d’action signés, expirant, liés à l’utilisateur |
| Pas de canal d’exfiltration | Aucun tool n’appelle l’extérieur | L’IA ne peut pas envoyer de données hors du SI |
| Moindre privilège | Lecture libre, écriture sur jeton | Portées par rôle, jetons stockés en empreinte |
| Traçabilité | Journal JSON de chaque appel | Journal versé au SIEM du client |
| Sans état serveur | Aucune base requise | Se pose devant l’existant sans migration |

## 3. Les tools

| Tool | Niveau | Pourquoi il est utile |
|------|--------|------------------------|
| `rechercher_archives` | lecture | Trouver une pièce parmi 49, par sujet, salle ou période |
| `lire_vitrine` | lecture | Cartel et source réels : l’IA cite au lieu d’inventer, et les fictions 2046 sont marquées comme telles |
| `composer_visite` | action | **L’effet « waouh »** : « une visite de 15 minutes sur l’espace » devient une page du musée qui enchaîne les vitrines animées |
| `proposer_creation_2046` | sensible | L’IA imagine, le visiteur décide : la démonstration du principe de confirmation humaine |

Les mêmes tools sont publiés aux agents IA du navigateur via **WebMCP** : l’IA utilise le site « comme un vrai visiteur », au sens littéral de l’énoncé.

## 4. Modèle de menace

Référentiel : OWASP Top 10 pour les applications LLM 2025, en particulier LLM01 (injection de prompt) et LLM06 (agentivité excessive).

| Menace | Parade | Preuve |
|--------|--------|--------|
| Une IA détournée expose un contenu chez un visiteur | Aucun tool n’écrit : seul le clic humain, dans le navigateur du visiteur, ajoute la création | `tests/mcp.test.ts` |
| Lien forgé affichant un faux message sur le domaine (hameçonnage) | Signature HMAC SHA-256, expiration (30 min pour une création), identifiants revérifiés contre le catalogue | tests de falsification |
| Se servir de `composer_visite` (ouvert à tous) comme d’un tampon officiel pour afficher un message signé | Le titre de visite ne garde que des mots du vocabulaire du musée, 4 au plus, sans chiffre | test « message arbitraire » |
| Injection de prompt plantée dans la Réserve pour piéger une autre IA | Consignes et liens refusés, caractères invisibles et texte caché en tags Unicode retirés | tests d’injection |
| L’IA présente une fiction comme un fait | Chaque réponse précise « archive réelle » ou « fiction prospective » | test dédié |
| Abus, énumération | Entrées Zod strictes et bornées, limitation de débit, 401 sur jeton inconnu | tests de validation |
| Fuite d’un jeton dans la configuration | Seule l’empreinte SHA-256 est stockée, comparaison en temps constant | revue de code |
| Configuration oubliée en production | Échec fermé : sans `MCP_SECRET`, aucune action n’est possible | code de `garde.ts` |

## 5. Méthode DevSecOps et DevOps

| Étape | Outil | Ce qu’il garantit |
|-------|-------|-------------------|
| Installation | `.npmrc` : `ignore-scripts`, `min-release-age=7`, versions exactes | Ni ver de chaîne d’approvisionnement par script d’installation, ni version publiée la veille |
| Chaque push | CI : types, 15 tests de sécurité MCP, build | Une garde qui saute casse la CI |
| Chaque push | gitleaks | Aucun secret commité |
| Chaque push | osv-scanner | Aucune dépendance vulnérable connue |
| Chaque PR | revue des dépendances | Toute nouvelle dépendance est examinée |
| Chaque push | zizmor + actions épinglées par SHA | Les workflows eux mêmes ne sont pas une porte d’entrée |
| Chaque semaine | Dependabot avec délai de 7 jours | Mises à jour suivies, sans précipitation |
| Déploiement | Vercel (aperçu par branche), en-têtes HTTP de sécurité | Un endpoint en ligne pour le jury |
| Après déploiement | `npm run fumee` | Ce que le jury va tester est vérifié avant lui |

## 6. Roadmap jusqu’au rendu (8h01)

- [x] Serveur MCP, 4 tools, garde, pages `/visite` et `/reserve/deposer`, tests, CI et sécurité (branche `yacine`)
- [ ] rba95 déploie sur Vercel et définit `MCP_SECRET` et `MCP_JETONS` (jeton de test du jury)
- [ ] `npm run fumee` sur l’adresse en ligne, puis essai réel avec Claude et un second client
- [ ] Vidéo de 3 minutes : visite composée par l’IA, proposition confirmée par l’humain, injection refusée
- [ ] Rendu : lien du dépôt public, URL de l’endpoint, jeton de test, vidéo
