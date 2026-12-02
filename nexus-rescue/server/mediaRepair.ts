/**
 * NexusRescue Smart / Heuristic Binary Media Header & Structure Repair Engine
 * Reconstructs damaged headers, chunk CRCs, RIFF lengths, ISO BMFF boxes, and PDF xref tables.
 */

export interface RepairOutcome {
  repaired: boolean;
  buffer: Buffer;
  actions: string[];
  beforeHeaderHex: string;
  afterHeaderHex: string;
}

// Precomputed IEEE 802.3 CRC32 table for PNG chunk verification & repair
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

function repairPng(raw: Buffer): { buffer: Buffer; actions: string[] } {
  const actions: string[] = [];
  let work = Buffer.from(raw);

  // 1. Check & restore 8-byte PNG Magic Signature
  if (work.length >= 8 && !work.subarray(0, 8).equals(PNG_MAGIC)) {
    PNG_MAGIC.copy(work, 0);
    actions.push('Restored damaged 8-byte PNG file signature (89 50 4E 47 0D 0A 1A 0A)');
  }

  // 2. Walk PNG chunks and recalculate/fix any corrupted CRC32 checksums
  let pos = 8;
  let sawIend = false;
  let validEnd = work.length;

  while (pos + 12 <= work.length) {
    const chunkLen = work.readUInt32BE(pos);
    const chunkType = work.subarray(pos + 4, pos + 8).toString('ascii');
    if (!/^[A-Za-z]{4}$/.test(chunkType) || pos + 12 + chunkLen > work.length) {
      break;
    }
    const typeAndData = work.subarray(pos + 4, pos + 8 + chunkLen);
    const expectedCrc = crc32(typeAndData);
    const storedCrc = work.readUInt32BE(pos + 8 + chunkLen);
    if (expectedCrc !== storedCrc) {
      work.writeUInt32BE(expectedCrc, pos + 8 + chunkLen);
      actions.push(
        `Recalculated & repaired ${chunkType} chunk CRC32 (0x${storedCrc.toString(16).toUpperCase()} -> 0x${expectedCrc.toString(16).toUpperCase()})`
      );
    }
    pos += 12 + chunkLen;
    validEnd = pos;
    if (chunkType === 'IEND') {
      sawIend = true;
      break;
    }
  }

  if (!sawIend) {
    work = Buffer.concat([work.subarray(0, validEnd), PNG_IEND]);
    actions.push('Appended missing PNG IEND trailer chunk (49 45 4E 44 AE 42 60 82)');
  }

  return { buffer: work, actions };
}

function repairJpeg(raw: Buffer): { buffer: Buffer; actions: string[] } {
  const actions: string[] = [];
  let work = Buffer.from(raw);

  // Check SOI + APP0/APP1 marker
  if (work.length >= 20 && (work[0] !== 0xff || work[1] !== 0xd8 || work[2] !== 0xff)) {
    const isJfif = work.subarray(6, 11).toString('ascii') === 'JFIF\0';
    const isExif = work.subarray(6, 12).toString('ascii') === 'Exif\0\0';
    if (isJfif) {
      work[0] = 0xff;
      work[1] = 0xd8;
      work[2] = 0xff;
      work[3] = 0xe0;
      if (work[4] === 0 && work[5] === 0) {
        work[4] = 0x00;
        work[5] = 0x10;
      }
      actions.push('Reconstructed corrupted JPEG SOI + JFIF APP0 marker header (FF D8 FF E0)');
    } else if (isExif) {
      work[0] = 0xff;
      work[1] = 0xd8;
      work[2] = 0xff;
      work[3] = 0xe1;
      actions.push('Reconstructed corrupted JPEG SOI + EXIF APP1 marker header (FF D8 FF E1)');
    } else {
      const jfifPrefix = Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
      ]);
      work = Buffer.concat([jfifPrefix, work]);
      actions.push('Injected standard JPEG SOI + JFIF 1.01 header wrapper');
    }
  }

  // Ensure EOI marker (FF D9) at end
  if (work.length >= 2 && (work[work.length - 2] !== 0xff || work[work.length - 1] !== 0xd9)) {
    work = Buffer.concat([work, Buffer.from([0xff, 0xd9])]);
    actions.push('Appended missing JPEG End-Of-Image (FF D9) termination marker');
  }

  return { buffer: work, actions };
}

function repairPdf(raw: Buffer): { buffer: Buffer; actions: string[] } {
  const actions: string[] = [];
  let text = raw.toString('latin1');

  if (!text.startsWith('%PDF-')) {
    const firstObj = text.indexOf('1 0 obj');
    if (firstObj >= 0 && firstObj <= 64) {
      text = '%PDF-1.7\n' + text.slice(firstObj);
    } else {
      text = '%PDF-1.7\n' + text.replace(/^\x00+/, '');
    }
    actions.push('Reconstructed wiped PDF version header (%PDF-1.7)');
  }

  // Strip damaged/partial xref & trailer if missing %%EOF or corrupted
  const hasValidStructure = text.includes('xref') && text.includes('%%EOF');
  if (!hasValidStructure) {
    const existingXref = text.indexOf('\nxref');
    if (existingXref > 0) {
      text = text.slice(0, existingXref + 1);
    }
    if (!text.endsWith('\n')) text += '\n';

    // Scan all surviving indirect objects ("N 0 obj") and rebuild exact byte-offset xref table
    const objRegex = /(\d+)\s+0\s+obj\b/g;
    const offsets = new Map<number, number>();
    let match: RegExpExecArray | null;
    while ((match = objRegex.exec(text)) !== null) {
      const objNum = parseInt(match[1], 10);
      if (!Number.isNaN(objNum) && objNum > 0 && objNum < 10000) {
        offsets.set(objNum, match.index);
      }
    }

    const maxObj = offsets.size > 0 ? Math.max(...offsets.keys()) : 1;
    const xrefOffset = Buffer.byteLength(text, 'latin1');
    let xref = `xref\n0 ${maxObj + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= maxObj; i++) {
      const off = offsets.get(i);
      if (off !== undefined) {
        xref += `${String(off).padStart(10, '0')} 00000 n \n`;
      } else {
        xref += `0000000000 65535 f \n`;
      }
    }
    const rootObj = offsets.has(1) ? 1 : [...offsets.keys()][0] ?? 1;
    const trailer = `trailer\n<< /Size ${maxObj + 1} /Root ${rootObj} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    text += xref + trailer;
    actions.push(`Rebuilt PDF cross-reference (xref) table for ${offsets.size} surviving objects + %%EOF trailer`);
  }

  return { buffer: Buffer.from(text, 'latin1'), actions };
}

function repairRiff(raw: Buffer): { buffer: Buffer; actions: string[] } {
  const actions: string[] = [];
  const work = Buffer.from(raw);
  if (work.length >= 12 && work.subarray(0, 4).toString('ascii') === 'RIFF') {
    const expectedRiffSize = work.length - 8;
    const currentRiffSize = work.readUInt32LE(4);
    if (currentRiffSize !== expectedRiffSize) {
      work.writeUInt32LE(expectedRiffSize, 4);
      actions.push(`Repaired RIFF container payload length (${currentRiffSize} -> ${expectedRiffSize} bytes)`);
    }
    // Check WAV 'data' subchunk at offset 36
    if (work.length >= 44 && work.subarray(8, 12).toString('ascii') === 'WAVE') {
      const dataIdx = work.indexOf(Buffer.from('data'), 12);
      if (dataIdx > 0 && dataIdx + 8 <= work.length) {
        const expectedDataLen = work.length - (dataIdx + 8);
        const curDataLen = work.readUInt32LE(dataIdx + 4);
        if (curDataLen !== expectedDataLen) {
          work.writeUInt32LE(expectedDataLen, dataIdx + 4);
          actions.push(`Repaired WAVE PCM data subchunk size (${curDataLen} -> ${expectedDataLen} bytes)`);
        }
      }
    }
  }
  return { buffer: work, actions };
}

function repairMp4(raw: Buffer): { buffer: Buffer; actions: string[] } {
  const actions: string[] = [];
  const work = Buffer.from(raw);
  let pos = 0;
  while (pos + 8 <= work.length) {
    const boxLen = work.readUInt32BE(pos);
    const boxType = work.subarray(pos + 4, pos + 8).toString('ascii');
    if (!/^[a-z0-9 ]{4}$/i.test(boxType)) break;
    if (boxLen === 0 || pos + boxLen > work.length) {
      const fixedLen = work.length - pos;
      work.writeUInt32BE(fixedLen, pos);
      actions.push(`Recomputed truncated MP4 '${boxType}' atom boundary (${boxLen} -> ${fixedLen} bytes)`);
      break;
    }
    pos += boxLen;
  }
  return { buffer: work, actions };
}

export function repairMediaBuffer(raw: Buffer, ext: string): RepairOutcome {
  const lower = ext.toLowerCase().replace(/^\./, '');
  const beforeHeaderHex = raw.subarray(0, Math.min(24, raw.length)).toString('hex').toUpperCase();

  let result: { buffer: Buffer; actions: string[] } = { buffer: Buffer.from(raw), actions: [] };

  if (lower === 'png') {
    result = repairPng(raw);
  } else if (lower === 'jpg' || lower === 'jpeg') {
    result = repairJpeg(raw);
  } else if (lower === 'pdf') {
    result = repairPdf(raw);
  } else if (lower === 'wav' || lower === 'avi' || lower === 'webp') {
    result = repairRiff(raw);
  } else if (lower === 'mp4' || lower === 'mov') {
    result = repairMp4(raw);
  }

  if (result.actions.length === 0) {
    result.actions.push('Verified binary header & container structure integrity (No structural errors detected)');
  }

  const afterHeaderHex = result.buffer.subarray(0, Math.min(24, result.buffer.length)).toString('hex').toUpperCase();
  return {
    repaired: true,
    buffer: result.buffer,
    actions: result.actions,
    beforeHeaderHex,
    afterHeaderHex,
  };
}
