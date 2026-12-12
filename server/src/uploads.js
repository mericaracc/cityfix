import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { stripMetadata } from './stripMetadata.js';

export const defaultUploadsDir = fileURLToPath(new URL('../uploads/', import.meta.url));
const invalidPhoto = { status: 400, error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };

// Only the first 12 bytes are needed. Browser names and MIME types can be wrong.
function imageExtension(header) {
  if (header.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return '.jpg';
  if (header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return '.png';
  if (header.toString('latin1', 0, 4) === 'RIFF' && header.toString('latin1', 8, 12) === 'WEBP') {
    return '.webp';
  }
  return null;
}

// Both routes return a status and a report or error. Clean up before sending
// the response so even a failed database write cannot leave an unused photo.
export function withPhoto(uploadsDir, field, saveReport) {
  mkdirSync(uploadsDir, { recursive: true });
  // Keep the bounded original in memory. Only cleaned bytes reach disk.
  const storage = multer.memoryStorage();
  const receive = multer({ storage, limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single(field);

  async function save(req, uploadError) {
    let result;
    let uploadPath;
    try {
      if (uploadError) return invalidPhoto;
      // Multer skips JSON requests. A multipart form can also omit the photo.
      let photo = null;
      if (req.file) {
        const extension = imageExtension(req.file.buffer);
        if (!extension) return invalidPhoto;
        const clean = stripMetadata(req.file.buffer, extension);
        if (!clean) return invalidPhoto;

        // Express ignores dotfiles. Publish the photo only once the write finishes.
        const name = randomUUID() + extension;
        uploadPath = join(uploadsDir, '.' + name);
        await writeFile(uploadPath, clean);
        const path = join(uploadsDir, name);
        await rename(uploadPath, path);
        uploadPath = path;
        photo = '/uploads/' + name;
      }
      result = await saveReport(req, photo);
      return result;
    } finally {
      // A duplicate returns the original report, which already has its own photo.
      if (uploadPath && (!result?.report || result.duplicate)) await rm(uploadPath, { force: true });
    }
  }

  return (req, res, next) => {
    receive(req, res, async uploadError => {
      try {
        const { status, ...body } = await save(req, uploadError);
        res.status(status).json(body);
      } catch (error) {
        next(error);
      }
    });
  };
}
