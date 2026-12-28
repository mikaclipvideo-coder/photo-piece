// Reconnaissance de pièce, dans un « worker » fermé après chaque réponse pour rendre la mémoire au téléphone.
// Modèle : CLIP ViT-B/32 (OpenAI, licence MIT), partie image seulement, environ 85 Mo gardés après la première fois.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/ort.wasm.min.mjs';
const MODELE = 'https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/6b7c523703ae26e39be4b03774966f8571c7f523/onnx/vision_model_quantized.onnx';
const M = [.48145466, .4578275, .40821073], E = [.26862954, .26130258, .27577711], N = 224 * 224;
ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
const norme = v => { const n = Math.hypot(...v) || 1; return Array.from(v, x => x / n); };

async function telecharger() {
  const r = await fetch(MODELE); if (!r.ok) throw Error('modèle ' + r.status);
  const total = +r.headers.get('content-length') || 89e6, l = r.body.getReader(), bouts = []; let n = 0, vu = 0;
  for (;;) {
    const { done, value } = await l.read(); if (done) break;
    bouts.push(value); n += value.length;
    if (n - vu > 1e6) { vu = n; postMessage({ progres: Math.min(1, n / total) }); }
  }
  return new Uint8Array(await new Blob(bouts).arrayBuffer());
}
onmessage = async ({ data }) => {
  try {
    const [octets, liste] = await Promise.all([telecharger(), fetch('lib/pieces.json').then(r => r.json())]);
    postMessage({ calcul: true });
    const s = await ort.InferenceSession.create(octets, { executionProviders: ['wasm'] });
    let v = null;
    for (const px of data.vues) {      // pixels RGBA 224 x 224
      const a = new Float32Array(3 * N);
      for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) a[c * N + i] = (px[i * 4 + c] / 255 - M[c]) / E[c];
      const e = norme((await s.run({ pixel_values: new ort.Tensor('float32', a, [1, 3, 224, 224]) })).image_embeds.data);
      v = v ? v.map((x, i) => x + e[i]) : e;
    }
    v = norme(v);
    const brut = Int8Array.from(atob(liste.v), c => c.charCodeAt(0)), D = v.length;
    const notes = liste.noms.map((nom, i) => {
      const t = norme(brut.subarray(i * D, (i + 1) * D)); let q = 0;
      for (let j = 0; j < D; j++) q += t[j] * v[j];
      return { nom, q };
    }).sort((a, b) => b.q - a.q);
    postMessage({ noms: notes.slice(0, 5).map(n => n.nom), empreinte: v });
  } catch (e) { postMessage({ erreur: String(e?.message || e) }); }
};
