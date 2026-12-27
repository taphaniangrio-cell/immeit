# IMMEIT — site vitrine

Le site trilingue est publié sur **Vercel** à partir de la branche `main`. Le domaine et le DNS restent chez AMEN. La messagerie reste indépendante de la publication du site.

## Déploiement et DNS

| Entrée | Valeur en production | TTL |
|---|---|---|
| A de la racine | 216.150.1.1 | 300 s |
| A de la racine | 216.150.16.1 | 300 s |
| CNAME www | 5dddf70f6dfa8549.vercel-dns-016.com. | 300 s |

Dans le projet Vercel `immeit`, le domaine `immeit.com` renvoie un 301 vers `https://www.immeit.com` en conservant les chemins et paramètres. Vercel gère le renouvellement des deux certificats. HSTS vaut 30 jours sur www et 730 jours sur la redirection de la racine, sans includeSubDomains ni preload. Vérifier les valeurs recommandées dans le projet avant tout changement de DNS. Préserver les serveurs de noms, les enregistrements de messagerie et les autres applications. L’ancienne configuration GitHub Pages ne constitue plus une référence de production.

La branche `cloudflare/contact-worker` contient le service de contact. Une mise à jour du site n’exige aucun redéploiement du Worker. Ne jamais déposer de secrets, rapports internes ou données commerciales dans le dépôt public.

## Formulaire de contact

Le site statique utilise un service principal et un secours. Un double clic ne déclenche qu’une demande. Un délai dépassé, une réponse illisible ou une erreur SMTP peuvent masquer un envoi réussi. Dans ce cas, le formulaire conserve le texte et propose de vérifier la réception avec la référence, sans retransmettre les coordonnées. Les refus de validation et de limitation de débit ne déclenchent pas le secours.

| Ordre | Fournisseur | Configuration |
|---|---|---|
| 1 | Cloudflare Worker `immeit-contact` | `window.WORKER_API_URL` — envoi par la boîte mail AMEN (SMTP) avec le modèle de mail IMMEIT. Code sur la branche `cloudflare/contact-worker` |
| 2 | Web3Forms | champ caché `access_key` — secours uniquement si le Worker répond HTTP 503 avec `success: false` avant tout envoi, clé d'accès dans `index.html`, publique par conception (offre gratuite : 250 envois par mois) |
| 3 | `mailto:` | Lien de secours, ouvre un brouillon sur demande |

Le point d’entrée principal est défini en tête de `index.html` et le champ de secours dans le formulaire. Une même référence de demande accompagne les deux tentatives.

---

## Charte graphique IMMEIT

Les couleurs et les règles communes sont définies dans `style.css`, les interactions dans `script.js`. Les textes de l’accueil, des prestations, des pages légales et de la page 404 suivent les mêmes règles en français, en anglais et en arabe.

| Élément | Choix |
|---|---|
| Lecture sur fond clair | Bleu pétrole `--ink` (#102B35) sur ivoire `--paper` (#F7F6F1), blanc chaud `--surface` (#FFFEFA) ou sauge `--wash` (#E9EEE8) |
| Lecture sur fond sombre | Ivoire `--paper` sur bleu pétrole ou bleu nuit `--night` (#091E26). Le pied de page conserve son fond bleu nuit. |
| Repères | Sur fond clair, les numéros et libellés de rubrique utilisent `--accent` (#895817). Sur fond sombre, utiliser `--signal` (#E9AD4C). Réserver `--bronze` aux filets décoratifs. |
| Actions | Liens de texte soulignés en `--link` (#165362) sur fond clair. Bouton ambre à texte pétrole ou bouton pétrole à texte ivoire. Préserver le contour de focus visible au clavier. |
| Formulaires | Texte et saisie en bleu pétrole. Exemples de saisie en `--placeholder` (#39535A) et messages d’erreur en `--danger` (#A73328). |
| Polices | Archivo pour les textes et titres, IBM Plex Mono pour les repères et IBM Plex Sans Arabic pour l’arabe. Polices locales dans `fonts/`. |
| Hiérarchie | Pour les titres de page et de rubrique, utiliser `--t-display` et `--t-h2`. Les titres de fiche utilisent `--t-subhead`, les titres de carte et questions de FAQ `--t-h3`. |
| Corps du texte | Les paragraphes et listes reprennent `--t-body` (16 px par défaut, 15 px en mode compact) et `--leading`. Les résumés utilisent `--t-intro`. La FAQ et les textes juridiques ont un interligne de 1,6. |
| Espacement | `--copy-gap` sépare les paragraphes, `--title-gap` sépare un titre et son résumé, `--heading-gap` précède le contenu. Les grilles partagent `--gap` et la marge du menu `--gutter`. |
| Alignement | Les textes suivis sont justifiés en français et en anglais et alignés à droite en arabe. Les grilles de cartes alignent les descriptions par rangée avec `subgrid`, y compris quand un titre revient à la ligne. |
| Thème | Menu clair et collant, photographies de terrain, fonds de lecture ivoire et pied de page sombre |
| Pages intérieures | Le gabarit `.page-intro` réunit le fil d’Ariane, le titre, les actions et le visuel. Les pages de service partagent `.detail-page`, `.service-nav`, `.detail-section` et le bandeau `.service-contact` |
| Tailles | Typographie fluide en rem, mise en colonnes selon la largeur disponible |
| Sections | Accès direct aux rubriques par fragment, lecture continue des prestations, sommaires natifs |
| Animations | Les contenus sont immédiatement visibles. Les compteurs respectent la préférence de mouvement réduit. |
| Textes | Modifier les trois dictionnaires du dossier 'locales' et régénérer les pages avant publication. |
| Photos | `img/` : visuels générés par IA, à remplacer par des photos de terrain réelles dès que possible |

**Règle de composition** — Une surface définit sa couleur de fond et sa couleur de texte. Les paragraphes, listes et citations héritent de cette couleur. Pour distinguer un titre, une introduction ou une légende, jouer sur la taille, la graisse et l’espacement. Garder les textes à pleine opacité une fois les animations terminées.

Par exemple, le bloc de contact utilise un texte ivoire sur fond pétrole. Le formulaire à l’intérieur rétablit le couple inverse. Vérifier ces deux usages sur ordinateur et mobile et viser un contraste d’au moins 4,5 pour 1 pour le texte courant.

### Générer et vérifier les versions linguistiques

Le français reste à la racine. Les versions anglaise et arabe sont publiées dans /en/ et /ar/. L’adresse détermine la langue. Les pages françaises servent de modèles et les attributs data-i18n renvoient aux dictionnaires. Ne pas modifier les copies générées directement.

À la racine, avec Node.js installé, exécuter ces commandes avant la publication.

    npm ci --prefix tools
    npm run build --prefix tools
    npm test --prefix tools
    npm run test:browser --prefix tools

Après modification des scripts ou du CSS, augmenter assetVersion dans tools/build-locales.cjs avant la génération. Inclure les HTML générés et sitemap.xml dans le commit. Vercel publie uniquement les fichiers sélectionnés par `tools/build-vercel.cjs` dans `dist`, avec les mentions d’hébergement et de confidentialité adaptées aux trois langues. Les anciens liens engagements.html sont redirigés côté navigateur.

Pour la recette, ouvrir les liens directs des fiches dans les trois langues et vérifier le menu, le réglage des animations, le formulaire et les captures au clavier. Refaire les mesures de chargement sur les URL publiées.

---

## Recette et exploitation

Le dernier contrôle utilise Chrome par défaut. Pour Firefox et WebKit, installer les moteurs avec `node tools/node_modules/playwright-core/cli.js install firefox webkit`, puis définir la variable SITE_BROWSER à `firefox` ou `webkit`. Les trois moteurs sont vérifiés en intégration continue. Les appels de mesure et de messagerie sont simulés. Le workflow site-checks vérifie les demandes de fusion et les envois. Pour bloquer une fusion sur échec, rendre ce contrôle obligatoire dans les règles du dépôt.

- Les pages portent une politique CSP générée automatiquement. Après tout changement de script intégré, régénérer les fichiers et relancer les contrôles.
- CookieConsent 3.0.1 et sa licence sont dans vendor. Conserver le même nom de cookie lors des mises à jour et contrôler les trois parcours de consentement. Les événements personnalisés ne doivent jamais contenir de texte saisi. Examiner aussi la mesure améliorée dans la propriété Analytics.
- Exécuter `node tools/monitor.cjs` après la publication. Les en-têtes HTTP du site sont définis dans `vercel.json`. La redirection de la racine est gérée dans le projet Vercel.
- Vérifier les liens directs, le zoom et la navigation clavier dans Chrome, Safari et Firefox, puis sur téléphone. Contrôler les confirmations avec un lecteur d’écran.
- Après publication, relever les indicateurs de chargement par appareil, langue et marché. Vérifier les douze pages commerciales dans Search Console. Comparer chaque mois les demandes reçues, qualifiées et les devis acceptés, en excluant les tests et doublons.
- Avec une boîte de recette autorisée, vérifier la réception réelle et le rapprochement des références. Le service de contact se publie séparément. En cas de régression, restaurer la dernière version vérifiée par un commit de rétablissement sur la branche concernée, puis rejouer la recette.

## Publication et surveillance

Avant publication, vérifier le diff, les tests et le répertoire généré par `node tools/build-vercel.cjs`. Utiliser une copie de travail propre. Après revue, publier la branche main. Vérifier le déploiement associé au commit sur Vercel puis les pages FR, EN et AR. En cas de régression du site, rétablir le dernier déploiement Vercel validé et corriger la branche main. Laisser le DNS et la messagerie inchangés.

Le [workflow de surveillance](https://github.com/taphaniangrio-cell/immeit/actions/workflows/monitor.yml) peut être lancé manuellement et est programmé chaque demi-heure, à 26 et 56 minutes. Les horaires GitHub Actions sont indicatifs. Une exécution interroge les accueils, le certificat des deux domaines, la redirection, les en-têtes, le MX et la réponse OPTIONS du formulaire. Elle ne soumet aucun formulaire. Un certificat à dix jours ou moins de son échéance ou trois échecs du même contrôle font échouer le job. Tester les cas d’erreur hors ligne avec `node tools/monitor.cjs --self-test`.

- Contrôler les notifications GitHub Actions du compte responsable et les exécutions récentes. [GitHub peut suspendre le calendrier après 60 jours d’inactivité d’un dépôt public](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
- En cas d’alerte, vérifier le contrôle en échec depuis un autre réseau. Pour TLS, contrôler la configuration et le renouvellement dans Vercel. Pour un échec du formulaire, vérifier les métriques du Worker et la réception dans AMEN. Un contrôle OPTIONS ne confirme pas la livraison SMTP.
- Après un incident, consigner la date, le service, la version restaurée et le résultat des contrôles dans le registre privé. Ne pas publier d’adresses de clients ni de messages dans les journaux.

## Restauration isolée du service de contact

Dans une copie séparée de la branche `cloudflare/contact-worker`, vérifier la révision attendue et exécuter `node test.mjs` avec Node 22.15 ou ultérieur compatible. Le test remplace les sockets Cloudflare par un serveur fictif. Il n’utilise ni compte de production ni authentifiants réels.

En cas de régression confirmée du Worker, identifier le dernier déploiement sain et vérifier la compatibilité de ses liaisons, de la configuration SMTP et du limiteur. Utiliser la [procédure de retour arrière de Cloudflare](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) après validation de l’intervention. Contrôler ensuite la réponse OPTIONS puis la réception d’un essai autorisé. Éviter de rejouer un message dont la livraison est incertaine. Ne jamais utiliser un changement du MX comme solution à une erreur applicative.
