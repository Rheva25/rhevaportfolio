// Generator QR Code SVG murni (ISO/IEC 18004, Byte mode, ECC Level M, Versi 1-9).
// Tanpa dependensi eksternal agar berjalan mulus di SSR dan cetak PDF.

const ECC_M_BLOCKS: [number, number, number][] = [
  // [totalCodewords, dataCodewords, ecPerBlock] (1..9, 1 block untuk 1-2, atau total dibagi rata)
  [0, 0, 0],
  [26, 16, 10], // v1: 1 block
  [44, 28, 16], // v2: 1 block
  [70, 44, 26], // v3: 1 block
  [100, 64, 18], // v4: 2 blocks (32 data, 18 ec)
  [134, 86, 24], // v5: 2 blocks (43 data, 24 ec)
  [172, 108, 16], // v6: 4 blocks (27 data, 16 ec)
  [196, 124, 18], // v7: 4 blocks (31 data, 18 ec)
  [242, 154, 22], // v8: 2x(38,22) + 2x(39,22)
  [292, 182, 22], // v9: 3x(36,22) + 2x(37,22)
];

const BLOCK_SPEC_M: Record<number, [number, number][]> = {
  1: [[16, 10]],
  2: [[28, 16]],
  3: [[44, 26]],
  4: [[32, 18], [32, 18]],
  5: [[43, 24], [43, 24]],
  6: [[27, 16], [27, 16], [27, 16], [27, 16]],
  7: [[31, 18], [31, 18], [31, 18], [31, 18]],
  8: [[38, 22], [38, 22], [39, 22], [39, 22]],
  9: [[36, 22], [36, 22], [36, 22], [37, 22], [37, 22]],
};

const ALIGN: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
};

// Tabel GF(256) dengan polinomial primitif 0x11D
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
}

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor === 0) continue;
    for (let j = 0; j < gen.length; j++) {
      res[i + j] ^= gfMul(gen[j], factor);
    }
  }
  return res.slice(data.length);
}

function encodeData(bytes: Uint8Array): { version: number; codewords: Uint8Array } {
  let version = 0;
  for (let v = 1; v <= 9; v++) {
    const capBits = ECC_M_BLOCKS[v][1] * 8;
    const neededBits = 4 + 8 + bytes.length * 8;
    if (neededBits <= capBits) {
      version = v;
      break;
    }
  }
  if (!version) throw new Error("URL terlalu panjang untuk QR Versi 1-9");

  const totalData = ECC_M_BLOCKS[version][1];
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalData * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalData);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    data[i] = byte;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < totalData; i++, p++) data[i] = pads[p % 2];

  const spec = BLOCK_SPEC_M[version];
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [dLen, eLen] of spec) {
    const slice = data.slice(offset, offset + dLen);
    offset += dLen;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, eLen));
  }

  const out: number[] = [];
  const maxD = Math.max(...spec.map((s) => s[0]));
  for (let i = 0; i < maxD; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  const maxE = Math.max(...spec.map((s) => s[1]));
  for (let i = 0; i < maxE; i++) {
    for (const blk of ecBlocks) if (i < blk.length) out.push(blk[i]);
  }

  return { version, codewords: new Uint8Array(out) };
}

function buildMatrix(version: number, codewords: Uint8Array): { size: number; grid: number[][] } {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => Array<number>(size).fill(-1));
  const reserved = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setMod = (r: number, c: number, val: number, res = true) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r][c] = val;
    if (res) reserved[r][c] = true;
  };

  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const val = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)) ? 1 : 0;
        setMod(r, c, val);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0 ? 1 : 0);
    setMod(i, 6, i % 2 === 0 ? 1 : 0);
  }

  const alignPos = ALIGN[version];
  for (const r of alignPos) {
    for (const c of alignPos) {
      if (reserved[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const val = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0) ? 1 : 0;
          setMod(r + dr, c + dc, val);
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setMod(4 * version + 9, 8, 1);
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    if (!reserved[8][size - 1 - i]) reserved[8][size - 1 - i] = true;
    if (!reserved[size - 1 - i][8]) reserved[size - 1 - i][8] = true;
  }
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        reserved[r][size - 11 + c] = true;
        reserved[size - 11 + c][r] = true;
      }
    }
  }

  // Place data bits in zig-zag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let up = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < size; i++) {
      const r = up ? size - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[r][c]) continue;
        const bit = bitIdx < totalBits ? (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1 : 0;
        bitIdx++;
        grid[r][c] = bit;
      }
    }
    up = !up;
  }

  // Format bits for ECC M (00) + mask 0..7, BCH + XOR 0x5412
  const formatBits = (mask: number) => {
    const data5 = (0b00 << 3) | mask;
    let rem = data5 << 10;
    const poly = 0b10100110111;
    for (let i = 14; i >= 10; i--) {
      if ((rem >> i) & 1) rem ^= poly << (i - 10);
    }
    return ((data5 << 10) | rem) ^ 0x5412;
  };

  const applyMask = (mask: number) => {
    const m = grid.map((row) => [...row]);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (reserved[r][c]) continue;
        let inv = false;
        if (mask === 0) inv = (r + c) % 2 === 0;
        else if (mask === 1) inv = r % 2 === 0;
        else if (mask === 2) inv = c % 3 === 0;
        else if (mask === 3) inv = (r + c) % 3 === 0;
        else if (mask === 4) inv = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
        else if (mask === 5) inv = ((r * c) % 2) + ((r * c) % 3) === 0;
        else if (mask === 6) inv = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
        else inv = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
        if (inv) m[r][c] ^= 1;
      }
    }
    const fmt = formatBits(mask);
    for (let i = 0; i < 6; i++) m[8][i] = (fmt >> (14 - i)) & 1;
    m[8][7] = (fmt >> 8) & 1;
    m[8][8] = (fmt >> 7) & 1;
    m[7][8] = (fmt >> 6) & 1;
    for (let i = 0; i < 6; i++) m[5 - i][8] = (fmt >> (5 - i)) & 1;

    for (let i = 0; i < 8; i++) m[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 0; i < 7; i++) m[size - 1 - i][8] = (fmt >> (14 - i)) & 1;
    return m;
  };

  // Pick mask with lowest run-length + balance penalty
  let bestGrid = applyMask(0);
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const g = applyMask(mask);
    let score = 0;
    let dark = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 0; c < size; c++) {
        if (g[r][c]) dark++;
        if (c > 0 && g[r][c] === g[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (g[r][c] === g[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    if (score < bestScore) {
      bestScore = score;
      bestGrid = g;
    }
  }

  return { size, grid: bestGrid };
}

/** Menghasilkan string SVG `<path>` untuk QR Code yang tajam di layar maupun cetak. */
export function qrSvgData(text: string): { size: number; path: string } {
  const bytes = new TextEncoder().encode(text);
  const { version, codewords } = encodeData(bytes);
  const { size, grid } = buildMatrix(version, codewords);
  const parts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 1) parts.push(`M${c},${r}h1v1h-1z`);
    }
  }
  return { size, path: parts.join("") };
}
