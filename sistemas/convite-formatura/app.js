(function () {
  'use strict';

  const ASSETS = window.CONVITE_ASSETS;
  const fixedUri = {};
  for (const [k, v] of Object.entries(ASSETS.images)) {
    fixedUri[k] = `data:${v.mime};base64,${v.base64}`;
  }

  const state = {
    items: [
      {
        id: 'demo-1',
        name: 'Anthony Hemilton (Modelo de Exemplo)',
        fileName: 'modelo_exemplo.png',
        url: fixedUri['image5.png'],
        ext: 'png',
        file: null,
        base64Fallback: ASSETS.images['image5.png'].base64,
        isDemo: true,
      },
    ],
    selectedIndex: 0,
    viewMode: 'single', // 'single' | 'grid'
    fitMode: 'fill',    // 'fill' | 'contain' | 'cover'
    printMode: 'duplex', // 'duplex' | 'front-only'
    turmaName: 'G05 - Turma',
  };

  // DOM refs
  const el = {
    folderInput: document.getElementById('folderInput'),
    filesInput: document.getElementById('filesInput'),
    replaceSingleInput: document.getElementById('replaceSingleInput'),
    dropzone: document.getElementById('dropzone'),
    btnPickFolder: document.getElementById('btnPickFolder'),
    btnPickFiles: document.getElementById('btnPickFiles'),
    btnClearAll: document.getElementById('btnClearAll'),
    turmaInput: document.getElementById('turmaInput'),
    fitSelect: document.getElementById('fitSelect'),
    printModeSelect: document.getElementById('printModeSelect'),
    queueCount: document.getElementById('queueCount'),
    queueList: document.getElementById('queueList'),
    btnViewSingle: document.getElementById('btnViewSingle'),
    btnViewGrid: document.getElementById('btnViewGrid'),
    btnPrev: document.getElementById('btnPrev'),
    btnNext: document.getElementById('btnNext'),
    stageCounter: document.getElementById('stageCounter'),
    stageScroll: document.getElementById('stageScroll'),
    btnPrintAll: document.getElementById('btnPrintAll'),
    btnDownloadPdf: document.getElementById('btnDownloadPdf'),
    btnPrintBackOnly: document.getElementById('btnPrintBackOnly'),
    btnExportDocx: document.getElementById('btnExportDocx'),
    btnExportZip: document.getElementById('btnExportZip'),
    btnHelp: document.getElementById('btnHelp'),
    helpDialog: document.getElementById('helpDialog'),
    btnCloseHelp: document.getElementById('btnCloseHelp'),
    printRoot: document.getElementById('printRoot'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 3200);
  }

  function cleanDisplayName(fileName) {
    return fileName
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Convite sem nome';
  }

  function slugify(str) {
    return (str || 'Turma_G05')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Turma_G05';
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name);
  }

  function addFiles(fileList, replaceCurrent = false) {
    const valid = Array.from(fileList)
      .filter(isImageFile)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' }));

    if (valid.length === 0) {
      showToast('Nenhuma imagem encontrada (use PNG, JPG ou WEBP).');
      return;
    }

    if (replaceCurrent && valid.length === 1 && state.items.length > 0) {
      const target = state.items[state.selectedIndex];
      if (target && target.url && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      const f = valid[0];
      state.items[state.selectedIndex] = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanDisplayName(f.name),
        fileName: f.name,
        url: URL.createObjectURL(f),
        ext: (f.name.split('.').pop() || 'png').toLowerCase(),
        file: f,
        isDemo: false,
      };
      render();
      showToast(`Imagem do meio trocada para "${state.items[state.selectedIndex].name}".`);
      return;
    }

    // Remove demo item automatically when user loads real files
    if (state.items.length === 1 && state.items[0].isDemo) {
      state.items = [];
      state.selectedIndex = 0;
    }

    const firstNewIdx = state.items.length;
    for (const f of valid) {
      state.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanDisplayName(f.name),
        fileName: f.name,
        url: URL.createObjectURL(f),
        ext: (f.name.split('.').pop() || 'png').toLowerCase(),
        file: f,
        isDemo: false,
      });
    }

    state.selectedIndex = firstNewIdx;
    render();
    showToast(`${valid.length} ${valid.length === 1 ? 'imagem adicionada' : 'imagens adicionadas'} com sucesso.`);
  }

  function removeItem(idx) {
    const item = state.items[idx];
    if (!item) return;
    if (item.url && item.url.startsWith('blob:')) {
      URL.revokeObjectURL(item.url);
    }
    state.items.splice(idx, 1);
    if (state.selectedIndex >= state.items.length) {
      state.selectedIndex = Math.max(0, state.items.length - 1);
    }
    render();
  }

  function clearAll() {
    for (const item of state.items) {
      if (item.url && item.url.startsWith('blob:')) {
        URL.revokeObjectURL(item.url);
      }
    }
    state.items = [];
    state.selectedIndex = 0;
    render();
    showToast('Lista limpa. Adicione as imagens da próxima turma.');
  }

  function renderQueue() {
    const count = state.items.length;
    el.queueCount.textContent = `${count} ${count === 1 ? 'convite' : 'convites'}`;
    el.btnClearAll.disabled = count === 0;
    el.btnPrintAll.disabled = count === 0;
    el.btnDownloadPdf.disabled = count === 0;
    el.btnExportDocx.disabled = count === 0;
    el.btnExportZip.disabled = count === 0;

    if (count === 0) {
      el.queueList.innerHTML = `<div class="queue-empty">Nenhuma foto carregada ainda.<br>Clique em <strong>Pasta (fotos)</strong> ou arraste as imagens aqui.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    state.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = `queue-item${idx === state.selectedIndex ? ' is-selected' : ''}`;
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');

      const img = document.createElement('img');
      img.className = 'queue-thumb';
      img.src = item.url;
      img.alt = item.name;
      img.loading = 'lazy';

      const meta = document.createElement('div');
      meta.className = 'queue-meta';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'queue-name';
      nameSpan.textContent = item.name;
      const subSpan = document.createElement('span');
      subSpan.className = 'queue-sub';
      subSpan.textContent = item.isDemo ? 'Exemplo travado' : `#${idx + 1} · ${item.fileName}`;
      meta.append(nameSpan, subSpan);

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'queue-remove';
      rm.title = 'Remover da lista';
      rm.setAttribute('aria-label', `Remover ${item.name}`);
      rm.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
      rm.addEventListener('click', (e) => {
        e.stopPropagation();
        removeItem(idx);
      });

      row.addEventListener('click', () => {
        state.selectedIndex = idx;
        render();
      });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          state.selectedIndex = idx;
          render();
        }
      });

      row.append(img, meta, rm);
      frag.appendChild(row);
    });

    el.queueList.innerHTML = '';
    el.queueList.appendChild(frag);
  }

  function createFrontSheet(item, interactive = true) {
    const sheet = document.createElement('div');
    sheet.className = 'a4-sheet';

    const leftImg = document.createElement('img');
    leftImg.className = 'panel-img frente-left';
    leftImg.src = fixedUri['image4.png'];
    leftImg.alt = 'Espaço Colibri e Data 14/12 (fixo)';

    const rightImg = document.createElement('img');
    rightImg.className = 'panel-img frente-right';
    rightImg.src = fixedUri['image6.png'];
    rightImg.alt = 'Horário 14h e Conto com você (fixo)';

    const midSlot = document.createElement('div');
    midSlot.className = 'frente-mid-slot';

    const midImg = document.createElement('img');
    midImg.src = item.url;
    midImg.alt = item.name;
    midImg.style.objectFit = state.fitMode;
    midSlot.appendChild(midImg);

    if (interactive) {
      const overlay = document.createElement('div');
      overlay.className = 'slot-overlay';
      overlay.innerHTML = `
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        <span>Clique ou solte outra imagem aqui para trocar só o meio</span>
      `;
      midSlot.appendChild(overlay);

      midSlot.addEventListener('click', () => el.replaceSingleInput.click());
      midSlot.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        midSlot.classList.add('is-dragover');
      });
      midSlot.addEventListener('dragleave', () => midSlot.classList.remove('is-dragover'));
      midSlot.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        midSlot.classList.remove('is-dragover');
        if (e.dataTransfer?.files?.length) {
          addFiles(e.dataTransfer.files, true);
        }
      });
    }

    sheet.append(leftImg, midSlot, rightImg);

    return sheet;
  }

  function createBackSheet() {
    const sheet = document.createElement('div');
    sheet.className = 'a4-sheet';

    const leftImg = document.createElement('img');
    leftImg.className = 'panel-img verso-left';
    leftImg.src = fixedUri['image2.jpeg'];
    leftImg.alt = 'Fundo esquerdo do verso (fixo)';

    const midImg = document.createElement('img');
    midImg.className = 'panel-img verso-mid';
    midImg.src = fixedUri['image3.png'];
    midImg.alt = 'Capa Escola Municipal João Edson Pereira de Carvalho (fixo)';

    const rightImg = document.createElement('img');
    rightImg.className = 'panel-img verso-right';
    rightImg.src = fixedUri['image1.jpeg'];
    rightImg.alt = 'Fundo direito do verso (fixo)';

    sheet.append(leftImg, midImg, rightImg);

    return sheet;
  }

  function renderStage() {
    const count = state.items.length;
    el.btnViewSingle.classList.toggle('is-active', state.viewMode === 'single');
    el.btnViewGrid.classList.toggle('is-active', state.viewMode === 'grid');

    el.btnPrev.disabled = count <= 1 || state.selectedIndex === 0;
    el.btnNext.disabled = count <= 1 || state.selectedIndex >= count - 1;
    el.stageCounter.textContent = count === 0 ? '0 de 0' : `${state.selectedIndex + 1} de ${count}`;

    el.stageScroll.innerHTML = '';

    if (count === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'preview-stack';
      emptyBox.innerHTML = `
        <div class="notice-bar is-info">
          <span>Os dois lados fixos e o verso da escola já estão travados. Adicione as imagens das crianças na barra à esquerda para montar todos os convites de uma vez.</span>
        </div>
      `;
      const backWrap = document.createElement('div');
      backWrap.className = 'sheet-wrapper';
      backWrap.innerHTML = `
        <div class="sheet-header">
          <div class="sheet-title">
            <span>Verso do Convite (Escola)</span>
            <span class="badge-locked">Travado · Não muda</span>
          </div>
        </div>
      `;
      backWrap.appendChild(createBackSheet());
      emptyBox.appendChild(backWrap);
      el.stageScroll.appendChild(emptyBox);
      return;
    }

    if (state.viewMode === 'grid') {
      const grid = document.createElement('div');
      grid.className = 'gallery-grid';
      state.items.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = `gallery-card${idx === state.selectedIndex ? ' is-selected' : ''}`;
        const preview = createFrontSheet(item, false);
        const foot = document.createElement('div');
        foot.className = 'gallery-card-foot';
        const title = document.createElement('span');
        title.textContent = `#${idx + 1} · ${item.name}`;
        title.style.overflow = 'hidden';
        title.style.textOverflow = 'ellipsis';
        title.style.whiteSpace = 'nowrap';

        const pickBtn = document.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'btn btn-sm';
        pickBtn.textContent = 'Abrir';
        pickBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.selectedIndex = idx;
          state.viewMode = 'single';
          render();
        });

        card.addEventListener('click', () => {
          state.selectedIndex = idx;
          state.viewMode = 'single';
          render();
        });

        foot.append(title, pickBtn);
        card.append(preview, foot);
        grid.appendChild(card);
      });
      el.stageScroll.appendChild(grid);
      return;
    }

    // Single view
    const current = state.items[state.selectedIndex];
    const stack = document.createElement('div');
    stack.className = 'preview-stack';

    if (current.isDemo) {
      const warn = document.createElement('div');
      warn.className = 'notice-bar';
      warn.innerHTML = `
        <span><strong>Modelo pronto de exemplo:</strong> os cantos (Espaço Colibri, Data 14/12, Horário 14h) e o Verso ficam intocáveis. Selecione a pasta <strong>fotos</strong> para substituir tudo em lote!</span>
      `;
      stack.appendChild(warn);
    } else if (count > 50) {
      const tip = document.createElement('div');
      tip.className = 'notice-bar is-info';
      tip.innerHTML = `
        <span><strong>${count} convites carregados!</strong> Dica: se sua impressora for comum, imprima uma turma (~25 a 35 fotos) por vez para ficar fácil de organizar.</span>
      `;
      stack.appendChild(tip);
    }

    // Frente
    const frontWrap = document.createElement('div');
    frontWrap.className = 'sheet-wrapper';
    frontWrap.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title">
          <span>Frente — ${current.name}</span>
          <span class="badge-locked">Cantos travados</span>
          <span class="badge-editable">Só o meio muda</span>
        </div>
      </div>
    `;
    frontWrap.appendChild(createFrontSheet(current, true));

    // Verso
    const backWrap = document.createElement('div');
    backWrap.className = 'sheet-wrapper';
    backWrap.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title">
          <span>Verso da Folha (Igual para todas as turmas)</span>
          <span class="badge-locked">Travado · Não muda</span>
        </div>
      </div>
    `;
    backWrap.appendChild(createBackSheet());

    stack.append(frontWrap, backWrap);
    el.stageScroll.appendChild(stack);
  }

  function render() {
    renderQueue();
    renderStage();
  }

  // Print helpers
  function makePrintBackPage() {
    const page = document.createElement('div');
    page.className = 'print-page';
    const l = document.createElement('img');
    l.className = 'p-verso-left';
    l.src = fixedUri['image2.jpeg'];
    const m = document.createElement('img');
    m.className = 'p-verso-mid';
    m.src = fixedUri['image3.png'];
    const r = document.createElement('img');
    r.className = 'p-verso-right';
    r.src = fixedUri['image1.jpeg'];
    page.append(l, m, r);
    return page;
  }

  function makePrintFrontPage(item) {
    const page = document.createElement('div');
    page.className = 'print-page';
    const l = document.createElement('img');
    l.className = 'p-frente-left';
    l.src = fixedUri['image4.png'];
    const m = document.createElement('img');
    m.className = 'p-frente-mid';
    m.src = item.url;
    m.style.objectFit = state.fitMode;
    const r = document.createElement('img');
    r.className = 'p-frente-right';
    r.src = fixedUri['image6.png'];
    page.append(l, m, r);
    return page;
  }

  async function waitImagesDecoded(container) {
    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((res) => {
          img.onload = res;
          img.onerror = res;
        });
      })
    );
  }

  async function runPrint(modeOverride = null) {
    const mode = modeOverride || state.printMode;
    if (mode !== 'back-only' && state.items.length === 0) {
      showToast('Adicione pelo menos uma imagem antes de imprimir.');
      return;
    }

    el.printRoot.innerHTML = '';
    if (mode === 'back-only') {
      el.printRoot.appendChild(makePrintBackPage());
    } else {
      for (const item of state.items) {
        if (mode === 'duplex') {
          el.printRoot.appendChild(makePrintBackPage());
        }
        el.printRoot.appendChild(makePrintFrontPage(item));
      }
    }

    const oldTitle = document.title;
    const suffix = mode === 'back-only' ? 'Verso_Fixo' : slugify(state.turmaName);
    document.title = `Convites_${suffix}`;

    await waitImagesDecoded(el.printRoot);
    window.print();
    setTimeout(() => {
      document.title = oldTitle;
    }, 500);
  }

  // Convert file/url to Word-compatible PNG/JPEG bytes
  async function itemToWordImage(item) {
    if (!item.file) {
      return {
        name: item.name,
        ext: item.ext || 'png',
        bytes: window.ConviteDocxBuilder.base64ToUint8(item.base64Fallback),
      };
    }

    const ext = (item.ext || 'png').toLowerCase();
    if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') {
      const buf = await item.file.arrayBuffer();
      return {
        name: item.name,
        ext: ext === 'jpg' ? 'jpeg' : ext,
        bytes: new Uint8Array(buf),
      };
    }

    // Convert WEBP / BMP / GIF to PNG for universal Word compatibility
    const img = new Image();
    img.src = item.url;
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    const buf = await blob.arrayBuffer();
    return {
      name: item.name,
      ext: 'png',
      bytes: new Uint8Array(buf),
    };
  }

  function downloadUint8(bytes, fileName, mime) {
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function exportPdfFile() {
    if (state.items.length === 0) return;
    const labelSpan = el.btnDownloadPdf.querySelector('span');
    const originalText = labelSpan ? labelSpan.textContent : 'Baixar PDF';
    el.btnDownloadPdf.disabled = true;
    if (labelSpan) labelSpan.textContent = 'Gerando PDF...';

    try {
      const pdfBytes = await window.ConvitePdfBuilder.buildConvitePdf(fixedUri, state.items, {
        mode: state.printMode,
        fitMode: state.fitMode,
        onProgress: (done, total) => {
          if (labelSpan) labelSpan.textContent = `Gerando PDF (${done}/${total})...`;
        },
      });
      const fileName = `Convites_${slugify(state.turmaName)}.pdf`;
      downloadUint8(pdfBytes, fileName, 'application/pdf');
      showToast(`PDF ${fileName} baixado com sucesso!`);
    } catch (err) {
      console.error(err);
      showToast('Erro ao gerar o PDF. Tente dividir em turmas menores.');
    } finally {
      el.btnDownloadPdf.disabled = state.items.length === 0;
      if (labelSpan) labelSpan.textContent = originalText;
    }
  }

  async function exportSingleDocx() {
    if (state.items.length === 0) return;
    const originalText = el.btnExportDocx.textContent;
    el.btnExportDocx.disabled = true;
    el.btnExportDocx.textContent = 'Montando Word...';

    try {
      const prepared = [];
      for (const item of state.items) {
        prepared.push(await itemToWordImage(item));
      }
      const docxBytes = window.ConviteDocxBuilder.buildConviteDocx(
        ASSETS,
        prepared,
        state.printMode
      );
      const fileName = `Convites_${slugify(state.turmaName)}.docx`;
      downloadUint8(
        docxBytes,
        fileName,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      showToast(`Arquivo ${fileName} baixado com ${prepared.length} convite(s)!`);
    } catch (err) {
      console.error(err);
      showToast('Erro ao gerar o arquivo Word. Tente dividir em turmas menores.');
    } finally {
      el.btnExportDocx.disabled = state.items.length === 0;
      el.btnExportDocx.textContent = originalText;
    }
  }

  async function exportZipOfDocx() {
    if (state.items.length === 0) return;
    const originalText = el.btnExportZip.textContent;
    el.btnExportZip.disabled = true;
    el.btnExportZip.textContent = 'Gerando ZIP...';

    try {
      const zipEntries = [];
      const usedNames = new Map();
      for (let i = 0; i < state.items.length; i++) {
        const prepared = await itemToWordImage(state.items[i]);
        const docxBytes = window.ConviteDocxBuilder.buildConviteDocx(
          ASSETS,
          [prepared],
          state.printMode
        );
        let base = slugify(state.items[i].name);
        const count = (usedNames.get(base) || 0) + 1;
        usedNames.set(base, count);
        if (count > 1) base = `${base}_${count}`;
        zipEntries.push({
          name: `${String(i + 1).padStart(3, '0')}_${base}.docx`,
          data: docxBytes,
        });
      }
      const zipBytes = window.ConviteDocxBuilder.buildZip(zipEntries);
      const zipName = `Convites_${slugify(state.turmaName)}_individuais.zip`;
      downloadUint8(zipBytes, zipName, 'application/zip');
      showToast(`Pacote ${zipName} baixado!`);
    } catch (err) {
      console.error(err);
      showToast('Erro ao gerar o pacote ZIP.');
    } finally {
      el.btnExportZip.disabled = state.items.length === 0;
      el.btnExportZip.textContent = originalText;
    }
  }

  // Event bindings
  el.btnPickFolder.addEventListener('click', () => el.folderInput.click());
  el.btnPickFiles.addEventListener('click', () => el.filesInput.click());
  el.folderInput.addEventListener('change', (e) => {
    if (e.target.files?.length) addFiles(e.target.files, false);
    e.target.value = '';
  });
  el.filesInput.addEventListener('change', (e) => {
    if (e.target.files?.length) addFiles(e.target.files, false);
    e.target.value = '';
  });
  el.replaceSingleInput.addEventListener('change', (e) => {
    if (e.target.files?.length) addFiles(e.target.files, true);
    e.target.value = '';
  });

  el.btnClearAll.addEventListener('click', clearAll);

  el.turmaInput.addEventListener('input', (e) => {
    state.turmaName = e.target.value;
  });
  el.fitSelect.addEventListener('change', (e) => {
    state.fitMode = e.target.value;
    renderStage();
  });
  el.printModeSelect.addEventListener('change', (e) => {
    state.printMode = e.target.value;
  });

  el.btnViewSingle.addEventListener('click', () => {
    state.viewMode = 'single';
    renderStage();
  });
  el.btnViewGrid.addEventListener('click', () => {
    state.viewMode = 'grid';
    renderStage();
  });
  el.btnPrev.addEventListener('click', () => {
    if (state.selectedIndex > 0) {
      state.selectedIndex--;
      render();
    }
  });
  el.btnNext.addEventListener('click', () => {
    if (state.selectedIndex < state.items.length - 1) {
      state.selectedIndex++;
      render();
    }
  });

  el.btnPrintAll.addEventListener('click', () => runPrint());
  el.btnDownloadPdf.addEventListener('click', exportPdfFile);
  el.btnPrintBackOnly.addEventListener('click', () => runPrint('back-only'));
  el.btnExportDocx.addEventListener('click', exportSingleDocx);
  el.btnExportZip.addEventListener('click', exportZipOfDocx);

  el.btnHelp.addEventListener('click', () => el.helpDialog.showModal());
  el.btnCloseHelp.addEventListener('click', () => el.helpDialog.close());
  el.helpDialog.addEventListener('click', (e) => {
    if (e.target === el.helpDialog) el.helpDialog.close();
  });

  // Drag & drop on dropzone and window
  el.dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.dropzone.classList.add('is-dragover');
  });
  el.dropzone.addEventListener('dragleave', () => {
    el.dropzone.classList.remove('is-dragover');
  });
  el.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    el.dropzone.classList.remove('is-dragover');
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files, false);
  });

  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files, false);
  });

  // Paste from clipboard (Ctrl+V)
  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files = [];
    for (const it of items) {
      if (it.kind === 'file' && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) addFiles(files, false);
  });

  // Keyboard navigation between children
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (state.selectedIndex < state.items.length - 1) {
        e.preventDefault();
        state.selectedIndex++;
        render();
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      if (state.selectedIndex > 0) {
        e.preventDefault();
        state.selectedIndex--;
        render();
      }
    }
  });

  render();
})();
