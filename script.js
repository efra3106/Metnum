/* ===================================================
   UTILITIES
=================================================== */
let chartInstance;
let fungsiModel = null;
let iterLog = [];
let bisectionMode = 'findX'; // 'findX' or 'findY'
let dataXs = [], dataYs = []; // stored after proses()

function updateModeButtons() {
  const lxLabel = currentLabelX || 'x';
  const lyLabel = currentLabelY || 'y';
  const btnX = document.getElementById('modeBtnX');
  const btnY = document.getElementById('modeBtnY');
  btnX.innerHTML = `🎯 Cari <strong>${lxLabel}</strong> dari target ${lyLabel}`;
  btnY.innerHTML = `📐 Cari <strong>${lyLabel}</strong> dari ${lxLabel} tertentu`;
}

function setMode(mode) {
  bisectionMode = mode;
  const btnX = document.getElementById('modeBtnX');
  const btnY = document.getElementById('modeBtnY');
  const lbl  = document.getElementById('targetLabel');
  const inp  = document.getElementById('target');
  const info = document.getElementById('autoRangeText');
  const lxLabel = currentLabelX || 'x';
  const lyLabel = currentLabelY || 'y';

  updateModeButtons();

  if (mode === 'findX') {
    btnX.classList.add('active');
    btnY.classList.remove('active');
    lbl.textContent = `Target ${lyLabel}`;
    inp.placeholder = `Nilai ${lyLabel}...`;
    info.textContent = dataXs.length
      ? `Batas bracket [A,B] ditentukan otomatis dari model`
      : `Batas ditentukan otomatis setelah Proses`;
  } else {
    btnY.classList.add('active');
    btnX.classList.remove('active');
    lbl.textContent = `Target ${lxLabel}`;
    inp.placeholder = `Nilai ${lxLabel}...`;
    info.textContent = dataXs.length
      ? `Nilai ${lyLabel} dihitung langsung dari model`
      : `Batas ditentukan otomatis setelah Proses`;
  }
  document.getElementById('hasilBisec').classList.remove('show');
  document.getElementById('target').value = '';
}

/*
  findBestBracket(g, xmin, xmax, nScan)
  Memindai rentang [xmin, xmax] dengan nScan titik untuk mencari
  pasangan [A, B] terbaik di mana g(A)*g(B) < 0.
  Jika tidak ditemukan, memperluas rentang ke ±50% lalu ±200%.
  Mengembalikan {A, B} atau null jika gagal.
*/
function findBestBracket(g, xmin, xmax, nScan = 200) {
  const tryRange = (lo, hi) => {
    const step = (hi - lo) / nScan;
    let bestA = null, bestB = null, bestSpan = Infinity;
    let prev = lo;
    let gPrev = g(lo);
    for (let i = 1; i <= nScan; i++) {
      const cur = lo + i * step;
      const gCur = g(cur);
      if (isFinite(gPrev) && isFinite(gCur) && gPrev * gCur < 0) {
        const span = cur - prev;
        if (span < bestSpan) { bestSpan = span; bestA = prev; bestB = cur; }
      }
      prev = cur;
      gPrev = gCur;
    }
    return bestA !== null ? { A: bestA, B: bestB } : null;
  };

  // Pertama: dalam rentang data
  let result = tryRange(xmin, xmax);
  if (result) return result;

  // Kedua: perluas ±50% dari rentang
  const span = xmax - xmin;
  result = tryRange(xmin - span * 0.5, xmax + span * 0.5);
  if (result) return result;

  // Ketiga: perluas ±200%
  result = tryRange(xmin - span * 2, xmax + span * 2);
  return result; // null jika benar-benar tidak ada
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

/* ===================================================
   SAMPLE DATASETS
=================================================== */
const SAMPLES = {
  data1: {
    label: 'Data 1 — Pertumbuhan Tinggi Tanaman',
    labelX: 'Hari ke-', labelY: 'Tinggi (cm)',
    model: 'linear',
    hint: 'Model Linear cocok karena pertumbuhan relatif konstan tiap hari.',
    data: `1,2\n2,3.5\n3,5\n4,6.8\n5,8.5\n6,10\n7,11.5\n8,13\n9,14.2\n10,15.3\n11,16.2\n12,17\n13,17.7\n14,18.3\n15,18.8\n16,19.2\n17,19.5\n18,19.7\n19,19.9\n20,20`
  },
  data2: {
    label: 'Data 2 — Jumlah Kendaraan vs Waktu',
    labelX: 'Jam ke-', labelY: 'Jumlah Kendaraan',
    model: 'poly5',
    hint: 'Model Polinomial 5 cocok karena ada pola bimodal (2 puncak: jam 8 pagi & jam 17 sore).',
    data: `1,20\n2,15\n3,10\n4,12\n5,25\n6,60\n7,120\n8,180\n9,150\n10,100\n11,80\n12,90\n13,110\n14,130\n15,160\n16,200\n17,220\n18,180\n19,140\n20,90`
  },
  data3: {
    label: 'Data 3 — Pendinginan Kopi',
    labelX: 'Waktu (menit)', labelY: 'Suhu (°C)',
    model: 'expDecay',
    hint: 'Model Eksponensial Peluruhan cocok karena suhu turun melambat (Hukum Newton).',
    data: `1,90\n2,85\n3,80\n4,75\n5,70\n6,66\n7,62\n8,58\n9,55\n10,52\n11,49\n12,47\n13,45\n14,43\n15,41\n16,39\n17,38\n18,37\n19,36\n20,35`
  },
  data4: {
    label: 'Data 4 — Penyebaran Informasi',
    labelX: 'Hari ke-', labelY: 'Jumlah Orang',
    model: 'expGrow',
    hint: 'Model Eksponensial Pertumbuhan cocok pada fase awal penyebaran yang cepat.',
    data: `1,2\n2,5\n3,10\n4,18\n5,30\n6,50\n7,80\n8,120\n9,170\n10,230\n11,300\n12,380\n13,450\n14,520\n15,580\n16,630\n17,670\n18,700\n19,720\n20,730`
  },
  data5: {
    label: 'Data 5 — Biaya Perawatan Kendaraan',
    labelX: 'Usia (tahun)', labelY: 'Biaya (ribu Rp)',
    model: 'poly',
    hint: 'Model Polinomial 2 cocok karena biaya naik semakin cepat seiring usia kendaraan.',
    data: `1,50\n2,55\n3,63\n4,75\n5,90\n6,110\n7,135\n8,165\n9,200\n10,240\n11,285\n12,335\n13,390\n14,450\n15,515\n16,585\n17,660\n18,740\n19,825\n20,915`
  },
  data6: {
    label: 'Data 6 — Pertumbuhan Pengguna Aplikasi',
    labelX: 'Hari ke-', labelY: 'Pengguna (ribu)',
    model: 'expGrow',
    hint: 'Model Eksponensial Pertumbuhan cocok karena jumlah pengguna berlipat ganda tiap hari.',
    data: `1,10\n2,12\n3,15\n4,19\n5,24\n6,30\n7,38\n8,48\n9,60\n10,75\n11,95\n12,120\n13,150\n14,190\n15,240\n16,300\n17,380\n18,480\n19,600\n20,750`
  }
};

const MODEL_LABELS = {
  linear: 'Linear', poly5: 'Polinomial 5',
  poly: 'Polinomial 2',
  expGrow: 'Exp. Tumbuh',
  expDecay: 'Exp. Luruh'
};

// Global current labels (auto-updated)
let currentLabelX = 'x';
let currentLabelY = 'y';

function applyColumnLabels(lx, ly) {
  currentLabelX = lx || 'x';
  currentLabelY = ly || 'y';
  document.getElementById('thX').textContent = currentLabelX;
  document.getElementById('thY').textContent = currentLabelY;
  document.getElementById('autoLabelX').textContent = currentLabelX;
  document.getElementById('autoLabelY').textContent = currentLabelY;
  document.getElementById('colLabelsAuto').style.display = 'flex';
  updateModeButtons();
  setMode(bisectionMode);
}

function loadSample(key) {
  const s = SAMPLES[key];
  if (!s) return;

  // Parse sample data string into rows
  const lines = s.data.replace(/\\n/g, '\n').split('\n').filter(l => l.trim());
  clearRows();
  for (const line of lines) {
    const [xv, yv] = line.split(',');
    addRow(xv ? xv.trim() : '', yv ? yv.trim() : '');
  }

  // Set model radio
  const radio = document.querySelector(`input[name="model"][value="${s.model}"]`);
  if (radio) radio.checked = true;

  // Auto-apply column labels from sample metadata
  applyColumnLabels(s.labelX, s.labelY);

  // Highlight active button
  document.querySelectorAll('.sample-btn').forEach(b => b.classList.remove('active'));
  event.currentTarget.classList.add('active');

  // Show hint box
  let hintBox = document.getElementById('sampleHint');
  if (!hintBox) {
    hintBox = document.createElement('div');
    hintBox.id = 'sampleHint';
    hintBox.className = 'sample-hint-box';
    document.querySelector('.sample-section').appendChild(hintBox);
  }
  hintBox.innerHTML = `<span class="hint-label">${s.label}</span><span class="hint-text">💡 ${s.hint}</span>`;
  hintBox.classList.add('show');

  showToast(`✓ Dataset dimuat — label: ${s.labelX} / ${s.labelY}`);

  document.getElementById('dataTable').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ===================================================
   PARSE DATA
=================================================== */
/* ===================================================
   TABLE INPUT MANAGEMENT
=================================================== */
let rowCount = 0;

function addRow(xVal='', yVal='') {
  rowCount++;
  const tbody = document.getElementById('dataBody');
  const tr = document.createElement('tr');
  tr.id = `row-${rowCount}`;
  tr.innerHTML = `
    <td class="td-no">${tbody.rows.length + 1}</td>
    <td><input class="cell-input" type="number" step="any" placeholder="0" value="${xVal}" oninput="updateCount()"></td>
    <td><input class="cell-input" type="number" step="any" placeholder="0" value="${yVal}" oninput="updateCount()"></td>
    <td><button class="btn-del-row" onclick="deleteRow('row-${rowCount}')">×</button></td>`;
  tbody.appendChild(tr);
  updateCount();
  updateRowNumbers();
}

function deleteRow(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
  updateRowNumbers();
  updateCount();
}

function clearRows() {
  document.getElementById('dataBody').innerHTML = '';
  rowCount = 0;
  updateCount();
}

function updateRowNumbers() {
  const rows = document.getElementById('dataBody').querySelectorAll('tr');
  rows.forEach((r, i) => { r.querySelector('.td-no').textContent = i + 1; });
}

function updateCount() {
  const { xs } = parseData();
  const n = xs.length;
  const badge = document.getElementById('dataCount');
  badge.textContent = n + ' data';
  badge.className = 'data-count-badge' + (n >= 15 ? ' ok' : ' warn');
  const hint = document.getElementById('minHint');
  hint.textContent = n >= 15 ? '✓ Data cukup' : `Butuh ${15 - n} baris lagi`;
  hint.className = n >= 15 ? 'min-ok' : 'min-warn';
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  // Pre-fill 15 empty rows
  for (let i = 0; i < 15; i++) addRow();
});

function parseData() {
  const rows = document.getElementById('dataBody').querySelectorAll('tr');
  const xs = [], ys = [];
  rows.forEach(row => {
    const inputs = row.querySelectorAll('input');
    if (inputs.length < 2) return;
    const x = parseFloat(inputs[0].value);
    const y = parseFloat(inputs[1].value);
    if (!isNaN(x) && !isNaN(y)) { xs.push(x); ys.push(y); }
  });
  return { xs, ys };
}

/* ===================================================
   GAUSS ELIMINATION — solver NxN
=================================================== */
function gaussElim(A, B) {
  const n = A.length;
  // deep copy
  A = A.map(r => [...r]);
  B = [...B];

  for (let i = 0; i < n; i++) {
    // partial pivot
    let max = i;
    for (let j = i+1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[max][i])) max = j;
    [A[i], A[max]] = [A[max], A[i]];
    [B[i], B[max]] = [B[max], B[i]];

    for (let j = i+1; j < n; j++) {
      const r = A[j][i] / A[i][i];
      for (let k = i; k < n; k++) A[j][k] -= r * A[i][k];
      B[j] -= r * B[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n-1; i >= 0; i--) {
    let s = B[i];
    for (let j = i+1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}

/* ===================================================
   POLYNOMIAL REGRESSION — any degree
   Returns coefficients [a0, a1, ..., ad] for y = a0 + a1*x + a2*x² + ...
=================================================== */
function regresiPolyN(xs, ys, deg) {
  const n = xs.length;
  const d = deg + 1; // number of coefficients

  // Build Vandermonde normal equations: A * c = B
  // A[i][j] = sum(x^(i+j)), B[i] = sum(y * x^i)
  const A = Array.from({length: d}, () => new Array(d).fill(0));
  const B = new Array(d).fill(0);

  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      A[i][j] = xs.reduce((s, x) => s + Math.pow(x, i+j), 0);
    }
    B[i] = xs.reduce((s, x, k) => s + ys[k] * Math.pow(x, i), 0);
  }

  const coeffs = gaussElim(A, B); // [a0, a1, a2, ...]
  const f = x => coeffs.reduce((s, c, i) => s + c * Math.pow(x, i), 0);
  return { coeffs, f };
}

/* ===================================================
   REGRESI LINEAR  y = ax + b
=================================================== */
function regresiLinear(xs, ys) {
  const { coeffs, f } = regresiPolyN(xs, ys, 1);
  const [b, a] = coeffs; // a0=b, a1=a
  return { a, b, f };
}

/* ===================================================
   REGRESI POLINOMIAL DERAJAT 2  y = ax² + bx + c
=================================================== */
function regresiPoly(xs, ys) {
  const { coeffs, f } = regresiPolyN(xs, ys, 2);
  const [c, b, a] = coeffs;
  return { a, b, c, f };
}

/* ===================================================
   REGRESI POLINOMIAL DERAJAT 3 & 4
=================================================== */
function regresiPoly3(xs, ys) {
  const { coeffs, f } = regresiPolyN(xs, ys, 3);
  return { coeffs, f };
}

function regresiPoly4(xs, ys) {
  const { coeffs, f } = regresiPolyN(xs, ys, 4);
  return { coeffs, f };
}

function regresiPoly5(xs, ys) {
  const { coeffs, f } = regresiPolyN(xs, ys, 5);
  return { coeffs, f };
}

/* ===================================================
   REGRESI EKSPONENSIAL
   ExpGrow:  y = A * e^(+|k|*x)   — slope harus positif
   ExpDecay: y = A * e^(-|k|*x)   — slope harus negatif
=================================================== */
function fitExpBase(xs, ys) {
  // Log-linearize: ln(y) = ln(A) + k*x
  const validIdx = ys.reduce((acc, y, i) => { if (y > 0) acc.push(i); return acc; }, []);
  const xf = validIdx.map(i => xs[i]);
  const Yf = validIdx.map(i => Math.log(ys[i]));
  // Direct least-squares on linearized
  const n = xf.length;
  let Sx=0, SY=0, SxY=0, Sxx=0;
  for (let i=0;i<n;i++) { Sx+=xf[i]; SY+=Yf[i]; SxY+=xf[i]*Yf[i]; Sxx+=xf[i]*xf[i]; }
  const slope = (n*SxY - Sx*SY) / (n*Sxx - Sx*Sx);
  const intercept = (SY - slope*Sx) / n;
  return { slope, A: Math.exp(intercept) };
}

function regresiExpGrow(xs, ys) {
  const { slope, A } = fitExpBase(xs, ys);
  // For growth, k must be positive. Use slope directly.
  const k = slope; // can be pos or neg, model decides
  return { A, k, f: x => A * Math.exp(k * x) };
}

function regresiExpDecay(xs, ys) {
  const { slope, A } = fitExpBase(xs, ys);
  // For decay model: y = A*e^(-k*x), so k = -slope
  // If data truly decays, slope < 0, so k = -slope > 0
  const k = -slope;
  return { A, k, f: x => A * Math.exp(-k * x) };
}

/* ===================================================
   R² — coefficient of determination
=================================================== */
function rSquared(xs, ys, f) {
  const yMean = ys.reduce((s,y) => s+y, 0) / ys.length;
  const ssTot = ys.reduce((s,y) => s + (y-yMean)**2, 0);
  const ssRes = xs.reduce((s,x,i) => s + (ys[i]-f(x))**2, 0);
  return 1 - ssRes/ssTot;
}

/* ===================================================
   AUTO-SELECT best model by R²
=================================================== */
function autoBestModel(xs, ys) {
  const candidates = [
    { key:'linear',   label:'Linear',        run: () => regresiLinear(xs,ys)   },
    { key:'poly',     label:'Polinomial 2',   run: () => regresiPoly(xs,ys)    },
    { key:'poly3',    label:'Polinomial 3',   run: () => regresiPoly3(xs,ys)   },
    { key:'poly4',    label:'Polinomial 4',   run: () => regresiPoly4(xs,ys)   },
    { key:'poly5',    label:'Polinomial 5',   run: () => regresiPoly5(xs,ys)   },
    { key:'expGrow',  label:'Exp. Tumbuh',    run: () => regresiExpGrow(xs,ys)  },
    { key:'expDecay', label:'Exp. Luruh',     run: () => regresiExpDecay(xs,ys) },
  ];

  let best = null, bestR2 = -Infinity;
  for (const c of candidates) {
    try {
      const res = c.run();
      const r2 = rSquared(xs, ys, res.f);
      if (isFinite(r2) && r2 > bestR2) { bestR2 = r2; best = { ...c, res, r2 }; }
    } catch(e) {}
  }
  return best;
}

/* ===================================================
   FORMAT FORMULA STRING
=================================================== */
function formatFormula(model, result) {
  if (model === 'linear')   return `y = ${result.a.toFixed(6)} x + ${result.b.toFixed(6)}`;
  if (model === 'poly')     return `y = ${result.a.toFixed(6)} x² + ${result.b.toFixed(6)} x + ${result.c.toFixed(6)}`;
  if (model === 'poly3') {
    const [d,c,b,a] = result.coeffs;
    return `y = ${a.toFixed(4)} x³ + ${b.toFixed(4)} x² + ${c.toFixed(4)} x + ${d.toFixed(4)}`;
  }
  if (model === 'poly4') {
    const [e,d,c,b,a] = result.coeffs;
    return `y = ${a.toFixed(4)} x⁴ ${sign(b)} x³ ${sign(c)} x² ${sign(d)} x ${sign(e)}`;
  }
  if (model === 'poly5') {
    const [f0,e,d,c,b,a] = result.coeffs;
    return `y = ${a.toFixed(4)} x⁵ ${sign(b)} x⁴ ${sign(c)} x³ ${sign(d)} x² ${sign(e)} x ${sign(f0)}`;
  }
  if (model === 'expGrow')  return `y = ${result.A.toFixed(6)} · e^(${result.k.toFixed(6)} x)`;
  if (model === 'expDecay') return `y = ${result.A.toFixed(6)} · e^(-${result.k.toFixed(6)} x)`;
  return '';
}

/* ===================================================
   PLOT GRAFIK
=================================================== */
const MODEL_LABELS_PLOT = {
  linear: 'Linear', poly: 'Polinomial 2', poly3: 'Polinomial 3',
  poly4: 'Polinomial 4', poly5: 'Polinomial 5', expGrow: 'Exp. Pertumbuhan', expDecay: 'Exp. Peluruhan', auto: 'Auto'
};

function plot(xs, ys, f, modelKey) {
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const yAll = ys.concat(xs.map(x => f(x)).filter(v => isFinite(v)));
  const ymin = Math.min(...yAll), ymax = Math.max(...yAll);
  const yRange = ymax - ymin || 1;
  // clamp curve to ±20% beyond data range to avoid blow-up
  const yclamp = (v) => Math.max(ymin - yRange*0.3, Math.min(ymax + yRange*0.3, v));

  const step = (xmax - xmin) / 400;
  const curveData = [];
  for (let x = xmin; x <= xmax + 1e-9; x += step) {
    const y = f(x);
    if (isFinite(y)) curveData.push({ x: parseFloat(x.toFixed(5)), y: parseFloat(yclamp(y).toFixed(5)) });
  }

  const scatterData = xs.map((x, i) => ({ x, y: ys[i] }));
  const modelLabel = MODEL_LABELS_PLOT[modelKey] || 'Model';
  const r2 = rSquared(xs, ys, f);

  if (chartInstance) chartInstance.destroy();

  const ctx = document.getElementById('chart').getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: `Model ${modelLabel} (R²=${r2.toFixed(4)})`,
          data: curveData,
          type: 'line',
          borderColor: '#4fffb0',
          borderWidth: 2.5,
          pointRadius: 0,
          fill: false,
          tension: 0,
          order: 2
        },
        {
          label: 'Data Asli',
          data: scatterData,
          backgroundColor: '#ff4fa0',
          pointRadius: 6,
          pointHoverRadius: 8,
          borderColor: '#fff',
          borderWidth: 1,
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      animation: { duration: 500 },
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: {
          labels: {
            color: '#e8eaf2',
            font: { family: 'Space Mono', size: 11 },
            boxWidth: 16,
            padding: 16
          }
        },
        tooltip: {
          backgroundColor: '#1e2230',
          borderColor: '#2a2f42',
          borderWidth: 1,
          titleColor: '#4fffb0',
          bodyColor: '#e8eaf2',
          bodyFont: { family: 'Space Mono', size: 11 },
          titleFont: { family: 'Space Mono', size: 11 },
          callbacks: {
            label: ctx => ` (${currentLabelX||'x'}=${ctx.parsed.x.toFixed(3)}, ${currentLabelY||'y'}=${ctx.parsed.y.toFixed(3)})`
          }
        }
      },
      scales: {
        x: {
          type: 'linear',
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#6b7394', font: { family: 'Space Mono', size: 10 } },
          title: { display: true, text: currentLabelX || 'x', color: '#6b7394', font: { family: 'Space Mono', size: 11 } }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#6b7394', font: { family: 'Space Mono', size: 10 } },
          title: { display: true, text: currentLabelY || 'y', color: '#6b7394', font: { family: 'Space Mono', size: 11 } }
        }
      }
    }
  });
}

/* ===================================================
   PROSES
=================================================== */
function runModel(model, xs, ys) {
  switch(model) {
    case 'linear':   return { result: regresiLinear(xs,ys),   model };
    case 'poly':     return { result: regresiPoly(xs,ys),     model };
    case 'poly3':    return { result: regresiPoly3(xs,ys),    model };
    case 'poly4':    return { result: regresiPoly4(xs,ys),    model };
    case 'poly5':    return { result: regresiPoly5(xs,ys),    model };
    case 'expGrow':  return { result: regresiExpGrow(xs,ys),  model };
    case 'expDecay': return { result: regresiExpDecay(xs,ys), model };
    case 'auto': {
      const best = autoBestModel(xs, ys);
      showToast(`🤖 Auto: model terbaik = ${best.label} (R²=${best.r2.toFixed(4)})`);
      return { result: best.res, model: best.key, r2: best.r2 };
    }
  }
}

function buildFormula(model, result) {
  const sign = (v) => v >= 0 ? '+ ' + Math.abs(v).toFixed(4) : '- ' + Math.abs(v).toFixed(4);
  const fmt6 = (v) => v >= 0 ? v.toFixed(6) : '-' + Math.abs(v).toFixed(6);
  if (model === 'linear') {
    return 'y = ' + fmt6(result.a) + ' x ' + sign(result.b);
  }
  if (model === 'poly') {
    return 'y = ' + fmt6(result.a) + ' x\u00B2 ' + sign(result.b) + ' x ' + sign(result.c);
  }
  if (model === 'poly3') {
    const c = result.coeffs; // [a0, a1, a2, a3]
    return 'y = ' + fmt6(c[3]) + ' x\u00B3 ' + sign(c[2]) + ' x\u00B2 ' + sign(c[1]) + ' x ' + sign(c[0]);
  }
  if (model === 'poly4') {
    const c = result.coeffs; // [a0, a1, a2, a3, a4]
    return 'y = ' + fmt6(c[4]) + ' x\u2074 ' + sign(c[3]) + ' x\u00B3 ' + sign(c[2]) + ' x\u00B2 ' + sign(c[1]) + ' x ' + sign(c[0]);
  }
  if (model === 'poly5') {
    const c = result.coeffs; // [a0, a1, a2, a3, a4, a5]
    return 'y = ' + fmt6(c[5]) + ' x\u2075 ' + sign(c[4]) + ' x\u2074 ' + sign(c[3]) + ' x\u00B3 ' + sign(c[2]) + ' x\u00B2 ' + sign(c[1]) + ' x ' + sign(c[0]);
  }
  if (model === 'expGrow')  return 'y = ' + result.A.toFixed(6) + ' \u00B7 e^(' + result.k.toFixed(6) + ' \u00B7 x)';
  if (model === 'expDecay') return 'y = ' + result.A.toFixed(6) + ' \u00B7 e^(-' + result.k.toFixed(6) + ' \u00B7 x)';
  return '';
}

function proses() {
  const { xs, ys } = parseData();
  if (xs.length < 15) {
    showToast('⚠ Minimal 15 baris data diperlukan!');
    return;
  }

  const modelKey = document.querySelector('input[name="model"]:checked').value;
  const { result, model, r2 } = runModel(modelKey, xs, ys);

  const r2Val = r2 ?? rSquared(xs, ys, result.f);
  const formula = buildFormula(model, result);
  const rumusEl = document.getElementById('rumus');
  rumusEl.textContent = formula + `   |   R² = ${r2Val.toFixed(6)}`;
  rumusEl.classList.add('show');

  fungsiModel = result.f;
  dataXs = xs;
  dataYs = ys;

  // Reset bisection
  document.getElementById('hasilBisec').classList.remove('show');
  document.getElementById('iterToggle').style.display = 'none';
  document.getElementById('iterTable').classList.remove('show');
  iterLog = [];

  // Update auto range info text (smart, no hardcoded values)
  const lyLabel = currentLabelY || 'y';
  const lxLabel = currentLabelX || 'x';
  if (bisectionMode === 'findX') {
    document.getElementById('autoRangeText').textContent =
      `Bracket [A,B] terbaik dicari otomatis dari model saat Hitung`;
  } else {
    document.getElementById('autoRangeText').textContent =
      `Nilai ${lyLabel} dihitung langsung: ${lyLabel} = f(target ${lxLabel})`;
  }

  plot(xs, ys, result.f, model);
}

/* ===================================================
   BISECTION METHOD — 10 iterasi
   Mode findX: g(x)=f(x)-targetY=0, bracket dicari otomatis via findBestBracket
   Mode findY: y = f(targetX) dihitung langsung, iterasi bisection pada x→targetX
=================================================== */
function bisection() {
  if (!fungsiModel) { showToast('⚠ Proses model terlebih dahulu!'); return; }

  const targetVal = parseFloat(document.getElementById('target').value);
  const tol = parseFloat(document.getElementById('toleransi').value) || 1e-5;
  const lxLabel = currentLabelX || 'x';
  const lyLabel = currentLabelY || 'y';

  if (isNaN(targetVal)) {
    showToast(`⚠ Masukkan nilai target ${bisectionMode === 'findX' ? lyLabel : lxLabel}!`);
    return;
  }
  if (!dataXs.length) { showToast('⚠ Proses model terlebih dahulu!'); return; }

  const xmin = Math.min(...dataXs);
  const xmax = Math.max(...dataXs);

  let A, B, g;

  if (bisectionMode === 'findX') {
    g = x => fungsiModel(x) - targetVal;
    const bracket = findBestBracket(g, xmin, xmax);
    if (!bracket) {
      showToast(`⚠ Tidak ada solusi ${lxLabel} untuk target ${lyLabel} = ${targetVal}. Nilai mungkin di luar jangkauan model.`);
      return;
    }
    A = bracket.A;
    B = bracket.B;
    document.getElementById('autoRangeText').textContent =
      `✓ Bracket terbaik ditemukan otomatis: A = ${A.toFixed(4)}, B = ${B.toFixed(4)}`;
  } else {
    g = x => x - targetVal;
    const bracket = findBestBracket(g, xmin, xmax);
    A = bracket ? bracket.A : xmin;
    B = bracket ? bracket.B : xmax;
    document.getElementById('autoRangeText').textContent =
      `${lyLabel} = f(${lxLabel} = ${targetVal}) dihitung langsung dari model`;
  }

  iterLog = [];
  let C, prevC = null;
  const MAX_ITER = 15;

  for (let i = 0; i < MAX_ITER; i++) {
    C = (A + B) / 2;
    const fA = g(A), fB = g(B), fC = g(C);
    const errAbs = prevC !== null ? Math.abs(C - prevC) : null;
    const errRel = (prevC !== null && C !== 0) ? Math.abs(C - prevC) / Math.abs(C) : null;
    iterLog.push({ iter: i + 1, A, B, C, fA, fB, fC, errAbs, errRel });
    prevC = C;
    if (fA * fC < 0) B = C; else A = C;
  }

  if (bisectionMode === 'findX') {
    const xResult = C;
    const yApprox = fungsiModel(xResult);
    document.getElementById('nilaiX').innerHTML =
      `${lxLabel} <span>≈</span> ${xResult.toFixed(9)}`;
    document.getElementById('verifyText').textContent =
      `Verifikasi: f(${xResult.toFixed(6)}) = ${yApprox.toFixed(6)}  (target ${lyLabel}: ${targetVal})  |  Error Absolut akhir: ${iterLog[iterLog.length-1].errAbs?.toFixed(9) ?? '-'}`;
  } else {
    const yResult = fungsiModel(targetVal);
    document.getElementById('nilaiX').innerHTML =
      `${lyLabel} <span>≈</span> ${yResult.toFixed(9)}`;
    document.getElementById('verifyText').textContent =
      `Verifikasi: f(${lxLabel}=${targetVal.toFixed(6)}) = ${yResult.toFixed(6)}  |  Error Absolut akhir: ${iterLog[iterLog.length-1].errAbs?.toFixed(9) ?? '-'}`;
  }

  document.getElementById('hasilBisec').classList.add('show');

  const toggle = document.getElementById('iterToggle');
  toggle.style.display = 'inline-block';
  toggle.textContent = 'Sembunyikan tabel iterasi ↑';

  const wrap = document.getElementById('iterTable');
  wrap.classList.add('show');

  const fmt = (v, dec=9) => v === null ? '—' : Number(v).toFixed(dec);
  const fmtSci = (v) => v === null ? '—' : v.toExponential(6);
  const modeLabel = bisectionMode === 'findX'
    ? `Cari ${lxLabel} dari target ${lyLabel} = ${targetVal}`
    : `Cari ${lyLabel} dari target ${lxLabel} = ${targetVal}`;

  wrap.innerHTML = `
    <div class="iter-title">Tabel Iterasi Bisection (10 iterasi) — ${modeLabel}</div>
    <table>
      <thead>
        <tr>
          <th>Iterasi</th>
          <th>A</th>
          <th>B</th>
          <th>C</th>
          <th>F(A)</th>
          <th>F(B)</th>
          <th>F(C)</th>
          <th>Error Absolut</th>
          <th>Error Relatif</th>
        </tr>
      </thead>
      <tbody>
        ${iterLog.map((r, idx) => `
          <tr class="${idx % 2 === 0 ? 'row-even' : 'row-odd'}">
            <td class="col-iter">${r.iter}</td>
            <td>${fmt(r.A)}</td>
            <td>${fmt(r.B)}</td>
            <td class="col-c">${fmt(r.C)}</td>
            <td class="${r.fA < 0 ? 'val-neg' : 'val-pos'}">${fmt(r.fA, 6)}</td>
            <td class="${r.fB < 0 ? 'val-neg' : 'val-pos'}">${fmt(r.fB, 6)}</td>
            <td class="${r.fC < 0 ? 'val-neg' : r.fC === 0 ? 'val-zero' : 'val-pos'}">${fmt(r.fC, 6)}</td>
            <td class="col-err">${fmtSci(r.errAbs)}</td>
            <td class="col-err">${fmtSci(r.errRel)}</td>
          </tr>`
        ).join('')}
      </tbody>
    </table>`;
}
function toggleIter() {
  const wrap = document.getElementById('iterTable');
  const toggle = document.getElementById('iterToggle');
  wrap.classList.toggle('show');
  toggle.textContent = wrap.classList.contains('show')
    ? 'Sembunyikan tabel iterasi ↑'
    : 'Tampilkan tabel iterasi →';
}