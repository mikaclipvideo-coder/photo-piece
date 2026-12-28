# Aurmikauto Photo

Page à ouvrir sur téléphone : on prend une pièce auto en photo, le décor est remplacé par un fond « AURMIKAUTO » et un texte (ex. « Citroën C3 ») est posé sur le côté.

- Tout se passe dans le téléphone, aucune photo n'est envoyée.
- S'installe sur l'écran d'accueil (PWA).
- Détourage : [@imgly/background-removal](https://github.com/imgly/background-removal-js) 1.7.0 (AGPL-3.0), chargé depuis jsDelivr et staticimgly.com.
- IA de reconnaissance : partie image de CLIP ViT-B/32 (OpenAI, MIT), [version ONNX de Xenova](https://huggingface.co/Xenova/clip-vit-base-patch32), avec onnxruntime-web (MIT). `lib/pieces.json` contient la liste des pièces connues.
- `references.js` devine la pièce d'après la forme de la référence (Bosch, VAG, PSA, Renault, Toyota…).
- Police : Barlow Condensed (SIL Open Font License 1.1).
