/* PDV do Brabo — gerador de ícones PWA em PNG puro (sem dependências)
   Uso: node gerar-icones.js  → cria public/icons/icon-192.png e icon-512.png */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC_TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(tipo, dados) {
  const tam = Buffer.alloc(4);
  tam.writeUInt32BE(dados.length);
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tam, corpo, crc]);
}

function png(w, h, rgba) {
  const assinatura = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;  // profundidade
  ihdr[9] = 6;  // RGBA
  const bruto = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    bruto[y * (w * 4 + 1)] = 0; // filtro none
    rgba.copy(bruto, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    assinatura,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(bruto, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function desenhar(W) {
  const s = W / 512;
  const px = Buffer.alloc(W * W * 4);
  const pinta = (x, y, cor) => {
    if (x < 0 || y < 0 || x >= W || y >= W) return;
    const o = (y * W + x) * 4;
    px[o] = cor[0];
    px[o + 1] = cor[1];
    px[o + 2] = cor[2];
    px[o + 3] = 255;
  };

  const retangulo = (x0, y0, x1, y1, cor) => {
    for (let y = Math.round(y0 * s); y < Math.round(y1 * s); y++) {
      for (let x = Math.round(x0 * s); x < Math.round(x1 * s); x++) pinta(x, y, cor);
    }
  };

  // fundo esmeralda com cantos arredondados
  const VERDE = [5, 150, 105];
  const R = 96 * s;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      let dentro = true;
      for (const [cx, cy] of [[R, R], [W - R, R], [R, W - R], [W - R, W - R]]) {
        const dx = x < R || x > W - R ? x - cx : 0;
        const dy = y < R || y > W - R ? y - cy : 0;
        if (dx * dx + dy * dy > R * R) dentro = false;
      }
      if (dentro) pinta(x, y, VERDE);
    }
  }

  const BRANCO = [255, 255, 255];
  const CINZA = [203, 213, 225];
  // cupom branco
  retangulo(166, 120, 346, 392, BRANCO);
  // serrilhado inferior do cupom
  for (let i = 0; i < 5; i++) retangulo(166 + i * 36, 392, 166 + i * 36 + 18, 408, BRANCO);
  // linhas de texto
  retangulo(190, 160, 322, 176, CINZA);
  retangulo(190, 198, 322, 214, CINZA);
  retangulo(190, 236, 274, 252, CINZA);
  // total em destaque
  retangulo(190, 300, 322, 330, [16, 185, 129]);
  retangulo(206, 310, 306, 320, BRANCO);

  return png(W, W, px);
}

const saida = path.join(__dirname, 'public', 'icons');
fs.mkdirSync(saida, { recursive: true });
for (const tamanho of [192, 512]) {
  fs.writeFileSync(path.join(saida, `icon-${tamanho}.png`), desenhar(tamanho));
  console.log(`icon-${tamanho}.png gerado`);
}
