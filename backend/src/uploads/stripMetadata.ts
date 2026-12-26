// photoStorage.ts already checked the signature. Return null for broken structure
// so the caller can reject the upload without saving any of its bytes.
export function stripMetadata(bytes: Buffer, extension: string) {
  if (extension === '.jpg') return stripJpeg(bytes);
  if (extension === '.png') return stripPng(bytes);
  if (extension === '.webp') return stripWebp(bytes);
  return null;
}

function isFrameMarker(marker: number) {
  return marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
}

// Escaped FF bytes and restart markers belong to the compressed scan.
// The next real marker may start another header in a progressive JPEG.
function findScanEnd(bytes: Buffer, start: number) {
  let end = bytes.indexOf(0xff, start);
  while (end !== -1) {
    const next = bytes[end + 1];
    if (next !== 0 && (next < 0xd0 || next > 0xd7)) break;
    end = bytes.indexOf(0xff, end + 2);
  }
  return end;
}

function stripJpeg(bytes: Buffer) {
  const clean = Buffer.alloc(bytes.length);
  let written = bytes.copy(clean, 0, 0, 2); // Start of Image
  let offset = 2;
  let hasFrame = false;
  let hasScan = false;
  while (offset < bytes.length) {
    const start = offset;
    if (bytes[offset] !== 0xff) return null;
    while (bytes[offset] === 0xff) offset++; // Extra fill bytes are allowed.
    const marker = bytes[offset++];
    if (marker === 0xd9) { // End of Image
      if (!hasScan || offset !== bytes.length) return null;
      written += bytes.copy(clean, written, start, offset);
      return clean.subarray(0, written);
    }
    if (offset + 2 > bytes.length || marker < 0xc0 || (marker >= 0xd0 && marker <= 0xd8)) return null;

    // The length includes its own two bytes, but excludes the marker.
    const length = bytes.readUInt16BE(offset);
    let end = offset + length;
    if (length < 2 || end > bytes.length) return null;
    // Frame and scan headers list their color components.
    if (isFrameMarker(marker)) {
      if (length < 11 || length !== 8 + 3 * bytes[offset + 7]) return null;
      hasFrame = true;
    }
    if (marker === 0xda) { // Start of Scan
      if (!hasFrame || length < 8 || length !== 6 + 2 * bytes[offset + 2]) return null;
      const scanStart = end;
      end = findScanEnd(bytes, scanStart);
      if (end <= scanStart) return null;
      hasScan = true;
    }
    // Keep APP0 (JFIF), skip APP1–APP15 and comments.
    const privateApp = marker >= 0xe1 && marker <= 0xef;
    if (!privateApp && marker !== 0xfe) written += bytes.copy(clean, written, start, end);
    offset = end;
  }
  return null;
}

function stripPng(bytes: Buffer) {
  const clean = Buffer.alloc(bytes.length);
  let written = bytes.copy(clean, 0, 0, 8); // PNG signature
  const metadata = ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'];
  let offset = 8;
  let hasData = false;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('latin1', offset + 4, offset + 8);
    // Copy complete chunks including length, type and the original checksum.
    const end = offset + 12 + length;
    if (end > bytes.length) return null;
    if (offset === 8 && type !== 'IHDR') return null;
    if (type === 'IHDR' && (offset !== 8 || length !== 13)) return null;
    // IHDR starts with width and height; an image without pixels is not a photo.
    if (type === 'IHDR' && (bytes.readUInt32BE(offset + 8) === 0 || bytes.readUInt32BE(offset + 12) === 0)) return null;
    if (type === 'IDAT' && length > 0) hasData = true;
    if (!metadata.includes(type)) written += bytes.copy(clean, written, offset, end);
    if (type === 'IEND') {
      if (!hasData || length !== 0 || end !== bytes.length) return null;
      return clean.subarray(0, written);
    }
    offset = end;
  }
  return null;
}

function stripWebp(bytes: Buffer) {
  if (bytes.length < 12 || bytes.readUInt32LE(4) !== bytes.length - 8) return null;
  const clean = Buffer.alloc(bytes.length);
  let written = bytes.copy(clean, 0, 0, 12);
  let offset = 12;
  let hasImage = false;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) return null;
    const type = bytes.toString('latin1', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const end = offset + 8 + length + (length % 2); // RIFF pads odd chunks.
    if (end > bytes.length) return null;
    if (type === 'VP8X' && (offset !== 12 || length !== 10)) return null;
    // Each image chunk starts with a fixed header (VP8 10 bytes, VP8L 5, ANMF 16),
    // so anything shorter cannot hold a picture.
    const minimum = { 'VP8 ': 10, VP8L: 5, ANMF: 16 }[type];
    if (minimum && length >= minimum) hasImage = true;
    if (type !== 'EXIF' && type !== 'XMP ') written += bytes.copy(clean, written, offset, end);
    offset = end;
  }
  if (!hasImage) return null;
  clean.writeUInt32LE(written - 8, 4);
  // The first byte of an extended header holds the EXIF and XMP flags.
  if (clean.toString('latin1', 12, 16) === 'VP8X') clean[20] &= ~(0x08 | 0x04);
  return clean.subarray(0, written);
}
