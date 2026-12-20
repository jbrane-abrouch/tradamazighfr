# Guide de déploiement pas à pas

Ce guide met en ligne le site de collecte **Tasuqqilt** en quatre étapes, sans serveur et gratuitement :

1. un **Google Sheet** reçoit les traductions ;
2. un **Apps Script** relié à ce Sheet sert de petit serveur (réception, anti-spam, statistiques, sauvegarde quotidienne dans Drive) ;
3. le **site statique** est hébergé sur **GitHub Pages** ;
4. vous **testez**, puis vous partagez le lien.

Durée : environ 30 minutes. Il vous faut un compte Google et un compte GitHub.

---

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css`, `app.js` | Le site (aucune dépendance, aucun outil de compilation) |
| `config.js` | **Les seuls réglages à modifier** : URL de l'Apps Script, jeton, contact |
| `data/phrases.json` | 2 000 phrases françaises de Tatoeba, dont 300 marquées « double » |
| `data/mots.json` | 1 346 mots français courants (noms, verbes, adjectifs, adverbes) tirés de Tatoeba, dont 201 marqués « double » |
| `apps-script/Code.gs` | Le script à coller dans Google Apps Script |
| `ATTRIBUTION.md` | Origine et licence des phrases sources |

---

## Étape 1. Créer le Google Sheet

1. Ouvrez <https://sheets.new> avec le compte Google du projet (idéalement un compte dédié au projet plutôt qu'un compte personnel).
2. Renommez le fichier, par exemple **« Collecte amazigh-français »**.
3. Ne créez pas les onglets vous-même : le script s'en charge à l'étape 2.

## Étape 2. Installer l'Apps Script

1. Dans le Sheet : menu **Extensions → Apps Script**.
2. Supprimez le contenu du fichier `Code.gs` affiché, puis collez **tout** le contenu de `apps-script/Code.gs`.
3. **Changez le jeton** en haut du script :
   ```js
   var JETON = "changez-moi-amazigh-2027";
   ```
   Mettez une chaîne de votre choix, par exemple `tasuqqilt-7Kp2xQ`. Notez-la : elle doit être **identique** dans `config.js`.
4. Cliquez sur l'icône **Enregistrer** (disquette).
5. Dans la liste des fonctions en haut, choisissez **`installer`**, puis cliquez sur **Exécuter**.
   - Google demande des autorisations : **Examiner les autorisations → votre compte → Paramètres avancés → Accéder au projet (non sécurisé) → Autoriser**. C'est normal pour un script que vous avez écrit vous-même.
   - Le script crée trois onglets : **Traductions**, **Signalements**, **Rejets**, et un déclencheur qui sauvegarde chaque nuit (vers 3 h) les données en CSV dans le dossier Drive **« Sauvegardes collecte amazigh »**.
6. Publiez le script comme application Web :
   - **Déployer → Nouveau déploiement** ;
   - roue dentée **Sélectionner le type → Application Web** ;
   - **Description** : `collecte v1` ;
   - **Exécuter en tant que** : **Moi** ;
   - **Qui a accès** : **Tout le monde** (indispensable : les contributeurs n'ont pas de compte Google à fournir) ;
   - **Déployer**, puis **copiez l'URL de l'application Web**. Elle ressemble à `https://script.google.com/macros/s/AKfy.../exec`.
7. Vérification rapide : ouvrez cette URL dans votre navigateur. Vous devez voir :
   ```json
   {"ok":true,"service":"collecte amazigh-français"}
   ```

> **Important : après chaque modification de `Code.gs`**, il faut **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**. Sinon l'ancienne version reste en ligne. L'URL ne change pas.

## Étape 3. Configurer le site

Ouvrez `config.js` et remplissez :

```js
APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfy.../exec",  // URL copiée à l'étape 2.6
JETON: "tasuqqilt-7Kp2xQ",                                          // le même que dans Code.gs
CONTACT: "adresse.du.projet@exemple.ma",                             // adresse affichée aux contributeurs
```

`CIBLE_DOUBLE` (3 par défaut) fixe le nombre de traductions visées pour chacune des 300 phrases « doubles ».

## Étape 4. Publier sur GitHub Pages

### Méthode sans ligne de commande

1. Sur <https://github.com/new>, créez un dépôt **public**, par exemple `tasuqqilt` (GitHub Pages gratuit exige un dépôt public).
2. Sur la page du dépôt : **Add file → Upload files**, glissez **tout le contenu** du dossier (`index.html`, `style.css`, `app.js`, `config.js`, les dossiers `data` et `apps-script`, les fichiers `.md`). Cliquez sur **Commit changes**.
   - Vérifiez que `data/phrases.json` est bien dans un dossier `data`.
3. **Settings → Pages** :
   - **Source** : *Deploy from a branch* ;
   - **Branch** : `main`, dossier `/ (root)` → **Save**.
4. Après une à deux minutes, le site est en ligne à l'adresse
   `https://VOTRE-NOM-GITHUB.github.io/tasuqqilt/`.

### Méthode avec Git

```bash
cd site-collecte
git init && git add . && git commit -m "Site de collecte amazigh-français"
git branch -M main
git remote add origin https://github.com/VOTRE-NOM-GITHUB/tasuqqilt.git
git push -u origin main
```
Puis activez Pages comme au point 3 ci-dessus.

## Étape 5. Tester avant de partager

1. Ouvrez le site, acceptez le consentement, remplissez le profil.
2. Envoyez une traduction de test dans chaque sens (**Français → Amazigh** et **Amazigh → Français**).
3. Dans le Sheet, onglet **Traductions** : deux lignes doivent apparaître.
4. Supprimez ces lignes de test.
5. Testez aussi sur téléphone : la plupart des contributeurs viendront de WhatsApp ou Facebook.

Si l'envoi échoue :

| Symptôme | Cause probable |
|---|---|
| « Le site n'est pas encore relié à Google Sheets » | `APPS_SCRIPT_URL` vide ou mal copiée dans `config.js` |
| « Envoi refusé. » | Le jeton de `config.js` ne correspond pas à celui de `Code.gs`, ou le script n'a pas été redéployé en nouvelle version |
| « Échec de l'envoi » | Accès de l'application Web pas réglé sur **Tout le monde**, ou URL `/dev` au lieu de `/exec` |
| Le site s'affiche sans style | Fichiers mal placés dans le dépôt (ils doivent être à la racine) |

---

## Mise à jour : nouvelles tâches et « Mes contributions »

1. **Apps Script** : remplacez tout `Code.gs` par la nouvelle version, enregistrez, exécutez **`installer`**, puis **Déployer → Gérer les déploiements → crayon → Nouvelle version → Déployer**.
   `installer` ajoute l'onglet **Historique** et les colonnes `id_envoi` et `modifie_le`, et donne un `id_envoi` aux lignes déjà présentes pour qu'elles soient modifiables.
2. **GitHub** : remplacez `index.html`, `app.js`, `style.css`, et ajoutez **`data/mots.json`** dans le dossier `data`. Rechargez avec **Ctrl + F5**.

Ce qui change pour le contributeur :
- il choisit d'abord sa variété et son écriture, puis une des **quatre tâches** :
  **Traduire des phrases proposées**, **Traduire des mots**, **Ma phrase française → amazigh**, **Ma phrase amazighe → français** ;
- le bouton **« Mes contributions »** affiche ses 300 derniers envois ; il peut les **modifier** (avec le clavier Tifinagh ou latin) ou les **supprimer** (deux clics). Le texte français des phrases et mots proposés ne se modifie pas.

Dans le Sheet :
- colonne `tache` : `fr2ber` (phrase proposée), `mot`, `fr_libre`, `ber2fr` ;
- une modification remplace le texte et met `statut` à `modifie` ; une suppression met `statut` à `supprime` (la ligne reste, filtrez-la à l'export) ;
- l'ancienne version de chaque envoi modifié ou supprimé est copiée dans l'onglet **Historique**.

Un contributeur anonyme ne voit que les envois faits depuis son navigateur. Avec un compte vérifié, il les voit depuis tous ses appareils.

## Mise à jour : compte facultatif par courriel

Si votre site est déjà en ligne, quatre gestes suffisent :

1. **Apps Script** : remplacez tout le contenu de `Code.gs` par la nouvelle version. Vérifiez la ligne `var JETON = "...";` (elle doit rester identique à `config.js`). Enregistrez.
2. Exécutez de nouveau la fonction **`installer`**. Google demande une **nouvelle autorisation** (« Envoyer des e-mails en votre nom ») : acceptez-la. Le script ajoute les onglets **Comptes** et **Cles** et la colonne `compte_verifie` à l'onglet **Traductions**, sans toucher aux données existantes.
3. **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer.** L'URL ne change pas.
4. **GitHub** : remplacez `index.html`, `app.js`, `style.css` et `config.js` (**Add file → Upload files**, puis **Commit changes**). Rechargez le site avec **Ctrl + F5**.

Le texte de consentement a changé (version `v2-2026-12`) : les visiteurs déjà venus devront le valider de nouveau.

### Comment fonctionne le compte

- Sans compte, le contributeur reçoit un identifiant anonyme, gardé par son navigateur.
- Dans **« Mon profil »**, il peut taper son adresse électronique et cliquer sur **Recevoir un code**. Le script lui envoie un code à 6 chiffres, valable 15 minutes (5 essais au plus, 3 codes par heure et par adresse).
- Une fois le code validé, le compte garde l'identifiant de l'appareil : les traductions déjà faites anonymement sur cet appareil restent liées au compte. Le navigateur reçoit une **clé secrète** et n'a plus rien à taper.
- Sur un autre appareil, le contributeur retape son adresse et reçoit un nouveau code : il retrouve **le même identifiant**.
- Un identifiant lié à un compte ne peut plus être utilisé sans la clé : personne ne peut envoyer de traductions au nom d'un autre contributeur vérifié.
- La colonne `compte_verifie` de l'onglet **Traductions** vaut `oui` pour les envois faits depuis un compte vérifié.

### Données personnelles

- Les adresses électroniques sont seulement dans l'onglet **Comptes**. Il n'est **jamais** sauvegardé en CSV ni publié. Avant de publier le corpus, ne gardez que l'onglet **Traductions**, où il n'y a que l'identifiant.
- L'onglet **Cles** ne contient que des empreintes (hachages) des clés, jamais les clés elles-mêmes.
- Pour supprimer un contributeur : effacez sa ligne dans **Comptes**, ses lignes dans **Cles** et, s'il le demande, ses lignes dans **Traductions**.
- Un compte Gmail gratuit envoie environ **100 courriels par jour** depuis Apps Script. Au-delà, le site invite à continuer sans compte.
- Au Maroc, le traitement d'adresses électroniques relève de la loi 09-08 (CNDP). Renseignez-vous auprès de votre université avant un lancement public.

---

## Ce que fait le site

### Les deux tâches au choix du contributeur

Sur l'écran de profil, chaque contributeur choisit sa tâche, et peut en changer à tout moment avec **« Changer de tâche »** :

- **Français → Amazigh** : le site propose une phrase française de Tatoeba ; le contributeur la traduit. Il peut **passer** une phrase ou la **signaler** (phrase choquante, intraduisible, erronée).
- **Amazigh → Français** : le contributeur écrit une phrase de son propre parler, puis sa traduction française, avec un thème facultatif. Cela produit des phrases amazighes naturelles, que les traductions depuis le français ne donnent pas.

Il choisit aussi sa **variété** (tamazight standard, tachelhit, tamazight du Moyen Atlas, tarifit, kabyle, chaoui, touareg, autre), son **écriture** (Tifinagh ou latin), son **niveau**, et facultativement sa région, un pseudonyme et sa formation.

### Clavier

Un clavier virtuel s'affiche selon l'écriture choisie : les lettres Tifinagh de l'IRCAM, avec ⴳⵯ, ⴽⵯ et le signe de labialisation ⵯ, ou les lettres latines spéciales (ɣ ɛ ḥ ṛ ṣ ṭ ḍ ẓ č ǧ). Ctrl + Entrée envoie la traduction.

### Double traduction et accord entre contributeurs

300 des 2 000 phrases sont marquées `"double": true`. Le site les propose en priorité (environ une phrase sur quatre) jusqu'à ce que chacune ait reçu `CIBLE_DOUBLE` traductions de contributeurs différents. Ensuite, il propose les phrases jamais traduites. Un même navigateur ne reçoit jamais deux fois la même phrase. Ces phrases servent à mesurer l'accord entre traducteurs (chrF ou BLEU entre références) et donnent un jeu de test **multi-références**.

### Protection contre le spam

| Mesure | Où |
|---|---|
| Jeton partagé (bloque les robots génériques, pas un attaquant qui lit le code) | `config.js` + `Code.gs` |
| Champ piège invisible : un robot qui le remplit reçoit « ok » mais rien n'est enregistré | site + script |
| 12 envois par minute et 400 par période de 6 heures par contributeur, 120 par minute au total | `Code.gs` |
| Vérification de l'écriture (Tifinagh ou latin, cohérente avec le profil) | site + script |
| Envois en moins de 2 secondes marqués `a_verifier_rapide` dans la colonne `statut` | `Code.gs` |
| Neutralisation des formules (`=`, `+`, `-`, `@` en début de texte) | `Code.gs` |
| Onglet **Rejets** pour suivre les tentatives refusées | Sheet |

Si un contributeur abuse, filtrez ses lignes par `id_contributeur` et supprimez-les.

### Données enregistrées (onglet Traductions)

`horodatage, id_contributeur, pseudo, tache, variete, ecriture, ecriture_detectee, niveau, region, formation, id_phrase, double, francais, amazigh, theme, remarque, duree_s, consentement, licence, statut, compte_verifie`

Aucun nom ni adresse IP n'est enregistré dans cet onglet. `id_contributeur` est un identifiant aléatoire créé par le navigateur, ou repris par le compte si le contributeur en crée un : le contributeur le voit sur son écran de profil et peut le donner pour demander la suppression de ses données.

### Sauvegarde dans Google Drive

Chaque nuit, le déclencheur crée dans le dossier Drive **« Sauvegardes collecte amazigh »** deux fichiers `Traductions_AAAA-MM-JJ.csv` et `Signalements_AAAA-MM-JJ.csv`. Pour une sauvegarde immédiate, exécutez la fonction `sauvegarderDansDrive` dans l'éditeur Apps Script.

---

## Récupérer les données dans Colab

Dans le Sheet : **Partager → Accès général → Tous les utilisateurs disposant du lien : Lecteur** n'est **pas** recommandé (données des contributeurs). Préférez la lecture authentifiée :

```python
from google.colab import auth
auth.authenticate_user()
import gspread, pandas as pd
from google.auth import default
creds, _ = default()
gc = gspread.authorize(creds)
ws = gc.open("Collecte amazigh-français").worksheet("Traductions")
df = pd.DataFrame(ws.get_all_records())

# Paires prêtes pour l'entraînement
paires = df[~df.statut.isin(["rejete", "supprime"])][["tache", "variete", "ecriture", "francais", "amazigh", "id_phrase", "double"]]
mots = paires[paires.tache == "mot"]          # lexique bilingue
phrases = paires[paires.tache != "mot"]       # corpus parallèle

# Phrases multi-références (accord entre contributeurs)
multi = df[(df.double == "oui")].groupby("id_phrase").filter(lambda g: g.id_contributeur.nunique() >= 2)
print(len(paires), "paires ;", multi.id_phrase.nunique(), "phrases à plusieurs références")
```

Pensez à **dédoublonner** et à faire **relire un échantillon** par votre collègue spécialiste de l'amazigh (colonne `statut` : passez à `valide` ou `rejete`).

---

## Ajouter ou changer les phrases sources

`data/phrases.json` est une liste d'objets :

```json
{"id": "tat-12617282", "fr": "Je me souviens de lui avoir rendu la clé.", "auteur": "LdjuherTaqvaylit", "double": false}
```

- Phrases Tatoeba : gardez l'identifiant `tat-<numéro>` et l'auteur (obligation de la licence CC BY).
- Vos propres phrases : utilisez un préfixe à vous (par exemple `proj-0001`) et mettez votre nom de projet en `auteur`. Pensez alors à adapter la ligne « Source : Tatoeba » dans `app.js` (fonction `suivante`).
- **N'ajoutez jamais de phrases de FLORES+** : elles serviraient ensuite à évaluer les modèles, et le test serait contaminé.

## Avant le lancement public

- [ ] Remplacer l'adresse de contact par une vraie adresse du projet.
- [ ] Faire relire le texte de consentement par votre collègue et, si possible, par le service juridique ou le comité d'éthique de l'université.
- [ ] Traduire l'écran d'accueil en amazigh (Tifinagh et latin) : les contributeurs seront plus nombreux.
- [ ] Faire un essai avec 5 à 10 locuteurs, puis ajuster les consignes.
