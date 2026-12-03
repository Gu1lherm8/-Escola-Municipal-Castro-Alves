// Gerador direto de arquivo .PDF (A4 Paisagem 29.7cm x 21.0cm) 100% no navegador, sem dependências externas.
// Reutiliza o XObject da imagem do Verso em todas as páginas de verso para manter o arquivo leve e rápido.

(function (global) {
  'use strict';

  const PAGE_W_PT = 841.89; // 29.7 cm
  const PAGE_H_PT = 595.28; // 21.0 cm
  const CANVAS_W = 2338;    // ~200 DPI A4 landscape
  const CANVAS_H = 1654;
  const PX_PER_CM_X = CANVAS_W / 29.7;
  const PX_PER_CM_Y = CANVAS_H / 21.0;

  const encoder = new TextEncoder();

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  function drawCmRect(ctx, img, xCm, yCm, wCm, hCm, fitMode = 'fill') {
    const dx = xCm * PX_PER_CM_X;
    const dy = yCm * PX_PER_CM_Y;
    const dw = wCm * PX_PER_CM_X;
    const dh = hCm * PX_PER_CM_Y;

    if (fitMode === 'fill' || !img.naturalWidth || !img.naturalHeight) {
      ctx.drawImage(img, dx, dy, dw, dh);
      return;
    }

    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = dw / dh;

    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();

    if (fitMode === 'contain') {
      let rw = dw;
      let rh = dh;
      if (imgRatio > boxRatio) {
        rh = dw / imgRatio;
      } else {
        rw = dh * imgRatio;
      }
      const rx = dx + (dw - rw) / 2;
      const ry = dy + (dh - rh) / 2;
      ctx.drawImage(img, rx, ry, rw, rh);
    } else if (fitMode === 'cover') {
      let rw = dw;
      let rh = dh;
      if (imgRatio > boxRatio) {
        rw = dh * imgRatio;
      } else {
        rh = dw / imgRatio;
      }
      const rx = dx + (dw - rw) / 2;
      const ry = dy + (dh - rh) / 2;
      ctx.drawImage(img, rx, ry, rw, rh);
    }
    ctx.restore();
  }

  async function canvasToJpegBytes(canvas, quality = 0.92) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  }

  function concatUint8(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }

  function assemblePdf(imageObjects, pageImageIndexes) {
    // Object 1: Catalog
    // Object 2: Pages
    // Next objects: for each unique image -> Image XObject
    // Next objects: for each page -> Page dict + Content stream
    const objects = [];

    const addObj = (chunks) => {
      const id = objects.length + 1;
      objects.push({ id, chunks: Array.isArray(chunks) ? chunks : [encoder.encode(chunks)] });
      return id;
    };

    // Reserve IDs 1 (Catalog) and 2 (Pages)
    objects.push(null, null);

    const imgObjIds = imageObjects.map((img) => {
      const header = encoder.encode(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`
      );
      const footer = encoder.encode(`\nendstream`);
      return addObj([header, img.bytes, footer]);
    });

    const pageObjIds = [];
    for (const imgIdx of pageImageIndexes) {
      const xobjId = imgObjIds[imgIdx];
      const streamStr = `q\n${PAGE_W_PT.toFixed(2)} 0 0 ${PAGE_H_PT.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
      const contentId = addObj(
        `<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream`
      );
      const pageId = addObj(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W_PT.toFixed(2)} ${PAGE_H_PT.toFixed(2)}] /Resources << /XObject << /Im0 ${xobjId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageObjIds.push(pageId);
    }

    objects[0] = {
      id: 1,
      chunks: [encoder.encode(`<< /Type /Catalog /Pages 2 0 R >>`)],
    };
    objects[1] = {
      id: 2,
      chunks: [
        encoder.encode(
          `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`
        ),
      ],
    };

    const parts = [encoder.encode('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')];
    const offsets = [0];
    let pos = parts[0].length;

    for (const obj of objects) {
      offsets.push(pos);
      const head = encoder.encode(`${obj.id} 0 obj\n`);
      const tail = encoder.encode(`\nendobj\n`);
      parts.push(head, ...obj.chunks, tail);
      pos += head.length + tail.length;
      for (const c of obj.chunks) pos += c.length;
    }

    const xrefStart = pos;
    const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
    for (let i = 1; i <= objects.length; i++) {
      xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    const trailer =
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    parts.push(encoder.encode(xrefLines.join('') + trailer));
    return concatUint8(parts);
  }

  async function buildConvitePdf(fixedUri, items, options = {}) {
    const { mode = 'duplex', fitMode = 'fill', onProgress = null } = options;

    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d', { alpha: false });

    const imageObjects = [];
    const pageImageIndexes = [];

    let backImageIdx = null;
    if (mode === 'duplex' || mode === 'back-only') {
      const [imgL, imgM, imgR] = await Promise.all([
        loadImage(fixedUri['image2.jpeg']),
        loadImage(fixedUri['image3.png']),
        loadImage(fixedUri['image1.jpeg']),
      ]);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      drawCmRect(ctx, imgL, 0.49, 0.39, 7.11, 20.37, 'fill');
      drawCmRect(ctx, imgM, 7.58, 0.42, 14.60, 20.35, 'fill');
      drawCmRect(ctx, imgR, 22.15, 0.42, 7.08, 20.34, 'fill');
      const backBytes = await canvasToJpegBytes(canvas, 0.92);
      backImageIdx = imageObjects.length;
      imageObjects.push({ width: CANVAS_W, height: CANVAS_H, bytes: backBytes });
    }

    if (mode === 'back-only') {
      pageImageIndexes.push(backImageIdx);
      return assemblePdf(imageObjects, pageImageIndexes);
    }

    const [frontL, frontR] = await Promise.all([
      loadImage(fixedUri['image4.png']),
      loadImage(fixedUri['image6.png']),
    ]);

    for (let i = 0; i < items.length; i++) {
      if (onProgress) onProgress(i + 1, items.length);
      const childImg = await loadImage(items[i].url);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      drawCmRect(ctx, frontL, 0.42, 0.25, 7.04, 20.52, 'fill');
      drawCmRect(ctx, childImg, 7.58, 0.25, 14.57, 20.52, fitMode);
      drawCmRect(ctx, frontR, 22.25, 0.24, 6.99, 20.53, 'fill');

      const frontBytes = await canvasToJpegBytes(canvas, 0.92);
      const frontIdx = imageObjects.length;
      imageObjects.push({ width: CANVAS_W, height: CANVAS_H, bytes: frontBytes });

      if (mode === 'duplex') {
        pageImageIndexes.push(backImageIdx);
      }
      pageImageIndexes.push(frontIdx);
    }

    return assemblePdf(imageObjects, pageImageIndexes);
  }

  global.ConvitePdfBuilder = {
    buildConvitePdf,
  };
})(typeof window !== 'undefined' ? window : globalThis);
