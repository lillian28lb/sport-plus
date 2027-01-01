# Sport+

Appli d'entraînement (hand, Hyrox, CrossFit, muscu, endurance).

En ligne : https://lillian28lb.github.io/sport-plus/

## Photos

Photos du dossier img/ : [Unsplash](https://unsplash.com), licence Unsplash (usage libre).

## Analyse des répétitions

`reps.js` et `pose/` : détection du corps sur le téléphone avec [MediaPipe](https://github.com/google-ai-edge/mediapipe) (licence Apache 2.0, voir `pose/LICENSE`). Aucune vidéo n'est envoyée. Tests des calculs : `node tests/reps.test.js`.

## Voix du coach (finishers en vidéo)

`voix/` : 632 phrases générées à l'avance avec la voix de synthèse [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (modèle sous licence OpenRAIL-M, paquet npm `@3sln/donki-lle-voice-multi`). `voix/voix.json` relie chaque phrase à son fichier. Une phrase sans fichier est dite par la voix du téléphone ou remplacée.
