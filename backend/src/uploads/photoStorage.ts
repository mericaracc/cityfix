import { demo } from '../config.ts';
import type { RequestHandler } from 'express';
import type { ApiRequest } from '../types.ts';
import type { publicReport } from '../reports/publicReport.ts';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { stripMetadata } from './stripMetadata.ts';

type SaveResult = { status: number; report?: ReturnType<typeof publicReport>; duplicate?: boolean; error?: string };
type SaveReport = (req: ApiRequest, photo: string | null) => Promise<SaveResult>;

export const defaultUploadsDir = fileURLToPath(new URL(demo ? '../../demo-uploads/' : '../../uploads/', import.meta.url));
const invalidPhoto = { status: 400, error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };

// Only the first 12 bytes are needed. Browser names and MIME types can be wrong.
function imageExtension(header: Buffer) {
  if (header.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return '.jpg';
  if (header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return '.png';
  if (header.toString('latin1', 0, 4) === 'RIFF' && header.toString('latin1', 8, 12) === 'WEBP') {
    return '.webp';
  }
  return null;
}

async function saveCleanPhoto(uploadsDir: string, bytes: Buffer) {
  const extension = imageExtension(bytes);
  if (!extension) return null;
  const clean = stripMetadata(bytes, extension);
  if (!clean) return null;

  // Express ignores dotfiles. Publish the photo only once the write finishes.
  const name = randomUUID() + extension;
  const temporary = join(uploadsDir, '.' + name);
  const path = join(uploadsDir, name);
  try {
    await writeFile(temporary, clean);
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  return { path, url: '/uploads/' + name };
}

// Both routes return a status and a report or error. Clean up before sending
// the response so even a failed database write cannot leave an unused photo.
export function withPhoto(uploadsDir: string, field: string, saveReport: SaveReport): RequestHandler {
  mkdirSync(uploadsDir, { recursive: true });
  // Keep the bounded original in memory. Only cleaned bytes reach disk.
  const storage = multer.memoryStorage();
  const receive = multer({ storage, limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single(field);

  async function save(req: ApiRequest, uploadError: unknown) {
    if (uploadError) return invalidPhoto;
    // Multer skips JSON requests. A multipart form can also omit the photo.
    if (!req.file) return saveReport(req, null);
    const photo = await saveCleanPhoto(uploadsDir, req.file.buffer);
    if (!photo) return invalidPhoto;

    let result;
    try {
      result = await saveReport(req, photo.url);
      return result;
    } finally {
      // A duplicate returns the original report, which already has its own photo.
      if (!result?.report || result.duplicate) await rm(photo.path, { force: true });
    }
  }

  return (req, res, next) => {
    receive(req, res, async (uploadError: unknown) => {
      try {
        const { status, ...body } = await save(req, uploadError);
        res.status(status).json(body);
      } catch (error) {
        next(error);
      }
    });
  };
}
