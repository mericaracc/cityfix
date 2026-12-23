import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stripMetadata } from '../src/uploads/stripMetadata.ts';

const hex = (text: string) => Buffer.from(text, 'hex');
const owner = Buffer.from('Exif\0\0GPS Sara');

// A one-component frame and scan, including an escaped FF in the image data.
const frame = hex('ffc0000b080001000101011100');
const scan = hex('ffda0008010100003f0012ff00e134ffd9');
const jfif = hex('ffe000104a46494600010200000100010000');

test('JPEG keeps JFIF, the frame and the entire scan while dropping APP1–APP15 and COM', () => {
  const parts = [hex('ffd8'), jfif];
  for (let marker = 0xe1; marker <= 0xef; marker++) {
    parts.push(Buffer.from([0xff, marker, 0, owner.length + 2]), owner);
  }
  parts.push(frame, hex('fffffe0010'), owner, scan);
  const clean = stripMetadata(Buffer.concat(parts), '.jpg');
  assert.deepEqual(clean, Buffer.concat([hex('ffd8'), jfif, frame, scan]));
  assert.doesNotMatch(clean.toString('latin1'), /Exif|GPS|Sara/);
});

test('JPEG preserves escaped bytes and restart markers but removes comments between scans', () => {
  const first = Buffer.concat([hex('ffd8'), frame, scan.subarray(0, 10), hex('ff00aaffd012')]);
  const original = Buffer.concat([first, hex('fffe0010'), owner, scan]);
  assert.deepEqual(stripMetadata(original, '.jpg'), Buffer.concat([first, scan]));
});

test('JPEG rejects invalid lengths, missing frames, missing scans and truncated images', () => {
  for (const segment of [hex('ffe10001'), hex('ffe1ffff'), hex('00'), hex('ffda0002')]) {
    assert.equal(stripMetadata(Buffer.concat([hex('ffd8'), frame, segment, scan]), '.jpg'), null);
  }
  assert.equal(stripMetadata(hex('ffd8ff'), '.jpg'), null);
  assert.equal(stripMetadata(Buffer.concat([hex('ffd8'), scan]), '.jpg'), null);
  assert.equal(stripMetadata(Buffer.concat([hex('ffd8'), frame, hex('ffd9')]), '.jpg'), null);
  assert.equal(stripMetadata(Buffer.concat([hex('ffd8'), frame, scan.subarray(0, -1)]), '.jpg'), null);
  assert.equal(stripMetadata(Buffer.concat([hex('ffd8'), frame, scan, owner, hex('ffd9')]), '.jpg'), null);
});

const pngHeader = hex('89504e470d0a1a0a0000000d49484452000000080000000808020000004b6d29dc');
const pixels = hex('0000000f49444154789c6364c00158869604000c80001ef4b230f1');
const iend = hex('0000000049454e44ae426082');

test('PNG drops EXIF, text and time chunks and keeps other chunks through IEND', () => {
  const resolution = hex('00000009704859730000000100000001004f25c4d6');
  const parts = [pngHeader, resolution];
  for (const type of ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']) {
    // These synthetic metadata chunks have placeholder checksums.
    parts.push(hex('0000000e'), Buffer.from(type), owner, Buffer.alloc(4));
  }
  parts.push(pixels, iend);
  const clean = stripMetadata(Buffer.concat(parts), '.png');
  assert.deepEqual(clean, Buffer.concat([pngHeader, resolution, pixels, iend]));
  assert.doesNotMatch(clean.toString('latin1'), /Exif|GPS|Sara/);
});

test('PNG rejects oversized chunks, missing image data and incomplete endings', () => {
  for (const tail of [hex('ffffffff7445587400000000'), iend, pixels, Buffer.concat([pixels, iend.subarray(0, -1)])]) {
    assert.equal(stripMetadata(Buffer.concat([pngHeader, tail]), '.png'), null);
  }
});

function webp(...chunks: Buffer[]) {
  const bytes = Buffer.concat([Buffer.from('RIFF    WEBP'), ...chunks]);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  return bytes;
}

const lossless = hex('5650384c0e0000002f07c00100071011fd0f4444ff03');

test('WebP fixes RIFF size and VP8X flags and handles odd-length chunk padding', () => {
  const header = hex('565038580a0000002c000000070000070000');
  const profile = Buffer.from('ICCP\x03\0\0\0abc\0');
  const exif = Buffer.concat([Buffer.from('EXIF\x0e\0\0\0'), owner]);
  const xmp = Buffer.from('XMP \x03\0\0\0GPS\0');
  const original = webp(header, profile, lossless, xmp, exif);
  const clean = stripMetadata(original, '.webp');
  assert.ok(clean);
  assert.equal(original[20], 0x2c);
  assert.equal(clean[20], 0x20); // Keep the ICC flag.
  assert.equal(clean.readUInt32LE(4), clean.length - 8);
  assert.doesNotMatch(clean.toString('latin1'), /Exif|GPS|Sara/);
  const expected = webp(header, profile, lossless);
  expected[20] = 0x20;
  assert.deepEqual(clean, expected);
  assert.deepEqual(stripMetadata(webp(lossless), '.webp'), webp(lossless));
});

test('WebP rejects broken RIFF sizes, short headers, missing padding and missing image data', () => {
  const shortHeader = Buffer.from('VP8X\x02\0\0\0ab');
  const unpadded = Buffer.from('XMP \x03\0\0\0GPS');
  for (const bytes of [webp(), webp(lossless).subarray(0, -1), webp(shortHeader, lossless),
    webp(lossless, unpadded), webp(lossless, hex('ff'))]) {
    assert.equal(stripMetadata(bytes, '.webp'), null);
  }
});

test('PNG with zero width or height is rejected', () => {
  for (const [at, label] of [[16, 'width'], [20, 'height']] as const) {
    const header = Buffer.from(pngHeader);
    header.writeUInt32BE(0, at);
    assert.equal(stripMetadata(Buffer.concat([header, pixels, iend]), '.png'), null, label);
  }
});

test('WebP whose image chunk is too short to hold a picture is rejected', () => {
  // One byte of "image data" used to pass because only length > 0 was checked.
  assert.equal(stripMetadata(webp(Buffer.from('VP8L\x01\0\0\0a\0')), '.webp'), null);
  assert.equal(stripMetadata(webp(Buffer.from('VP8 \x01\0\0\0a\0')), '.webp'), null);
});
