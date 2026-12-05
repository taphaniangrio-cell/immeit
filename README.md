# IMMEIT — site vitrine

Site statique (HTML / CSS / JS pur, aucun build). Déploiement principal :
**GitHub Pages** sur la branche `main`.

---

## Branches

| Branche | Rôle |
|---|---|
| `main` | **Source de vérité + site publié** par GitHub Pages. Ne contient que des fichiers statiques servables tels quels. |
| `cloudflare/contact-worker` | Code du Worker `immeit-contact` qui envoie les messages du formulaire. Voir son `README.md`. |

---

## DNS — configuration requise

Le domaine est enregistré chez AMEN (`ns1/ns2.amenworld.com`) mais doit pointer
vers GitHub Pages :

| Type | Nom | Valeur |
|---|---|---|
| `A` | `@` (apex) | `185.199.108.153` |
| `A` | `@` (apex) | `185.199.109.153` |
| `A` | `@` (apex) | `185.199.110.153` |
| `A` | `@` (apex) | `185.199.111.153` |
| `CNAME` | `www` | `taphaniangrio-cell.github.io` |

GitHub émet et renouvelle automatiquement le certificat TLS pour `immeit.com` **et**
`www.immeit.com`. `https_enforced` est actif : HTTP est redirigé vers HTTPS.
L'apex `immeit.com` redirige (301) vers `www.immeit.com`.

> ⚠️ Ne pas remettre l'apex sur l'IP AMEN : le port 443 n'y est pas ouvert et le
> navigateur expire en `ERR_CONNECTION_TIMED_OUT` (le HSTS force le passage direct
> en HTTPS).

---

## Formulaire de contact

Le site est **100 % statique** : aucun PHP n'est exécuté. `script.js` essaie les
fournisseurs dans l'ordre et retombe sur `mailto:` si aucun ne répond.

| Ordre | Fournisseur | Configuration |
|---|---|---|
| 1 | Cloudflare Worker `immeit-contact` | `window.WORKER_API_URL` — envoi par la boîte mail AMEN (SMTP) avec le modèle de mail IMMEIT. Code sur la branche `cloudflare/contact-worker` |
| 2 | Web3Forms | `window.WEB3FORMS_KEY` — secours si le Worker échoue ; clé d'accès dans `index.html`, publique par conception (offre gratuite : 250 envois par mois) |
| 3 | `mailto:` | Repli automatique, ouvre le client mail du visiteur |

Les deux points de configuration sont dans `index.html` (bloc `<script>` en tête de page).

---

## Design system

Direction « Precision Engineering » : tout le style vit dans `style.css` et tout le comportement dans `script.js`.

| Élément | Choix |
|---|---|
| Polices | Archivo (titres et texte), IBM Plex Mono (annotations et chiffres), servies depuis `fonts/` |
| Couleurs | Variables en tête de `style.css` : Nuit `#060E1A`, Encre `#0A1626`, Signal `#E5A93C`, Papier `#F7F8FA`, surfaces `#FFFFFF` et `#EEF2F7` |
| Thème | Rubriques alternées entre fonds clairs et sombres avec `.surface-light`, `.surface-muted` et `.surface-dark` (ou `.on-ink`). La navigation fixe, le hero et le pied de page restent sur fond nuit. |
| Pages intérieures | Le gabarit `.page-intro` réunit le fil d’Ariane, le titre, les actions et le visuel. Les pages de service partagent `.detail-page`, `.service-nav`, `.detail-section` et le bandeau `.service-contact` |
| Tailles | Échelle unique `--t-*` en tête de `style.css` : ne pas ajouter d'autre taille de police. La racine reste à 16 px et les dimensions sont en `rem` |
| Sections | Navigation par ancres avec `scroll-padding-top` ; la rubrique active est suivie par `IntersectionObserver` sur l'accueil. Plus de découpage en écrans de lecture. |
| Animations | Les blocs `.reveal` apparaissent à l'entrée dans la fenêtre ; les compteurs `.kpi__num` s'animent. `prefers-reduced-motion` désactive les deux. |
| Textes | `locales/fr.json` et `locales/en.json` : `i18n.js` remplace le contenu des éléments `data-i18n` au chargement. Modifier un texte dans le HTML seul ne suffit pas |
| Photos | `img/` : visuels générés par IA, à remplacer par des photos de terrain réelles dès que possible |

Après une modification de `style.css` ou `script.js`, incrémenter le `?v=` dans les pages HTML.

---

## Publication

Le site est publié automatiquement à chaque `push` sur `main` :

```bash
git push origin main
```

Statut du build : `gh api repos/taphaniangrio-cell/immeit/pages/builds/latest`
