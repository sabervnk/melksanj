const encoder = new TextEncoder();
const svgNamespace = 'http://www.w3.org/2000/svg';
const sheetWidth = 680;
const sheetStyles = `
  * {box-sizing:border-box}
  .sheet {width:${sheetWidth}px;padding:32px;background:#f8f6f4;color:#192936;
    font:400 16px/1.65 "Melksanj Report",sans-serif;text-align:start}
  .sheet :is(h2,h3,h4,p) {margin:0}
  .sheet .stageBar {display:none}
  .sheet .resultTitle {padding-block-end:15px;margin-block-end:17px;border-block-end:1px solid #ded7d2}
  .sheet h2 {font-size:28px;line-height:1.4;color:#823622}
  .sheet h3 {font-size:18px}
  .sheet h4 {font-size:15px;color:#823622}
  .sheet .resultMain,.sheet .figure,.sheet .scenario,.sheet .warning,.sheet .note {
    padding:14px 16px;border:1px solid #e1d9d3;border-radius:12px;background:#fff
  }
  .sheet .resultMain {background:#f6e9e2;padding:17px 19px;margin-block-end:12px}
  .sheet .resultMain span,.sheet .amountLabel {display:block;margin-block-end:4px;color:#435561;font-size:15px}
  .sheet .resultMain strong {font-size:34px;color:#823622}
  .sheet .figure strong {font-size:23px}
  .sheet :is(.resultMain,.figure) strong,.sheet .compareSummary b {
    line-height:1.3;font-variant-numeric:tabular-nums;overflow-wrap:anywhere
  }
  .sheet :is(.resultMain,.figure) small {margin-inline-start:6px;color:#435561;font-size:13px}
  .sheet .figures {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-block-end:12px}
  .sheet .row {display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);
    align-items:baseline;gap:12px;padding-block:8px;border-block-end:1px solid #e5dfda;overflow-wrap:anywhere}
  .sheet .row b {text-align:end;white-space:pre-wrap}
  .sheet .feeStatus {display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:10px;
    margin-block:10px;padding:10px 12px;border-radius:10px;border:1px solid #c6cfd6;
    border-inline-start:4px solid currentColor;background:#eef2f5;color:#314653;overflow-wrap:anywhere}
  .sheet .feeStatus .icon {width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.6}
  .sheet .feeStatus strong {display:block}
  .sheet .feeStatus--above {background:#fff0ef;color:#9c2428;border-color:#e8a5a3;border-inline-start-color:currentColor}
  .sheet .feeStatus--below {background:#e8f6ee;color:#175d44;border-color:#8bc2a9;border-inline-start-color:currentColor}
  .sheet .feeStatus[data-benchmark] {gap:3px 10px}
  .sheet .feeStatus[data-benchmark=above] {background:#ffe6cb;color:#71390d;border-color:#e1a97a;border-inline-start-color:currentColor}
  .sheet .feeStatus[data-benchmark=below] {background:#d7f1e9;color:#12534e;border-color:#81bbaa;border-inline-start-color:currentColor}
  .sheet .feeStatusIcon {grid-row:span 2;display:grid;place-items:center;width:33px;height:33px;border-radius:8px;background:#ffffff65}
  .sheet .feeStatusDifference {font-size:14px}
  .sheet .feeStatusDifference b {font-size:18px;font-variant-numeric:tabular-nums}
  .sheet .compareSummary {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
  .sheet .compareSummary b {color:#823622}
  .sheet .scenarios {display:grid;gap:10px;margin-block-start:12px}
  .sheet .bestOffer {border-color:#c98e77}
  .sheet .scenario .row:last-child {border-block-end:0}
  .sheet .amenityResult {margin-block-start:6px}
  .sheet .warning {display:flex;gap:10px;margin-block-end:10px;background:#fff3dc;color:#5d390e}
  .sheet .warning strong {display:block}
  .sheet .warning .icon {width:20px;height:20px;flex:none;stroke:currentColor;fill:none;stroke-width:1.6}
  .sheet .warning a {color:inherit}
  .sheet .note {margin-block-start:12px;color:#435561;font-size:14px}
  .sheet .exportSources {margin-block-start:12px;font-size:12px;overflow-wrap:anywhere;color:#435561}
  .sheet .exportSources p {direction:ltr;text-align:left}
  .sheet .exportBrand {display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;
    gap:4px 16px;margin-block-start:18px;padding-block-start:12px;border-block-start:1px solid #ded7d2;
    color:#435561;font-size:13px;overflow-wrap:anywhere}
  .sheet .exportBrand strong {color:#823622}
`;

function asDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function loadFont() {
  const response = await fetch(new URL('./vazirmatn.woff2', import.meta.url));
  if (!response.ok) throw new Error('Result font unavailable');
  const blob = await response.blob();
  const font = await new FontFace('Melksanj Report', await blob.arrayBuffer(), {weight:'100 900'}).load();
  return {font, data:await asDataUrl(blob)};
}

async function rasterize(card) {
  const {font, data} = await loadFont();
  const host = document.createElement('div');
  host.inert = true;
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;top:0;left:-10000px;pointer-events:none';
  const shadow = host.attachShadow({mode:'closed'});
  const style = document.createElement('style');
  style.textContent = sheetStyles;
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.dir = card.dir === 'rtl' ? 'rtl' : 'ltr';
  sheet.lang = card.lang;
  sheet.append(card);
  shadow.append(style, sheet);
  document.fonts.add(font);
  document.body.append(host);

  let height, breaks, svg;
  try {
    const top = sheet.getBoundingClientRect().top;
    height = Math.ceil(sheet.getBoundingClientRect().height);
    breaks = [...sheet.querySelectorAll('.resultTitle,.resultMain,.figures,.feeStatus,.row,.warning,.note,.exportSources p,.exportBrand')]
      .map(node => Math.ceil(node.getBoundingClientRect().bottom - top));
    const container = document.createElement('div');
    container.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    const embeddedStyle = document.createElement('style');
    embeddedStyle.textContent = `@font-face{font-family:"Melksanj Report";src:url("${data}") format("woff2");font-weight:100 900}${sheetStyles}`;
    container.append(embeddedStyle, sheet.cloneNode(true));
    const root = document.createElementNS(svgNamespace, 'svg');
    root.setAttribute('width', sheetWidth);
    root.setAttribute('height', height);
    const foreign = document.createElementNS(svgNamespace, 'foreignObject');
    foreign.setAttribute('width', '100%');
    foreign.setAttribute('height', '100%');
    foreign.append(container);
    root.append(foreign);
    svg = new XMLSerializer().serializeToString(root);
  } finally {
    host.remove();
    document.fonts.delete(font);
  }

  const image = new Image();
  const loaded = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('Could not render result card'));
  });
  image.src = await asDataUrl(new Blob([svg], {type:'image/svg+xml;charset=utf-8'}));
  await loaded;
  const scale = Math.min(2.5, 8192 / height, Math.sqrt(12000000 / (sheetWidth * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(sheetWidth * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (!ctx.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data[3]) {
    throw new Error('The browser rendered an empty result card');
  }
  return {canvas, breaks:breaks.map(y => Math.round(y * canvas.height / height)).sort((a,b) => a-b)};
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode result image')), type, quality);
  });
}

const page = {width:595.28, height:841.89, margin:28};

async function pdfPages({canvas, breaks}) {
  const width = page.width - 2 * page.margin;
  const scale = width / canvas.width;
  const limit = Math.floor((page.height - 2 * page.margin) / scale);
  const pages = [];
  let from = 0;
  while (from < canvas.height) {
    const max = Math.min(from + limit, canvas.height);
    const to = max === canvas.height ? max : breaks.findLast(point => point > from && point <= max) ?? max;
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = to - from;
    const ctx = slice.getContext('2d');
    ctx.fillStyle = '#f8f6f4';
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, from, slice.width, slice.height, 0, 0, slice.width, slice.height);
    const image = new Uint8Array(await (await canvasBlob(slice, 'image/jpeg', 0.96)).arrayBuffer());
    pages.push({image, width, height:slice.height * scale, pixelsWide:slice.width, pixelsHigh:slice.height});
    from = to;
  }
  return pages;
}

async function resultPdf(result) {
  const pages = await pdfPages(result);
  const chunks = [];
  const offsets = [0];
  let length = 0;
  const append = data => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (...parts) => {
    offsets.push(length);
    append(`${offsets.length - 1} 0 obj\n`);
    parts.forEach(append);
    append('\nendobj\n');
  };
  append('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${3 + index * 3} 0 R`).join(' ')}] >>`);
  pages.forEach(({image, width, height, pixelsWide, pixelsHigh}, index) => {
    const id = 3 + index * 3;
    const bottom = page.height - page.margin - height;
    const commands = `q ${width.toFixed(2)} 0 0 ${height.toFixed(2)} ${page.margin} ${bottom.toFixed(2)} cm /Card Do Q\n`;
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Resources << /XObject << /Card ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`);
    object(`<< /Type /XObject /Subtype /Image /Width ${pixelsWide} /Height ${pixelsHigh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`, image, '\nendstream');
    object(`<< /Length ${commands.length} >>\nstream\n`, commands, 'endstream');
  });
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach(offset => append(`${String(offset).padStart(10, '0')} 00000 n \n`));
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, {type:'application/pdf'});
}

export async function downloadResult(card, {format}) {
  const result = await rasterize(card);
  const blob = format === 'pdf' ? await resultPdf(result) : await canvasBlob(result.canvas, 'image/png');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `melksanj-result.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
