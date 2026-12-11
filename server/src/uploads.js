import { randomUUID } from 'node:crypto';
import { open, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

export const defaultUploadsDir = fileURLToPath(new URL('../uploads/', import.meta.url));
const invalidPhoto = { status: 400, error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };

// Only the first 12 bytes are needed. Browser names and MIME types can be wrong.
async function imageExtension(path) {
  const file = await open(path, 'r');
  const header = Buffer.alloc(12);
  try {
    await file.read(header);
  } finally {
    await file.close();
  }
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
  const storage = multer.diskStorage({
    destination: uploadsDir,
    filename(req, file, done) {
      // Express ignores dotfiles. Keep the upload hidden until we check it.
      const name = '.' + randomUUID();
      req.uploadPath = join(uploadsDir, name);
      done(null, name);
    },
  });
  const receive = multer({ storage, limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single(field);

  async function save(req, uploadError) {
    let result;
    try {
      if (uploadError) {
        if (uploadError.syscall) throw uploadError; // Disk errors are server errors.
        return invalidPhoto;
      }
      // Multer skips JSON requests. A multipart form can also omit the photo.
      let photo = null;
      if (req.file) {
        const extension = await imageExtension(req.file.path);
        if (!extension) return invalidPhoto;
        const name = req.file.filename.slice(1) + extension;
        const path = join(uploadsDir, name);
        await rename(req.file.path, path);
        req.uploadPath = path;
        photo = '/uploads/' + name;
      }
      result = await saveReport(req, photo);
      return result;
    } finally {
      // Multer may already have removed a partial file on a size error.
      if (!result?.report && req.uploadPath) await rm(req.uploadPath, { force: true });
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
