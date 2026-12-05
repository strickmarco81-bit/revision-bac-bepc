# RÉVISION BAC · BEPC — application installable

Application web complète, sans serveur et sans dépendance. Elle s'installe sur le téléphone depuis Chrome et fonctionne ensuite en mode avion.

Édition 2026.5 — manuels, Candide, tuteur guidé.

## Ce qu'elle contient

- 114 chapitres rédigés, de la Troisième à la Terminale A, C et D, dans toutes les matières du programme : mathématiques, physique-chimie, sciences de la vie et de la Terre, philosophie, français, histoire-géographie et anglais.
- 1 130 questions corrigées, avec explication après chaque réponse, et 226 exercices corrigés.
- Chaque exercice donne son barème et un corrigé détaillé étape par étape.
- 50 annales PDF du BAC (séries C et D) et du BEPC, consultables dans l'application.
- 24 œuvres : neuf textes intégraux du domaine public (dont Candide, Le Cid, Les Fleurs du mal, Le Horla, Quatre contes de Mérimée) et dix-sept fiches de lecture.
- Deux tuteurs hors ligne : le tuteur fiches et le tuteur méthode guidée, qui déroule le corrigé étape par étape.
- Un catalogue de manuels réellement gratuits (Sésamath, Manuels Libres, Gallica, Wikisource).
- L'activation par clé : code appareil, lien WhatsApp, essai de 3 jours, clé de 30 ou 90 jours.
- L'espace administrateur : ajout de chapitres, journal des activations, export du contenu.

## Installer sur le téléphone

Une application web ne s'installe que depuis une adresse `https://`, jamais depuis un fichier posé sur le bureau. Trois étapes :

1. Déposer le dossier complet sur un hébergement statique gratuit. Le plus rapide : ouvrir app.netlify.com/drop dans un navigateur d'ordinateur et glisser le dossier `revision-bac-bepc-app`. On obtient une adresse du type `https://nom-aleatoire.netlify.app`.
2. Ouvrir cette adresse sur le téléphone, dans Chrome.
3. Menu à trois points, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». L'icône R apparaît comme une application.

L'application s'ouvre alors en plein écran, sans barre d'adresse, et fonctionne sans réseau. Les annales s'ouvrent une première fois avec le réseau, puis restent disponibles.

## Pour tester sans héberger

Ouvrir `index.html` dans Chrome sur l'ordinateur : tout fonctionne, sauf l'installation et le service worker.

## Accès

- Essai : bouton « Commencer l'essai de 3 jours » sur l'écran d'activation.
- Clé : le générateur se trouve dans `outils/cles.html`, phrase de passe `brazzaville-2026`. Il fabrique une clé liée au code appareil et prépare le message WhatsApp.
- Administration : Réglages → Espace administrateur, compte `yoy92135@gmail.com`, phrase de passe `brazzaville-2026`.

Change les deux phrases de passe avant de distribuer l'application.

## Ce qui reste à faire

Le contenu des autres matières s'ajoute depuis l'espace administrateur, ou en modifiant `content/contenu.json` puis en régénérant `content/contenu.js`. La structure accepte sans changement : sections, définitions, formules, points clés, QCM, exercices corrigés.

Le modèle embarqué facultatif (tuteur 2) n'est pas installé : il demande un fichier de 200 à 400 Mo et un appareil de 3 Go de mémoire. La couche en ligne est éteinte, comme prévu.

## Fichiers

- `index.html` — coquille de l'application.
- `assets/styles.css` — la charte du manuel imprimé.
- `assets/app.js` — écrans, tuteur, activation, administration.
- `content/contenu.json` — le contenu, modifiable.
- `content/contenu.js` — le même contenu, chargé par l'application.
- `content/livres.js` — les textes du domaine public.
- `content/annales.js` — l'index des annales.
- `annales/` — les 50 PDF.
- `outils/cles.html` — le générateur de clés, à ne pas publier.
- `sw.js`, `manifest.webmanifest`, `icons/` — installation et hors ligne.

## Limite connue, à corriger en version 2

La clé d'activation est vérifiée sur le téléphone par une signature calculée avec une phrase secrète inscrite dans `assets/app.js`. C'est ce qui permet de vérifier sans serveur, mais un utilisateur technicien qui lit le code pourrait fabriquer ses propres clés. À 1 000 FCFA le mois, le risque est faible au lancement. La version suivante passera en signature à clé publique : l'application ne contiendra que la clé de vérification, jamais celle qui signe. Le générateur `outils/cles.html` doit rester privé et n'est pas publié.
