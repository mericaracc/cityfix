import multer from 'multer';
import { MAX_PHOTO_BYTES } from '../config.js';
import { ValidationError } from '../validation.js';

/** Answers any request that no route handled. */
export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

/** Turns a multer error (file too big, wrong field) into a readable message. */
function photoErrorMessage(error) {
  if (error.code === 'LIMIT_FILE_SIZE') return `Photo must be ${MAX_PHOTO_BYTES / 1024 / 1024} MB or smaller`;
  return error.message;
}

/**
 * Central error handler. Express 5 sends errors thrown in (async) route
 * handlers here automatically. Express recognises it as an error handler
 * because it takes four arguments, so `next` must stay even though it is unused.
 */
// eslint-disable-next-line no-unused-vars -- Express needs all four arguments to treat this as an error handler
export function errorHandler(error, req, res, next) {
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message, details: error.details });
  }
  if (error instanceof multer.MulterError) {
    // error.field names the file field ("photo" or "afterPhoto") when multer knows it.
    const field = error.field || 'photo';
    return res.status(400).json({ error: 'Validation failed', details: { [field]: photoErrorMessage(error) } });
  }
  // Client errors raised by Express itself, e.g. malformed JSON (400) or a too-large body (413).
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.expose ? error.message : 'Bad request' });
  }
  // Anything else is a bug: log the details on the server, never send them to the client.
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}
