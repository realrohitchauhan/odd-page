import * as pdfjsLib from './vendor/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.mjs';

const STANDARD_FONT_URL = './vendor/standard_fonts/';

const TOOL_CONFIG = {
  merge: {
    accept: '.pdf,application/pdf,image/png,image/jpeg,image/webp',
    multiple: true,
    title: 'Drop PDFs or images to merge & organize',
    hint: 'Reorder individual pages, rotate 90°, delete extras, or mix JPG/PNG pages in.',
    allowReorder: true,
    allowRotate: true,
    allowDelete: true,
    selectable: false,
  },
  split: {
    accept: '.pdf,application/pdf',
    multiple: false,
    title: 'Drop 1 PDF to split or extract pages',
    hint: 'Click page cards visually or type ranges like 1-3, 5 to export.',
    allowReorder: false,
    allowRotate: false,
    allowDelete: false,
    selectable: true,
  },
  compress: {
    accept: '.pdf,application/pdf',
    multiple: false,
    title: 'Drop 1 PDF to compress to an exact KB limit',
    hint: 'Pick Under 100 KB / 200 KB / Custom KB for exam & visa portals, or choose a preset.',
    allowReorder: false,
    allowRotate: false,
    allowDelete: false,
    selectable: false,
  },
  redact: {
    accept: '.pdf,application/pdf',
    multiple: false,
    title: 'Drop 1 PDF for permanent pixel redaction',
    hint: 'Draw black boxes on sensitive info. Pages flatten into pixels & metadata wipes clean.',
    allowReorder: false,
    allowRotate: false,
    allowDelete: false,
    selectable: false,
  },
  img2pdf: {
    accept: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp',
    multiple: true,
    title: 'Drop JPG, PNG, or WebP images',
    hint: 'Drag to arrange order, rotate, and export a clean A4 or Fit-to-Image PDF.',
    allowReorder: true,
    allowRotate: true,
    allowDelete: true,
    selectable: false,
  },
  pdf2img: {
    accept: '.pdf,application/pdf',
    multiple: false,
    title: 'Drop 1 PDF to convert pages to PNG or JPG',
    hint: 'All rendered pages export cleanly into one local .zip archive.',
    allowReorder: false,
    allowRotate: false,
    allowDelete: false,
    selectable: false,
  },
};

const state = {
  activeTool: 'merge',
  compressMode: 'target',
  byTool: {
    merge: { items: [], docs: new Map() },
    split: { items: [], docs: new Map(), selectedIds: new Set() },
    compress: { items: [], docs: new Map() },
    redact: {
      items: [],
      docs: new Map(),
      activePage: 1,
      boxesByPage: new Map(),
      baseImageData: null,
      drawing: null,
    },
    img2pdf: { items: [] },
    pdf2img: { items: [], docs: new Map() },
  },
  nextId: 1,
  dragIndex: null,
  lastExport: null,
};

const els = {
  tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
  dropzone: document.getElementById('dropzone'),
  dropzoneTitle: document.getElementById('dropzone-title'),
  dropzoneHint: document.getElementById('dropzone-hint'),
  fileInput: document.getElementById('file-input'),
  alertBanner: document.getElementById('alert-banner'),
  workbench: document.getElementById('workbench'),
  workbenchStats: document.getElementById('workbench-stats'),
  addMoreBtn: document.getElementById('add-more-btn'),
  clearBtn: document.getElementById('clear-btn'),
  pageGrid: document.getElementById('page-grid'),
  controls: {
    merge: document.getElementById('controls-merge'),
    split: document.getElementById('controls-split'),
    compress: document.getElementById('controls-compress'),
    redact: document.getElementById('controls-redact'),
    img2pdf: document.getElementById('controls-img2pdf'),
    pdf2img: document.getElementById('controls-pdf2img'),
  },
  mergeFilename: document.getElementById('merge-filename'),
  runMergeBtn: document.getElementById('run-merge-btn'),
  splitRangeInput: document.getElementById('split-range-input'),
  splitSelectAll: document.getElementById('split-select-all'),
  splitClearSel: document.getElementById('split-clear-sel'),
  splitMode: document.getElementById('split-mode'),
  runSplitBtn: document.getElementById('run-split-btn'),
  compressModeTargetBtn: document.getElementById('compress-mode-target'),
  compressModePresetBtn: document.getElementById('compress-mode-preset'),
  compressTargetPanel: document.getElementById('compress-target-panel'),
  compressPresetPanel: document.getElementById('compress-preset-panel'),
  kbChips: Array.from(document.querySelectorAll('.kb-chip')),
  compressTargetKb: document.getElementById('compress-target-kb'),
  compressGrayscale: document.getElementById('compress-grayscale'),
  runCompressBtn: document.getElementById('run-compress-btn'),
  compressPreset: document.getElementById('compress-preset'),
  compressPresetGrayscale: document.getElementById('compress-preset-grayscale'),
  runCompressPresetBtn: document.getElementById('run-compress-preset-btn'),
  redactStage: document.getElementById('redact-stage'),
  redactCanvas: document.getElementById('redact-canvas'),
  redactPrevPage: document.getElementById('redact-prev-page'),
  redactNextPage: document.getElementById('redact-next-page'),
  redactPageLabel: document.getElementById('redact-page-label'),
  redactUndoBtn: document.getElementById('redact-undo-btn'),
  redactClearPageBtn: document.getElementById('redact-clear-page-btn'),
  redactFlattenAll: document.getElementById('redact-flatten-all'),
  redactStripMeta: document.getElementById('redact-strip-meta'),
  redactBoxCount: document.getElementById('redact-box-count'),
  runRedactBtn: document.getElementById('run-redact-btn'),
  img2pdfSize: document.getElementById('img2pdf-size'),
  img2pdfMargin: document.getElementById('img2pdf-margin'),
  img2pdfOrient: document.getElementById('img2pdf-orient'),
  runImg2PdfBtn: document.getElementById('run-img2pdf-btn'),
  pdf2imgFormat: document.getElementById('pdf2img-format'),
  pdf2imgScale: document.getElementById('pdf2img-scale'),
  runPdf2ImgBtn: document.getElementById('run-pdf2img-btn'),
  progressWrap: document.getElementById('progress-wrap'),
  progressLabel: document.getElementById('progress-label'),
  progressPct: document.getElementById('progress-pct'),
  progressFill: document.getElementById('progress-fill'),
  resultCard: document.getElementById('result-card'),
  resultTitle: document.getElementById('result-title'),
  resultMeta: document.getElementById('result-meta'),
  downloadAgainBtn: document.getElementById('download-again-btn'),
  wipeMemoryBtn: document.getElementById('wipe-memory-btn'),
  resultTipBtn: document.getElementById('result-tip-btn'),
  privacyPill: document.getElementById('privacy-pill'),
  privacyModal: document.getElementById('privacy-modal'),
  footerTipBtn: document.getElementById('footer-tip-btn'),
  tipModal: document.getElementById('tip-modal'),
};

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function showAlert(msg, isOk = false) {
  els.alertBanner.textContent = msg;
  els.alertBanner.classList.toggle('ok', isOk);
  els.alertBanner.classList.remove('hidden');
}

function clearAlert() {
  els.alertBanner.textContent = '';
  els.alertBanner.classList.remove('ok');
  els.alertBanner.classList.add('hidden');
}

function setProgress(pct, label) {
  els.progressWrap.classList.remove('hidden');
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  els.progressFill.style.width = `${clamped}%`;
  els.progressPct.textContent = `${clamped}%`;
  if (label) els.progressLabel.textContent = label;
}

function hideProgress() {
  els.progressWrap.classList.add('hidden');
  els.progressFill.style.width = '0%';
}

function triggerDownload(blob, filename) {
  if (state.lastExport?.url) {
    URL.revokeObjectURL(state.lastExport.url);
  }
  const url = URL.createObjectURL(blob);
  state.lastExport = { url, filename, size: blob.size };
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function showResult(title, metaText) {
  els.resultTitle.textContent = title;
  els.resultMeta.textContent = metaText;
  els.resultCard.classList.remove('hidden');
}

function hideResult() {
  els.resultCard.classList.add('hidden');
}

function wipeToolStore(toolKey) {
  const store = state.byTool[toolKey];
  if (!store) return;
  if (store.docs) {
    store.docs.forEach((doc) => {
      doc.bytes = null;
    });
    store.docs.clear();
  }
  store.items.forEach((it) => {
    it.bytes = null;
    it.thumbUrl = '';
  });
  store.items = [];
  if (store.selectedIds) store.selectedIds.clear();
  if (toolKey === 'redact') {
    store.activePage = 1;
    store.boxesByPage.clear();
    store.baseImageData = null;
    if (els.redactCanvas) {
      const ctx = els.redactCanvas.getContext('2d');
      ctx?.clearRect(0, 0, els.redactCanvas.width, els.redactCanvas.height);
      els.redactCanvas.width = 0;
      els.redactCanvas.height = 0;
    }
  }
}

function wipeAllMemory() {
  Object.keys(state.byTool).forEach(wipeToolStore);
  if (state.lastExport?.url) {
    URL.revokeObjectURL(state.lastExport.url);
  }
  state.lastExport = null;
  els.fileInput.value = '';
}

function isPdfFile(file) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function isImageFile(file) {
  return file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

async function fileToThumbnail(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const maxW = 240;
    const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      thumbUrl: canvas.toDataURL('image/jpeg', 0.82),
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function imageFileToPngBytes(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function openPdfJsDoc(bytes) {
  // Copy bytes for pdf.js worker so stored bytes stay undetached for pdf-lib
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    standardFontDataUrl: STANDARD_FONT_URL,
  });
  const doc = await loadingTask.promise;
  return {
    doc,
    dispose: async () => {
      try {
        if (typeof doc.cleanup === 'function') await doc.cleanup();
      } finally {
        if (typeof loadingTask.destroy === 'function') await loadingTask.destroy();
      }
    },
  };
}

async function renderPageToCanvas(pdfJsDoc, pageNum, scale, grayscale = false) {
  const page = await pdfJsDoc.getPage(pageNum);
  const ptVp = page.getViewport({ scale: 1 });
  const pxVp = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(pxVp.width));
  canvas.height = Math.max(1, Math.round(pxVp.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport: pxVp }).promise;

  if (grayscale) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = d[i + 1] = d[i + 2] = lum;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return { canvas, ctx, ptVp };
}

async function loadPdfIntoTool(toolKey, file) {
  const rawBuffer = await file.arrayBuffer();
  const safeBytes = new Uint8Array(rawBuffer);
  const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(safeBytes);

  try {
    const docId = `doc-${state.nextId++}`;
    const toolStore = state.byTool[toolKey];
    toolStore.docs.set(docId, {
      name: file.name,
      bytes: safeBytes,
      size: file.size,
      pageCount: pdfJsDoc.numPages,
    });

    const newItems = [];
    for (let pageNum = 1; pageNum <= pdfJsDoc.numPages; pageNum++) {
      setProgress((pageNum / pdfJsDoc.numPages) * 100, `Rendering previews (${pageNum}/${pdfJsDoc.numPages})...`);
      const page = await pdfJsDoc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const thumbScale = Math.min(0.65, 220 / Math.max(1, baseVp.width));
      const { canvas } = await renderPageToCanvas(pdfJsDoc, pageNum, thumbScale);

      newItems.push({
        id: `item-${state.nextId++}`,
        kind: 'pdf-page',
        docId,
        fileName: file.name,
        pageIndex: pageNum - 1,
        pageNumber: pageNum,
        rotation: 0,
        thumbUrl: canvas.toDataURL('image/jpeg', 0.8),
      });
    }

    return newItems;
  } finally {
    await dispose();
  }
}

async function handleFiles(fileList) {
  clearAlert();
  hideResult();
  const files = Array.from(fileList || []);
  if (!files.length) return;

  const tool = state.activeTool;
  const cfg = TOOL_CONFIG[tool];
  const store = state.byTool[tool];

  const validFiles = files.filter((f) => {
    if (tool === 'merge') return isPdfFile(f) || isImageFile(f);
    if (tool === 'img2pdf') return isImageFile(f);
    return isPdfFile(f);
  });

  if (!validFiles.length) {
    showAlert(
      tool === 'img2pdf'
        ? 'Please select JPG, PNG, or WebP images for Images -> PDF.'
        : 'Please select a valid PDF file for this tool.'
    );
    return;
  }

  const filesToProcess = cfg.multiple ? validFiles : [validFiles[0]];
  if (!cfg.multiple) {
    store.items = [];
    if (store.docs) store.docs.clear();
    if (store.selectedIds) store.selectedIds.clear();
    if (tool === 'redact') {
      store.activePage = 1;
      store.boxesByPage.clear();
      store.baseImageData = null;
    }
  }

  try {
    for (const file of filesToProcess) {
      if (isPdfFile(file)) {
        const pdfItems = await loadPdfIntoTool(tool, file);
        store.items.push(...pdfItems);
        if (tool === 'split') {
          pdfItems.forEach((it) => store.selectedIds.add(it.id));
        }
      } else if (isImageFile(file)) {
        setProgress(50, `Reading ${file.name}...`);
        const meta = await fileToThumbnail(file);
        const bytes = await imageFileToPngBytes(file);
        store.items.push({
          id: `item-${state.nextId++}`,
          kind: 'image',
          fileName: file.name,
          bytes,
          rotation: 0,
          thumbUrl: meta.thumbUrl,
          width: meta.width,
          height: meta.height,
        });
      }
    }
    if (tool === 'split') syncSplitInputFromSelection();
  } catch (err) {
    console.error(err);
    const msg = String(err?.message || '');
    if (msg.toLowerCase().includes('password')) {
      showAlert('This PDF is password-protected. Please unlock it first before loading.');
    } else {
      showAlert(`Could not read file: ${msg || 'Unsupported or corrupted file.'}`);
    }
  } finally {
    hideProgress();
    els.fileInput.value = '';
    renderWorkspace();
  }
}

function parseRangeString(raw, maxPages) {
  const picked = new Set();
  const tokens = raw.split(',').map((s) => s.trim()).filter(Boolean);
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const n = Number(token);
      if (n >= 1 && n <= maxPages) picked.add(n);
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(token)) {
      const [, aStr, bStr] = token.match(/^(\d+)\s*-\s*(\d+)$/);
      const start = Math.max(1, Math.min(Number(aStr), Number(bStr)));
      const end = Math.min(maxPages, Math.max(Number(aStr), Number(bStr)));
      for (let i = start; i <= end; i++) picked.add(i);
    }
  }
  return picked;
}

function formatRangeNumbers(nums) {
  const sorted = Array.from(new Set(nums)).sort((a, b) => a - b);
  if (!sorted.length) return '';
  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
}

function syncSplitInputFromSelection() {
  const store = state.byTool.split;
  const nums = store.items
    .filter((it) => store.selectedIds.has(it.id))
    .map((it) => it.pageNumber);
  els.splitRangeInput.value = formatRangeNumbers(nums);
}

function syncSelectionFromSplitInput() {
  const store = state.byTool.split;
  const nums = parseRangeString(els.splitRangeInput.value, store.items.length);
  store.selectedIds.clear();
  for (const it of store.items) {
    if (nums.has(it.pageNumber)) store.selectedIds.add(it.id);
  }
  renderPageGrid();
  updateStatsText();
}

function updateStatsText() {
  const tool = state.activeTool;
  const store = state.byTool[tool];
  if (tool === 'split') {
    els.workbenchStats.textContent = `${store.selectedIds.size} of ${store.items.length} pages selected`;
    return;
  }
  if (tool === 'redact' && store.docs.size === 1) {
    const doc = Array.from(store.docs.values())[0];
    let totalBoxes = 0;
    store.boxesByPage.forEach((arr) => {
      totalBoxes += arr.length;
    });
    els.workbenchStats.textContent = `${doc.name} · ${doc.pageCount} pages · ${totalBoxes} redaction box${totalBoxes === 1 ? '' : 'es'}`;
    return;
  }
  if (tool === 'compress' && store.docs.size === 1) {
    const doc = Array.from(store.docs.values())[0];
    els.workbenchStats.textContent = `${doc.name} · ${doc.pageCount} pages · Original: ${formatBytes(doc.size)}`;
    return;
  }
  if (tool === 'img2pdf') {
    els.workbenchStats.textContent = `${store.items.length} image${store.items.length === 1 ? '' : 's'} ready`;
    return;
  }
  els.workbenchStats.textContent = `${store.items.length} page${store.items.length === 1 ? '' : 's'} in workbench`;
}

function renderWorkspace() {
  const tool = state.activeTool;
  const cfg = TOOL_CONFIG[tool];
  const store = state.byTool[tool];

  els.fileInput.accept = cfg.accept;
  els.fileInput.multiple = cfg.multiple;
  els.dropzoneTitle.textContent = cfg.title;
  els.dropzoneHint.textContent = cfg.hint;

  Object.entries(els.controls).forEach(([key, panel]) => {
    panel.classList.toggle('hidden', key !== tool);
  });

  const hasItems = store.items.length > 0;
  els.dropzone.classList.toggle('hidden', hasItems);
  els.workbench.classList.toggle('hidden', !hasItems);
  els.addMoreBtn.textContent = cfg.multiple ? '+ Add Files' : 'Replace PDF';
  els.redactStage.classList.toggle('hidden', !(hasItems && tool === 'redact'));

  if (hasItems) {
    updateStatsText();
    renderPageGrid();
    if (tool === 'redact') {
      renderRedactStage();
    }
  } else {
    els.pageGrid.innerHTML = '';
  }
}

function renderPageGrid() {
  const tool = state.activeTool;
  const cfg = TOOL_CONFIG[tool];
  const store = state.byTool[tool];
  const items = store.items;

  els.pageGrid.innerHTML = '';

  items.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'page-card';
    if (cfg.allowReorder) {
      card.classList.add('draggable');
      card.draggable = true;
    }
    if (cfg.selectable || tool === 'redact') {
      card.classList.add('selectable');
    }
    if (cfg.selectable && store.selectedIds.has(item.id)) {
      card.classList.add('selected');
    }
    if (tool === 'redact' && store.activePage === item.pageNumber) {
      card.classList.add('selected');
    }

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'thumb-wrap';
    const img = document.createElement('img');
    img.src = item.thumbUrl;
    img.alt = item.kind === 'pdf-page' ? `${item.fileName} page ${item.pageNumber}` : item.fileName;
    if (item.rotation) {
      img.style.transform = `rotate(${item.rotation}deg)`;
    }
    thumbWrap.appendChild(img);

    if (cfg.selectable) {
      const badge = document.createElement('span');
      badge.className = 'select-badge';
      badge.textContent = store.selectedIds.has(item.id) ? '✓' : '';
      thumbWrap.appendChild(badge);
    } else if (tool === 'redact') {
      const count = (store.boxesByPage.get(item.pageNumber) || []).length;
      if (count > 0) {
        const badge = document.createElement('span');
        badge.className = 'select-badge';
        badge.style.background = '#0f172a';
        badge.style.borderColor = '#0f172a';
        badge.style.color = '#ffffff';
        badge.textContent = String(count);
        thumbWrap.appendChild(badge);
      }
    }

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const title = document.createElement('span');
    title.className = 'card-title';
    title.title = item.fileName;
    title.textContent = item.fileName;

    const sub = document.createElement('span');
    sub.className = 'card-sub';
    sub.textContent = item.kind === 'pdf-page' ? `p.${item.pageNumber}` : 'IMG';

    meta.append(title, sub);
    card.append(thumbWrap, meta);

    if (cfg.allowReorder || cfg.allowRotate || cfg.allowDelete) {
      const controls = document.createElement('div');
      controls.className = 'card-controls';

      if (cfg.allowReorder) {
        const leftBtn = document.createElement('button');
        leftBtn.type = 'button';
        leftBtn.className = 'mini-btn';
        leftBtn.textContent = '←';
        leftBtn.title = 'Move left';
        leftBtn.disabled = idx === 0;
        leftBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          moveItem(idx, idx - 1);
        });

        const rightBtn = document.createElement('button');
        rightBtn.type = 'button';
        rightBtn.className = 'mini-btn';
        rightBtn.textContent = '→';
        rightBtn.title = 'Move right';
        rightBtn.disabled = idx === items.length - 1;
        rightBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          moveItem(idx, idx + 1);
        });
        controls.append(leftBtn, rightBtn);
      }

      if (cfg.allowRotate) {
        const rotBtn = document.createElement('button');
        rotBtn.type = 'button';
        rotBtn.className = 'mini-btn';
        rotBtn.textContent = '↻';
        rotBtn.title = 'Rotate 90°';
        rotBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          item.rotation = (item.rotation + 90) % 360;
          renderPageGrid();
        });
        controls.appendChild(rotBtn);
      }

      if (cfg.allowDelete) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'mini-btn del';
        delBtn.textContent = '×';
        delBtn.title = 'Remove page';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          store.items.splice(idx, 1);
          renderWorkspace();
        });
        controls.appendChild(delBtn);
      }

      card.appendChild(controls);
    }

    if (cfg.selectable) {
      card.addEventListener('click', () => {
        if (store.selectedIds.has(item.id)) {
          store.selectedIds.delete(item.id);
        } else {
          store.selectedIds.add(item.id);
        }
        syncSplitInputFromSelection();
        renderPageGrid();
        updateStatsText();
      });
    } else if (tool === 'redact') {
      card.addEventListener('click', () => {
        store.activePage = item.pageNumber;
        renderPageGrid();
        renderRedactStage();
      });
    }

    if (cfg.allowReorder) {
      card.addEventListener('dragstart', (e) => {
        state.dragIndex = idx;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        state.dragIndex = null;
        card.classList.remove('dragging');
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        if (state.dragIndex === null || state.dragIndex === idx) return;
        moveItem(state.dragIndex, idx);
      });
    }

    els.pageGrid.appendChild(card);
  });
}

function moveItem(from, to) {
  const items = state.byTool[state.activeTool].items;
  if (to < 0 || to >= items.length) return;
  const [moved] = items.splice(from, 1);
  items.splice(to, 0, moved);
  renderPageGrid();
}

function ensureSafePdfFilename(raw, fallback) {
  const trimmed = (raw || '').trim() || fallback;
  return trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`;
}

/* ---------------- Redact Stage Logic ---------------- */

function updateRedactHeader() {
  const store = state.byTool.redact;
  const total = store.items.length;
  const boxes = store.boxesByPage.get(store.activePage) || [];
  els.redactPageLabel.textContent = `Page ${store.activePage} of ${total}`;
  els.redactPrevPage.disabled = store.activePage <= 1;
  els.redactNextPage.disabled = store.activePage >= total;
  els.redactUndoBtn.disabled = boxes.length === 0;
  els.redactClearPageBtn.disabled = boxes.length === 0;
  els.redactBoxCount.textContent = `${boxes.length} redaction box${boxes.length === 1 ? '' : 'es'} on Page ${store.activePage} · Click & drag anywhere on the page above`;
  updateStatsText();
}

function paintRedactBoxesOverlay(previewBox = null) {
  const store = state.byTool.redact;
  const canvas = els.redactCanvas;
  const ctx = canvas.getContext('2d');
  if (!store.baseImageData) return;

  ctx.putImageData(store.baseImageData, 0, 0);

  const boxes = store.boxesByPage.get(store.activePage) || [];
  ctx.fillStyle = '#0f172a';
  for (const b of boxes) {
    ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
  }

  if (previewBox) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(
      previewBox.x * canvas.width,
      previewBox.y * canvas.height,
      previewBox.w * canvas.width,
      previewBox.h * canvas.height
    );
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(
      previewBox.x * canvas.width,
      previewBox.y * canvas.height,
      previewBox.w * canvas.width,
      previewBox.h * canvas.height
    );
    ctx.setLineDash([]);
  }
}

async function renderRedactStage() {
  const store = state.byTool.redact;
  if (!store.docs.size) return;
  updateRedactHeader();

  const docMeta = Array.from(store.docs.values())[0];
  const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(docMeta.bytes);
  try {
    const page = await pdfJsDoc.getPage(store.activePage);
    const ptVp = page.getViewport({ scale: 1 });
    const targetScale = Math.min(2.0, Math.max(1.1, 740 / Math.max(1, ptVp.width)));
    const vp = page.getViewport({ scale: targetScale });

    const canvas = els.redactCanvas;
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    store.baseImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    paintRedactBoxesOverlay();
  } finally {
    await dispose();
  }
}

function pointerEventToNormCoords(e) {
  const rect = els.redactCanvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
  return { x, y };
}

/* ---------------- Tool Actions ---------------- */

async function runMerge() {
  const store = state.byTool.merge;
  if (!store.items.length) return;
  clearAlert();
  hideResult();
  els.runMergeBtn.disabled = true;

  const t0 = performance.now();
  try {
    const { PDFDocument, degrees, PageSizes } = window.PDFLib;
    const outPdf = await PDFDocument.create();
    const loadedSrcDocs = new Map();

    for (let i = 0; i < store.items.length; i++) {
      const item = store.items[i];
      setProgress(((i + 1) / store.items.length) * 90, `Building page ${i + 1} of ${store.items.length}...`);

      if (item.kind === 'pdf-page') {
        let srcDoc = loadedSrcDocs.get(item.docId);
        if (!srcDoc) {
          const docMeta = store.docs.get(item.docId);
          srcDoc = await PDFDocument.load(docMeta.bytes);
          loadedSrcDocs.set(item.docId, srcDoc);
        }
        const [copied] = await outPdf.copyPages(srcDoc, [item.pageIndex]);
        const baseAngle = copied.getRotation().angle || 0;
        if (item.rotation) {
          copied.setRotation(degrees((baseAngle + item.rotation) % 360));
        }
        outPdf.addPage(copied);
      } else {
        const embedded = await outPdf.embedPng(item.bytes);
        const isLandscape = embedded.width > embedded.height;
        const [pw, ph] = isLandscape ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
        const page = outPdf.addPage([pw, ph]);
        const margin = 24;
        const scale = Math.min((pw - margin * 2) / embedded.width, (ph - margin * 2) / embedded.height);
        const w = embedded.width * scale;
        const h = embedded.height * scale;
        page.drawImage(embedded, {
          x: (pw - w) / 2,
          y: (ph - h) / 2,
          width: w,
          height: h,
        });
        if (item.rotation) {
          page.setRotation(degrees(item.rotation));
        }
      }
    }

    setProgress(96, 'Finalizing PDF...');
    const outBytes = await outPdf.save();
    const filename = ensureSafePdfFilename(els.mergeFilename.value, 'oddpage-merged.pdf');
    const blob = new Blob([outBytes], { type: 'application/pdf' });
    triggerDownload(blob, filename);

    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    showResult(
      `${filename} exported`,
      `${store.items.length} pages · ${formatBytes(blob.size)} · Processed locally in ${secs}s (0 KB uploaded)`
    );
  } catch (err) {
    console.error(err);
    showAlert(`Export failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runMergeBtn.disabled = false;
  }
}

async function runSplit() {
  const store = state.byTool.split;
  const selected = store.items.filter((it) => store.selectedIds.has(it.id));
  if (!selected.length) {
    showAlert('Select at least 1 page (click cards or type e.g. 1-3, 5).');
    return;
  }
  clearAlert();
  hideResult();
  els.runSplitBtn.disabled = true;

  const t0 = performance.now();
  try {
    const { PDFDocument } = window.PDFLib;
    const docMeta = Array.from(store.docs.values())[0];
    const srcDoc = await PDFDocument.load(docMeta.bytes);
    const mode = els.splitMode.value;
    const baseName = docMeta.name.replace(/\.pdf$/i, '');

    if (mode === 'single') {
      setProgress(40, `Extracting ${selected.length} pages...`);
      const outPdf = await PDFDocument.create();
      const copiedPages = await outPdf.copyPages(
        srcDoc,
        selected.map((it) => it.pageIndex)
      );
      copiedPages.forEach((p) => outPdf.addPage(p));
      const outBytes = await outPdf.save();
      const filename = `${baseName}-extracted.pdf`;
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      triggerDownload(blob, filename);
      const secs = ((performance.now() - t0) / 1000).toFixed(2);
      showResult(
        `${filename} exported`,
        `${selected.length} extracted pages · ${formatBytes(blob.size)} · Local processing (${secs}s)`
      );
    } else {
      const zip = new window.JSZip();
      for (let i = 0; i < selected.length; i++) {
        const item = selected[i];
        setProgress(((i + 1) / selected.length) * 85, `Creating page ${item.pageNumber} PDF...`);
        const singleDoc = await PDFDocument.create();
        const [copied] = await singleDoc.copyPages(srcDoc, [item.pageIndex]);
        singleDoc.addPage(copied);
        const bytes = await singleDoc.save();
        zip.file(`${baseName}-page-${String(item.pageNumber).padStart(3, '0')}.pdf`, bytes);
      }
      setProgress(95, 'Packaging .zip archive...');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipName = `${baseName}-split-pages.zip`;
      triggerDownload(zipBlob, zipName);
      const secs = ((performance.now() - t0) / 1000).toFixed(2);
      showResult(
        `${zipName} exported`,
        `${selected.length} individual PDFs inside .zip · ${formatBytes(zipBlob.size)} · Local processing (${secs}s)`
      );
    }
  } catch (err) {
    console.error(err);
    showAlert(`Split failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runSplitBtn.disabled = false;
  }
}

async function buildCompressedPdfBytes(pdfJsDoc, dpi, quality, grayscale) {
  const { PDFDocument } = window.PDFLib;
  const outPdf = await PDFDocument.create();
  const renderScale = dpi / 72;

  for (let pageNum = 1; pageNum <= pdfJsDoc.numPages; pageNum++) {
    const { canvas, ptVp } = await renderPageToCanvas(pdfJsDoc, pageNum, renderScale, grayscale);
    const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await outPdf.embedJpg(jpgBytes);
    const outPage = outPdf.addPage([ptVp.width, ptVp.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: ptVp.width,
      height: ptVp.height,
    });
  }

  return await outPdf.save();
}

async function runCompressTarget() {
  const store = state.byTool.compress;
  if (!store.docs.size) return;

  const targetKb = Number(els.compressTargetKb.value);
  if (!Number.isFinite(targetKb) || targetKb < 10) {
    showAlert('Enter a valid target size of at least 10 KB.');
    return;
  }

  clearAlert();
  hideResult();
  els.runCompressBtn.disabled = true;

  const targetBytes = targetKb * 1024;
  const docMeta = Array.from(store.docs.values())[0];
  const grayscale = els.compressGrayscale.checked;
  const t0 = performance.now();

  const levelToParams = (lvl) => ({
    dpi: Math.round(54 + lvl * 116),
    quality: Number((0.26 + lvl * 0.62).toFixed(2)),
  });

  try {
    const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(docMeta.bytes);
    let bestFitting = null;
    let smallestOverall = null;

    try {
      const testLevel = async (lvl, pct, msg) => {
        setProgress(pct, msg);
        const { dpi, quality } = levelToParams(lvl);
        const bytes = await buildCompressedPdfBytes(pdfJsDoc, dpi, quality, grayscale);
        const candidate = { bytes, size: bytes.length, lvl, dpi, quality };
        if (!smallestOverall || candidate.size < smallestOverall.size) {
          smallestOverall = candidate;
        }
        if (candidate.size <= targetBytes && (!bestFitting || candidate.lvl > bestFitting.lvl)) {
          bestFitting = candidate;
        }
        return candidate;
      };

      const mid = await testLevel(0.62, 18, 'Checking readable baseline...');
      let low;
      let high;
      if (mid.size <= targetBytes) {
        low = 0.62;
        high = 1.0;
      } else {
        const floor = await testLevel(0.0, 32, 'Checking minimum achievable size...');
        low = 0.0;
        high = 0.62;
        if (floor.size > targetBytes) {
          high = 0.0; // Already above target at minimum level; skip binary search
        }
      }

      const steps = 5;
      for (let i = 0; i < steps && high - low > 0.03; i++) {
        const probe = (low + high) / 2;
        const pct = 38 + ((i + 1) / steps) * 55;
        const res = await testLevel(probe, pct, `Optimizing clarity to fit < ${targetKb} KB (pass ${i + 1}/${steps})...`);
        if (res.size <= targetBytes) {
          low = probe;
        } else {
          high = probe;
        }
      }
    } finally {
      await dispose();
    }

    const chosen = bestFitting || smallestOverall;
    const outBlob = new Blob([chosen.bytes], { type: 'application/pdf' });
    const baseName = docMeta.name.replace(/\.pdf$/i, '');
    const outName = `${baseName}-under-${targetKb}kb.pdf`;
    triggerDownload(outBlob, outName);

    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    const savedPct = Math.round(((docMeta.size - outBlob.size) / docMeta.size) * 100);

    if (bestFitting) {
      showResult(
        `${outName} ready`,
        `${formatBytes(docMeta.size)} -> ${formatBytes(outBlob.size)} · Passes < ${targetKb} KB limit (${savedPct}% smaller, ${chosen.dpi} DPI) · ${secs}s`
      );
    } else {
      showAlert(
        `Minimum achievable size for ${docMeta.pageCount} pages is ${formatBytes(outBlob.size)} (above ${targetKb} KB). Try enabling Grayscale or splitting into fewer pages.`
      );
      showResult(
        `${outName} downloaded (smallest possible)`,
        `${formatBytes(docMeta.size)} -> ${formatBytes(outBlob.size)} at ${chosen.dpi} DPI · ${secs}s`
      );
    }
  } catch (err) {
    console.error(err);
    showAlert(`Compression failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runCompressBtn.disabled = false;
  }
}

async function runCompressPreset() {
  const store = state.byTool.compress;
  if (!store.docs.size) return;
  clearAlert();
  hideResult();
  els.runCompressPresetBtn.disabled = true;

  const t0 = performance.now();
  try {
    const docMeta = Array.from(store.docs.values())[0];
    const presetMap = {
      light: { dpi: 170, quality: 0.86 },
      balanced: { dpi: 125, quality: 0.7 },
      strong: { dpi: 92, quality: 0.52 },
    };
    const preset = presetMap[els.compressPreset.value] || presetMap.balanced;
    const grayscale = els.compressPresetGrayscale.checked;

    const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(docMeta.bytes);
    let outBytes;
    try {
      setProgress(55, `Compressing ${docMeta.pageCount} pages at ${preset.dpi} DPI...`);
      outBytes = await buildCompressedPdfBytes(pdfJsDoc, preset.dpi, preset.quality, grayscale);
    } finally {
      await dispose();
    }

    setProgress(97, 'Saving compressed PDF...');
    const outBlob = new Blob([outBytes], { type: 'application/pdf' });
    const baseName = docMeta.name.replace(/\.pdf$/i, '');
    const outName = `${baseName}-compressed.pdf`;
    triggerDownload(outBlob, outName);

    const savedPct = Math.round(((docMeta.size - outBlob.size) / docMeta.size) * 100);
    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    const note =
      savedPct > 0
        ? `${formatBytes(docMeta.size)} -> ${formatBytes(outBlob.size)} (${savedPct}% smaller) · ${secs}s`
        : `${formatBytes(docMeta.size)} -> ${formatBytes(outBlob.size)} (Tip: this PDF is mostly vector text, so original is already smaller)`;
    showResult(`${outName} ready`, note);
  } catch (err) {
    console.error(err);
    showAlert(`Compression failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runCompressPresetBtn.disabled = false;
  }
}

async function runRedact() {
  const store = state.byTool.redact;
  if (!store.docs.size) return;

  let totalBoxes = 0;
  store.boxesByPage.forEach((arr) => {
    totalBoxes += arr.length;
  });

  // Copied pages can carry content from redacted pages (links, shared resources),
  // so any redaction flattens every page.
  const flattenAll = els.redactFlattenAll.checked || totalBoxes > 0;
  const stripMeta = els.redactStripMeta.checked;

  if (totalBoxes === 0 && !stripMeta) {
    showAlert('Draw at least 1 redaction box on a page, or enable metadata wiping.');
    return;
  }

  clearAlert();
  hideResult();
  els.runRedactBtn.disabled = true;

  const t0 = performance.now();
  try {
    const docMeta = Array.from(store.docs.values())[0];
    const { PDFDocument } = window.PDFLib;
    const outPdf = await PDFDocument.create();

    if (stripMeta) {
      outPdf.setTitle('');
      outPdf.setAuthor('');
      outPdf.setSubject('');
      outPdf.setKeywords([]);
      outPdf.setCreator('');
      outPdf.setProducer('');
    }

    const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(docMeta.bytes);
    let srcVectorDoc = null;

    try {
      for (let pageNum = 1; pageNum <= pdfJsDoc.numPages; pageNum++) {
        setProgress((pageNum / pdfJsDoc.numPages) * 90, `Flattening redactions (page ${pageNum}/${pdfJsDoc.numPages})...`);
        const boxes = store.boxesByPage.get(pageNum) || [];

        if (flattenAll || boxes.length > 0) {
          const { canvas, ctx, ptVp } = await renderPageToCanvas(pdfJsDoc, pageNum, 2.0, false);
          ctx.fillStyle = '#000000';
          for (const b of boxes) {
            ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
          }
          const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
          const embedded = await outPdf.embedPng(pngBytes);
          const outPage = outPdf.addPage([ptVp.width, ptVp.height]);
          outPage.drawImage(embedded, {
            x: 0,
            y: 0,
            width: ptVp.width,
            height: ptVp.height,
          });
        } else {
          if (!srcVectorDoc) {
            srcVectorDoc = await PDFDocument.load(docMeta.bytes);
          }
          const [copied] = await outPdf.copyPages(srcVectorDoc, [pageNum - 1]);
          outPdf.addPage(copied);
        }
      }
    } finally {
      await dispose();
    }

    setProgress(97, 'Finalizing scrubbed PDF...');
    const outBytes = await outPdf.save();
    const outBlob = new Blob([outBytes], { type: 'application/pdf' });
    const baseName = docMeta.name.replace(/\.pdf$/i, '');
    const outName = `${baseName}-redacted.pdf`;
    triggerDownload(outBlob, outName);

    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    showResult(
      `${outName} scrubbed & exported`,
      `${totalBoxes} box${totalBoxes === 1 ? '' : 'es'} burned into pixels · ${flattenAll ? '0% copyable text layer' : 'Redacted pages flattened'} · ${stripMeta ? 'Metadata wiped' : 'Metadata kept'} · ${formatBytes(outBlob.size)} (${secs}s)`
    );
  } catch (err) {
    console.error(err);
    showAlert(`Redaction export failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runRedactBtn.disabled = false;
  }
}

async function runImg2Pdf() {
  const store = state.byTool.img2pdf;
  if (!store.items.length) return;
  clearAlert();
  hideResult();
  els.runImg2PdfBtn.disabled = true;

  const t0 = performance.now();
  try {
    const { PDFDocument, degrees, PageSizes } = window.PDFLib;
    const outPdf = await PDFDocument.create();
    const sizeMode = els.img2pdfSize.value;
    const margin = Number(els.img2pdfMargin.value);
    const orientMode = els.img2pdfOrient.value;

    for (let i = 0; i < store.items.length; i++) {
      const item = store.items[i];
      setProgress(((i + 1) / store.items.length) * 92, `Embedding image ${i + 1} of ${store.items.length}...`);
      const embedded = await outPdf.embedPng(item.bytes);
      const rotated = item.rotation === 90 || item.rotation === 270;
      const effW = rotated ? embedded.height : embedded.width;
      const effH = rotated ? embedded.width : embedded.height;

      let pageW;
      let pageH;
      if (sizeMode === 'fit') {
        pageW = embedded.width + margin * 2;
        pageH = embedded.height + margin * 2;
      } else {
        const base = sizeMode === 'letter' ? PageSizes.Letter : PageSizes.A4;
        const landscape = orientMode === 'landscape' || (orientMode === 'auto' && effW > effH);
        [pageW, pageH] = landscape ? [base[1], base[0]] : [base[0], base[1]];
      }

      const page = outPdf.addPage([pageW, pageH]);
      const availW = Math.max(10, pageW - margin * 2);
      const availH = Math.max(10, pageH - margin * 2);
      const scale = Math.min(availW / embedded.width, availH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;

      page.drawImage(embedded, {
        x: (pageW - drawW) / 2,
        y: (pageH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
      if (item.rotation && sizeMode !== 'fit') {
        page.setRotation(degrees(item.rotation));
      }
    }

    setProgress(98, 'Saving PDF...');
    const bytes = await outPdf.save();
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const filename = 'oddpage-images.pdf';
    triggerDownload(blob, filename);
    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    showResult(
      `${filename} created`,
      `${store.items.length} images converted · ${formatBytes(blob.size)} · Local processing (${secs}s)`
    );
  } catch (err) {
    console.error(err);
    showAlert(`Conversion failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runImg2PdfBtn.disabled = false;
  }
}

async function runPdf2Img() {
  const store = state.byTool.pdf2img;
  if (!store.docs.size) return;
  clearAlert();
  hideResult();
  els.runPdf2ImgBtn.disabled = true;

  const t0 = performance.now();
  try {
    const docMeta = Array.from(store.docs.values())[0];
    const format = els.pdf2imgFormat.value;
    const ext = format === 'jpeg' ? 'jpg' : 'png';
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const scale = Number(els.pdf2imgScale.value);

    const { doc: pdfJsDoc, dispose } = await openPdfJsDoc(docMeta.bytes);
    const zip = new window.JSZip();
    const baseName = docMeta.name.replace(/\.pdf$/i, '');

    try {
      for (let pageNum = 1; pageNum <= pdfJsDoc.numPages; pageNum++) {
        setProgress((pageNum / pdfJsDoc.numPages) * 88, `Rendering page ${pageNum} of ${pdfJsDoc.numPages}...`);
        const { canvas } = await renderPageToCanvas(pdfJsDoc, pageNum, scale, false);
        const imgBlob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
        zip.file(`${baseName}-page-${String(pageNum).padStart(3, '0')}.${ext}`, imgBlob);
      }
    } finally {
      await dispose();
    }

    setProgress(96, 'Creating .zip archive...');
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipName = `${baseName}-images.zip`;
    triggerDownload(zipBlob, zipName);

    const secs = ((performance.now() - t0) / 1000).toFixed(2);
    showResult(
      `${zipName} exported`,
      `${docMeta.pageCount} ${ext.toUpperCase()} images · ${formatBytes(zipBlob.size)} · Local processing (${secs}s)`
    );
  } catch (err) {
    console.error(err);
    showAlert(`Image export failed: ${err?.message || 'Unexpected error'}`);
  } finally {
    hideProgress();
    els.runPdf2ImgBtn.disabled = false;
  }
}

function bindEvents() {
  els.tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      if (!tool || tool === state.activeTool) return;
      state.activeTool = tool;
      els.tabBtns.forEach((b) => {
        const active = b.dataset.tool === tool;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      clearAlert();
      hideResult();
      renderWorkspace();
    });
  });

  els.dropzone.addEventListener('click', () => els.fileInput.click());
  els.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.fileInput.click();
    }
  });
  els.addMoreBtn.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

  ['dragenter', 'dragover'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.dropzone.classList.remove('drag-over');
    });
  });
  els.dropzone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));

  els.clearBtn.addEventListener('click', () => {
    wipeToolStore(state.activeTool);
    if (state.lastExport?.url) {
      URL.revokeObjectURL(state.lastExport.url);
      state.lastExport = null;
    }
    clearAlert();
    hideResult();
    renderWorkspace();
  });

  // Split controls
  els.splitRangeInput.addEventListener('input', syncSelectionFromSplitInput);
  els.splitSelectAll.addEventListener('click', () => {
    const store = state.byTool.split;
    store.items.forEach((it) => store.selectedIds.add(it.id));
    syncSplitInputFromSelection();
    renderPageGrid();
    updateStatsText();
  });
  els.splitClearSel.addEventListener('click', () => {
    const store = state.byTool.split;
    store.selectedIds.clear();
    syncSplitInputFromSelection();
    renderPageGrid();
    updateStatsText();
  });

  // Compress mode + KB chips
  const setCompressMode = (mode) => {
    state.compressMode = mode;
    els.compressModeTargetBtn.classList.toggle('active', mode === 'target');
    els.compressModePresetBtn.classList.toggle('active', mode === 'preset');
    els.compressTargetPanel.classList.toggle('hidden', mode !== 'target');
    els.compressPresetPanel.classList.toggle('hidden', mode !== 'preset');
  };
  els.compressModeTargetBtn.addEventListener('click', () => setCompressMode('target'));
  els.compressModePresetBtn.addEventListener('click', () => setCompressMode('preset'));

  els.kbChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const kb = chip.dataset.kb;
      els.compressTargetKb.value = kb;
      els.kbChips.forEach((c) => c.classList.toggle('active', c === chip));
    });
  });
  els.compressTargetKb.addEventListener('input', () => {
    const val = els.compressTargetKb.value;
    els.kbChips.forEach((c) => c.classList.toggle('active', c.dataset.kb === val));
  });

  // Redact canvas pointer drawing
  els.redactCanvas.addEventListener('pointerdown', (e) => {
    const store = state.byTool.redact;
    if (!store.baseImageData) return;
    els.redactCanvas.setPointerCapture(e.pointerId);
    const pt = pointerEventToNormCoords(e);
    store.drawing = { startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y };
  });

  els.redactCanvas.addEventListener('pointermove', (e) => {
    const store = state.byTool.redact;
    if (!store.drawing) return;
    const pt = pointerEventToNormCoords(e);
    store.drawing.currX = pt.x;
    store.drawing.currY = pt.y;
    const preview = {
      x: Math.min(store.drawing.startX, pt.x),
      y: Math.min(store.drawing.startY, pt.y),
      w: Math.abs(pt.x - store.drawing.startX),
      h: Math.abs(pt.y - store.drawing.startY),
    };
    paintRedactBoxesOverlay(preview);
  });

  const finishRedactDraw = () => {
    const store = state.byTool.redact;
    if (!store.drawing) return;
    const box = {
      x: Math.min(store.drawing.startX, store.drawing.currX),
      y: Math.min(store.drawing.startY, store.drawing.currY),
      w: Math.abs(store.drawing.currX - store.drawing.startX),
      h: Math.abs(store.drawing.currY - store.drawing.startY),
    };
    store.drawing = null;

    if (box.w * els.redactCanvas.width >= 5 && box.h * els.redactCanvas.height >= 5) {
      const existing = store.boxesByPage.get(store.activePage) || [];
      existing.push(box);
      store.boxesByPage.set(store.activePage, existing);
      updateRedactHeader();
      renderPageGrid();
    }
    paintRedactBoxesOverlay();
  };

  els.redactCanvas.addEventListener('pointerup', finishRedactDraw);
  els.redactCanvas.addEventListener('pointercancel', finishRedactDraw);

  els.redactPrevPage.addEventListener('click', () => {
    const store = state.byTool.redact;
    if (store.activePage > 1) {
      store.activePage -= 1;
      renderPageGrid();
      renderRedactStage();
    }
  });
  els.redactNextPage.addEventListener('click', () => {
    const store = state.byTool.redact;
    if (store.activePage < store.items.length) {
      store.activePage += 1;
      renderPageGrid();
      renderRedactStage();
    }
  });
  els.redactUndoBtn.addEventListener('click', () => {
    const store = state.byTool.redact;
    const existing = store.boxesByPage.get(store.activePage) || [];
    if (existing.length) {
      existing.pop();
      store.boxesByPage.set(store.activePage, existing);
      updateRedactHeader();
      paintRedactBoxesOverlay();
      renderPageGrid();
    }
  });
  els.redactClearPageBtn.addEventListener('click', () => {
    const store = state.byTool.redact;
    store.boxesByPage.set(store.activePage, []);
    updateRedactHeader();
    paintRedactBoxesOverlay();
    renderPageGrid();
  });

  // Runners
  els.runMergeBtn.addEventListener('click', runMerge);
  els.runSplitBtn.addEventListener('click', runSplit);
  els.runCompressBtn.addEventListener('click', runCompressTarget);
  els.runCompressPresetBtn.addEventListener('click', runCompressPreset);
  els.runRedactBtn.addEventListener('click', runRedact);
  els.runImg2PdfBtn.addEventListener('click', runImg2Pdf);
  els.runPdf2ImgBtn.addEventListener('click', runPdf2Img);

  els.downloadAgainBtn.addEventListener('click', () => {
    if (!state.lastExport) return;
    const a = document.createElement('a');
    a.href = state.lastExport.url;
    a.download = state.lastExport.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  els.wipeMemoryBtn.addEventListener('click', () => {
    wipeAllMemory();
    hideResult();
    renderWorkspace();
    showAlert('All temporary files and previews wiped from browser memory.', true);
  });

  els.privacyPill.addEventListener('click', () => els.privacyModal.showModal());
  els.footerTipBtn?.addEventListener('click', () => els.tipModal.showModal());
  els.resultTipBtn?.addEventListener('click', () => els.tipModal.showModal());

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal)?.close();
    });
  });
  [els.privacyModal, els.tipModal].forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });
}

window.addEventListener('pagehide', wipeAllMemory);

if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

bindEvents();
renderWorkspace();
