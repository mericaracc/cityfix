import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { MAX_PHOTO_BYTES, UPLOADS_DIR } from './config.js';
import { ValidationError } from './validation.js';

/** Allowed image types and the file extension we save them with. */
const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Parses multipart forms with at most one image file. The photo stays in memory:
 * it is written to disk only after the other fields pass validation, so invalid
 * requests never leave orphan files.
 */
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
  fileFilter(req, file, callback) {
    if (file.mimetype in EXTENSIONS) {
      callback(null, true);
    } else {
      // fieldname is "photo" or "afterPhoto", so the error appears next to the right form field.
      callback(new ValidationError({ [file.fieldname]: 'Photo must be a JPG, PNG or WebP image' }));
    }
  },
});

/** Puts an optional `photo` file (a new report) on req.file. */
export const uploadPhoto = imageUpload.single('photo');

/** Puts an optional `afterPhoto` file (the fixed problem, sent with a status change) on req.file. */
export const uploadAfterPhoto = imageUpload.single('afterPhoto');

/** Saves an uploaded photo under a random name and returns its public URL. */
export async function savePhoto(file) {
  const fileName = randomUUID() + EXTENSIONS[file.mimetype];
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, fileName), file.buffer);
  return `/uploads/${fileName}`;
}

/** Deletes the file behind a photo URL; does nothing when there is no photo. */
export async function deletePhoto(photoUrl) {
  if (!photoUrl) return;
  // basename() keeps the path inside UPLOADS_DIR even if the URL were tampered with.
  await rm(path.join(UPLOADS_DIR, path.basename(photoUrl)), { force: true });
}
