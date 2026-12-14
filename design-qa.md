# Charte commune IMMEIT — 13 décembre 2026

[Référence utilisateur](C:/Users/deman/AppData/Local/Temp/codex-clipboard-4ba95331-fc1f-490e-a957-635b1247b3c0.png) · [Aperçu](http://127.0.0.1:59308/#methodo)

## Comparaison visuelle

La source mesure 1 846 × 719 pixels et montre la rubrique seule. La zone utile de 1 235 × 476 pixels CSS dans une fenêtre de 1 250 × 540 correspond approximativement à un facteur 1,5, après exclusion de la navigation et de la barre de défilement. Comparaison visuelle, sans prétendre à une superposition au pixel près. La capture du navigateur intégré figure dans le fil de travail, sous « Comparaison finale avec la référence et ouverture de l’accueil local », quadrant supérieur gauche de la planche de 989 × 541 pixels. Le navigateur ne fournit pas de chemin de fichier pour cette capture.

Le titre sur une ligne, la photo encadrée, la frise, les cinq cartes et le bandeau restent visibles. Le bas du bandeau garde 12 pixels de marge. La même planche montre l’adaptation aux engagements, aux offres digitales et aux services. Le libellé de première carte reste blanc sur bleu nuit. La frise est réservée à la séquence chronologique.

## Contrôles et corrections

- Ordinateur, 1 280 × 720. Accueil, rubriques principales, trois pages de prestation, mentions légales, politique de confidentialité et erreur 404. Pas de débordement horizontal observé.
- Mobile, 390 × 844. Contrôle en français de l’accueil, de Services, de Pourquoi IMMEIT et du Contact. Contrôle en arabe de l’accueil, des piliers, du contact et du développement web. Les contenus longs défilent verticalement.
- P2 corrigé. Le lien de la première offre héritait du bleu foncé #165362 sur bleu nuit. Le sélecteur corrigé donne #ebb14a. Le lien Planning d’équipe ouvre bien /developpement-web.html#web-team. Contrôle visuel de la carte dans le quadrant supérieur droit de la planche finale.
- Les vues anglaises ont couvert l’offre digitale, la maintenance, la climatisation et Pourquoi IMMEIT. Aucun formulaire transmis.
- La console de la planche temporaire multi-cadres a signalé une erreur MutationObserver. Aucun nouvel événement similaire relevé en navigation directe. Les scripts du site ne déclarent pas cet observateur.

final result: passed

---

# Contrôle visuel de « Pourquoi choisir IMMEIT ? »

L’état comparé est la section ouverte depuis la navigation en français, avec la photo et les polices chargées. [Maquette fournie](C:/Users/deman/AppData/Local/Temp/codex-clipboard-8420048e-febf-40f3-942a-e7be554cac50.png) · [Aperçu local](http://127.0.0.1:59308/#why)

La fenêtre de référence mesure 1 536 × 1 024 pixels CSS. La capture navigateur mesure 1 521 × 1 024 pixels utiles, pour un rapport de pixels du périphérique de 1,5. Le navigateur exporte le recadrage à l’échelle CSS. Les comparaisons utilisent le même cadre utile, en retirant les 15 pixels à droite de la maquette qui correspondent à la largeur de la barre de défilement. [Capture ordinateur](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536.jpg) · [Comparaison complète, maquette à gauche](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536-ensemble.png)

## Écarts corrigés

- **P2 — Accès au contact.** La flèche de retour en haut recouvrait le bord du bouton dans la première capture. Elle s’efface pendant que le bandeau est dans la fenêtre. Le bouton est visible en entier et cliquable jusqu’au bord droit. [Premier rendu](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/initial-1536-contact.png) · [Rendu corrigé](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536-contact.png)
- **P2 — Alignement des quatre rangées.** Le texte du point 04 occupait trois lignes au premier rendu. La largeur de colonne et la typographie ramènent la description à deux lignes. Une seconde vérification a permis de remettre son titre sur une seule ligne. Le bandeau commence à 903 px, à deux pixels de celui de la maquette. [Premier rendu](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/initial-1536-points.png) · [Rendu intermédiaire](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/alignement-intermediaire-1536-points.png) · [Rendu corrigé](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536-points.png)
- **P2 — Fenêtre peu haute.** À 1 280 × 650 px, le bord inférieur du bouton dépassait de 2 px. Après resserrement des espacements à cette hauteur, le bouton se situe entre 593 et 638 px et sa surface est cliquable.

## Fidélité de la section

- **Typographie.** Les polices Archivo et IBM Plex Mono du site reprennent la hiérarchie de la maquette. Le titre principal tient sur une ligne au format de référence. L’accroche reprend le saut de ligne après « service ». [Détail du titre et de l’accroche](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536-entete.png)
- **Espacements.** L’image se place à 40 px du bord et à 226 px du haut. La maquette la place à 40 et 222 px. Les quatre étapes sont alignées sous l’image et les huit points se répartissent sur quatre rangées.
- **Couleurs.** Le quadrillage est plus discret que celui du premier rendu. Le bleu nuit, le texte clair et l’ambre reprennent la palette du site, dont l’ambre est plus doux que le jaune de la maquette. L’en-tête reprend la navigation commune, avec le sélecteur de langue.
- **Images et pictogrammes.** La photo de 496 × 352 px provient de la maquette et est enregistrée en WebP sans perte. Elle s’affiche à 494 × 350 px dans la fenêtre de référence. Les pictogrammes Bootstrap restent lisibles sous la photo. [Détail de la photo et des quatre étapes](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-1536-demarche.png)
- **Contenu.** Le titre, l’accroche, les quatre étapes, les huit titres et descriptions ainsi que le texte du bandeau reprennent la maquette. Le bouton ouvre la section du formulaire de contact.

## Parcours vérifiés

- À 390 × 844 px, le lien du menu ouvre directement la section et referme le menu. Les huit descriptions sont lisibles en une colonne, photo et bouton inclus. La largeur utile de 375 px ne déborde pas. [Capture de toute la section mobile](C:/Users/deman/AppData/Local/Temp/immeit-nav-audit/pourquoi-qa/pourquoi-immeit-390.jpg)
- Le passage à l’anglais traduit les huit points et le bandeau. Le retour au français, l’ouverture du formulaire et la présence des quatre pictogrammes ont été vérifiés. Aucune erreur n’a été relevée dans la console pendant ces essais.

final result: passed
