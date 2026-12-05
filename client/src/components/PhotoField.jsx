import { useEffect, useRef, useState } from 'react';
import { FieldError } from './TextField.jsx';

// Optional photo upload with a preview of the chosen image.
export default function PhotoField({ file, error, onChange }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const inputRef = useRef(null);

  // Object URLs hold memory until revoked, so free the old one whenever the file changes.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleRemove() {
    inputRef.current.value = ''; // a file input's value can only be cleared, not set
    onChange(null);
  }

  const describedBy = ['photo-hint', error && 'photo-error'].filter(Boolean).join(' ');

  return (
    <div>
      <label htmlFor="photo" className="label">
        Photo <span className="font-normal text-slate-600">(optional)</span>
      </label>
      <p id="photo-hint" className="mb-1.5 text-sm text-slate-600">
        JPG, PNG or WebP, up to 3 MB. Avoid showing faces or number plates.
      </p>
      <input
        ref={inputRef}
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.files[0] ?? null)}
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-semibold file:text-teal-900 hover:file:bg-teal-100"
      />
      {error && <FieldError id="photo-error">{error}</FieldError>}
      {previewUrl && !error && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <img src={previewUrl} alt="Preview of the photo you selected" className="max-h-56 rounded-xl border border-slate-200 object-cover" />
          <button type="button" onClick={handleRemove} className="btn-secondary">
            Remove photo
          </button>
        </div>
      )}
    </div>
  );
}
