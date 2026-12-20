# Origine des phrases sources

Les 2 000 phrases françaises de `data/phrases.json` viennent de **Tatoeba** (<https://tatoeba.org>), export du 20 décembre 2026, sous licence **Creative Commons Attribution 2.0 France (CC BY 2.0 FR)**.

Chaque phrase garde son identifiant Tatoeba (`tat-<numéro>`, page : `https://tatoeba.org/fr/sentences/show/<numéro>`) et le nom d'utilisateur de son auteur (champ `auteur`). Le site affiche ces deux informations sous chaque phrase.

Sélection : phrases de 3 à 12 mots et de 80 caractères au plus, sans chiffres ni symboles, dédoublonnées, tirées au hasard (graine 2026). 300 d'entre elles, tirées au hasard (graine 7), sont marquées pour la double traduction.

## Mots

Les 1 346 mots de `data/mots.json` sont les noms, verbes, adjectifs et adverbes les plus fréquents dans 120 000 phrases françaises de Tatoeba, ramenés à leur forme de dictionnaire avec spaCy (`fr_core_news_sm`), puis relus pour retirer les erreurs évidentes. 15 % d'entre eux, tirés au hasard (graine 8), sont marqués pour la double traduction.

Les traductions recueillies par le site sont publiées sous licence **CC BY 4.0**.
