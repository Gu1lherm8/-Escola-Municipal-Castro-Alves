// Gerador puro em JavaScript de arquivos .ZIP (STORE) e .DOCX (Word) sem dependências externas.
// Mantém 100% das posições, margens e imagens fixas do arquivo original CONVITE FORMATURA MONTAGEM.docx.

(function (global) {
  'use strict';

  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  const textEncoder = new TextEncoder();

  function toUint8(data) {
    if (data instanceof Uint8Array) return data;
    return textEncoder.encode(String(data));
  }

  function base64ToUint8(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
    const dosDate = ((((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate())) & 0xffff;

    for (const entry of entries) {
      const nameBytes = textEncoder.encode(entry.name);
      const dataBytes = toUint8(entry.data);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true);      // STORE
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of localParts) { out.set(p, pos); pos += p.length; }
    for (const p of centralParts) { out.set(p, pos); pos += p.length; }
    out.set(eocd, pos);
    return out;
  }

  function drawingAnchor({ id, name, rId, relativeH, posX, posY, cx, cy, zOrder, behindDoc }) {
    return `<w:r><w:rPr><w:noProof/><w:lang w:eastAsia="pt-BR"/></w:rPr><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="${zOrder}" behindDoc="${behindDoc}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="${relativeH}"><wp:posOffset>${posX}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>${posY}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="${name}"/><pic:cNvPicPr><a:picLocks noChangeAspect="1" noChangeArrowheads="1"/></pic:cNvPicPr></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}" cstate="print"><a:extLst><a:ext uri="{28A0092B-C50C-407E-A947-70E740481C1C}"><a14:useLocalDpi xmlns:a14="http://schemas.microsoft.com/office/drawing/2010/main" val="0"/></a:ext></a:extLst></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr bwMode="auto"><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></pic:spPr></pic:pic></a:graphicData></a:graphic><wp14:sizeRelH relativeFrom="margin"><wp14:pctWidth>0</wp14:pctWidth></wp14:sizeRelH><wp14:sizeRelV relativeFrom="margin"><wp14:pctHeight>0</wp14:pctHeight></wp14:sizeRelV></wp:anchor></w:drawing></w:r>`;
  }

  function buildBackParagraph(nextId, addPageBreak) {
    const rightFlap = drawingAnchor({
      id: nextId(), name: 'Verso Direito', rId: 'rId4',
      relativeH: 'column', posX: 7075805, posY: -927735, cx: 2547454, cy: 7324090,
      zOrder: 251664384, behindDoc: 0,
    });
    const leftFlap = drawingAnchor({
      id: nextId(), name: 'Verso Esquerdo', rId: 'rId5',
      relativeH: 'column', posX: -721995, posY: -940435, cx: 2560218, cy: 7334885,
      zOrder: 251662336, behindDoc: 0,
    });
    const centerCover = drawingAnchor({
      id: nextId(), name: 'Verso Escola', rId: 'rId6',
      relativeH: 'column', posX: 1830705, posY: -927735, cx: 5257165, cy: 7324725,
      zOrder: 251661312, behindDoc: 0,
    });
    const br = addPageBreak ? '<w:r><w:br w:type="page"/></w:r>' : '';
    return `<w:p>${rightFlap}${leftFlap}${centerCover}${br}</w:p>`;
  }

  function buildFrontParagraph(nextId, childRId, addPageBreak) {
    const leftFlap = drawingAnchor({
      id: nextId(), name: 'Frente Local Data', rId: 'rId7',
      relativeH: 'column', posX: -747395, posY: -991235, cx: 2534920, cy: 7388225,
      zOrder: 251659264, behindDoc: 1,
    });
    const centerChild = drawingAnchor({
      id: nextId(), name: 'Convite Crianca', rId: childRId,
      relativeH: 'margin', posX: 1830705, posY: -991235, cx: 5245100, cy: 7388225,
      zOrder: 251658240, behindDoc: 0,
    });
    const rightFlap = drawingAnchor({
      id: nextId(), name: 'Frente Horario', rId: 'rId9',
      relativeH: 'column', posX: 7110730, posY: -994410, cx: 2515870, cy: 7390130,
      zOrder: 251660288, behindDoc: 1,
    });
    const br = addPageBreak ? '<w:r><w:br w:type="page"/></w:r>' : '';
    return `<w:p>${leftFlap}${centerChild}${rightFlap}${br}</w:p>`;
  }

  function buildConviteDocx(assets, children, mode = 'duplex') {
    let shapeId = 100;
    const nextId = () => shapeId++;

    const paragraphs = [];
    const childRels = [];
    const childEntries = [];

    if (mode === 'back-only') {
      paragraphs.push(buildBackParagraph(nextId, false));
    } else {
      children.forEach((child, idx) => {
        const isLast = idx === children.length - 1;
        const rId = `rIdChild${idx + 1}`;
        const ext = (child.ext || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
        const mediaName = `media/child_${idx + 1}.${ext}`;

        childRels.push(
          `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${mediaName}"/>`
        );
        childEntries.push({
          name: `word/${mediaName}`,
          data: child.bytes,
        });

        if (mode === 'duplex') {
          paragraphs.push(buildBackParagraph(nextId, true));
          paragraphs.push(buildFrontParagraph(nextId, rId, !isLast));
        } else {
          paragraphs.push(buildFrontParagraph(nextId, rId, !isLast));
        }
      });
    }

    const documentXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14 w15 wp14">` +
      `<w:body>` +
      paragraphs.join('') +
      `<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1701" w:right="1417" w:bottom="1701" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/><w:cols w:space="708"/><w:docGrid w:linePitch="360"/></w:sectPr>` +
      `</w:body></w:document>`;

    const relsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>` +
      `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/webSettings" Target="webSettings.xml"/>` +
      `<Relationship Id="rId10" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>` +
      `<Relationship Id="rId11" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>` +
      `<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.jpeg"/>` +
      `<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image2.jpeg"/>` +
      `<Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image3.png"/>` +
      `<Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image4.png"/>` +
      `<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image6.png"/>` +
      childRels.join('') +
      `</Relationships>`;

    const entries = [];
    for (const [name, content] of Object.entries(assets.templateParts)) {
      entries.push({ name, data: content });
    }
    const fixedMedia = ['image1.jpeg', 'image2.jpeg', 'image3.png', 'image4.png', 'image6.png'];
    for (const m of fixedMedia) {
      entries.push({
        name: `word/media/${m}`,
        data: base64ToUint8(assets.images[m].base64),
      });
    }
    entries.push({ name: 'word/document.xml', data: documentXml });
    entries.push({ name: 'word/_rels/document.xml.rels', data: relsXml });
    for (const ce of childEntries) {
      entries.push(ce);
    }

    return buildZip(entries);
  }

  global.ConviteDocxBuilder = {
    buildZip,
    buildConviteDocx,
    base64ToUint8,
  };
})(typeof window !== 'undefined' ? window : globalThis);
