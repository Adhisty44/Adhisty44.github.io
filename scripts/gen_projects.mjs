import fs from 'node:fs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATALOG = {
  ml: {
    titles: ['Churn Predictor', 'Gradient Boost Lab', 'Credit Risk Scorer', 'Demand Forecaster', 'Anomaly Guard', 'Feature Store Lite'],
    tags: ['XGBoost', 'Scikit-learn', 'Tabular', 'Optuna', 'SHAP'],
    method: 'Menggunakan pipeline prapemrosesan terstandar, seleksi fitur berbasis SHAP, dan validasi silang berstrata.',
  },
  cv: {
    titles: ['Defect Inspector', 'Pose Tracker', 'Doc Scanner', 'Traffic Counter', 'Leaf Classifier', 'Depth Estimator'],
    tags: ['PyTorch', 'YOLO', 'OpenCV', 'ONNX', 'Segmentation'],
    method: 'Memadukan augmentasi citra adaptif dengan arsitektur deteksi ringan yang diekspor ke ONNX.',
  },
  nlp: {
    titles: ['IndoQA Assistant', 'Sentiment Radar', 'Contract Summarizer', 'Topic Miner', 'NER Pipeline', 'RAG Workspace'],
    tags: ['Transformers', 'RAG', 'Embeddings', 'FastAPI', 'Tokenizers'],
    method: 'Menggabungkan pencarian vektor hibrida dengan model bahasa terkuantisasi untuk latensi rendah.',
  },
  data: {
    titles: ['Cohort Explorer', 'Energy Telemetry', 'Retail Funnel', 'A/B Test Engine', 'Geo Heatmap', 'Metric Warehouse'],
    tags: ['DuckDB', 'Pandas', 'SQL', 'Visualization', 'Forecasting'],
    method: 'Menjalankan agregasi kolumnar di DuckDB serta uji signifikansi statistik otomatis.',
  },
  sys: {
    titles: ['Log Sentinel', 'Packet Watcher', 'Container Hardener', 'ZeroTrust Proxy', 'Daemon Monitor', 'Vault CLI'],
    tags: ['Linux', 'Rust', 'eBPF', 'Docker', 'Security'],
    method: 'Menerapkan pemantauan tingkat kernel yang hemat memori dengan aturan kebijakan deklaratif.',
  },
  web: {
    titles: ['Isometric Room', 'Canvas Studio', 'Markdown Garden', 'Audio Lo-Fi Pad', 'Task Sprint Board', 'Shader Sandbox'],
    tags: ['JavaScript', 'Three.js', 'Vite', 'GSAP', 'WebGL'],
    method: 'Dibangun dengan modul ES murni, rendering kanvas responsif, dan animasi berbasis timeline.',
  },
};

const rnd = mulberry32(202604);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const projects = [];

for (const [domain, cfg] of Object.entries(CATALOG)) {
  const count = 10 + Math.floor(rnd() * 6);
  for (let i = 1; i <= count; i++) {
    const base = cfg.titles[(i - 1) % cfg.titles.length];
    const ver = Math.floor((i - 1) / cfg.titles.length) + 1;
    const title = `${base} v${ver}`;
    const year = 2021 + Math.floor(rnd() * 5);
    const acc = (86 + rnd() * 11).toFixed(1);
    const f1 = (0.82 + rnd() * 0.14).toFixed(2);
    const lat = Math.floor(12 + rnd() * 45);
    const t1 = pick(cfg.tags);
    let t2 = pick(cfg.tags);
    if (t2 === t1) t2 = cfg.tags[(cfg.tags.indexOf(t1) + 1) % cfg.tags.length];

    projects.push({
      id: `${domain}-${i}`,
      title,
      year,
      domain,
      summary: `Prototipe ${title} untuk mengeksplorasi alur kerja ${domain.toUpperCase()} yang cepat dan terukur.`,
      method: cfg.method,
      metrics: [
        { label: 'Accuracy', value: `${acc}%` },
        { label: 'F1 Score', value: f1 },
        { label: 'Latency', value: `${lat} ms` },
      ],
      links: { repo: '#', demo: '#' },
      tags: [t1, t2],
    });
  }
}

const outUrl = new URL('../src/data/projects.json', import.meta.url);
fs.writeFileSync(outUrl, JSON.stringify(projects, null, 2));
console.log(`Generated ${projects.length} projects -> ${outUrl.pathname}`);
