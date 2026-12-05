import useDisplaySettings from '../hooks/useDisplaySettings.js';

const OPTIONS = [
  { name: 'highContrast', label: 'High contrast' },
  { name: 'largeText', label: 'Larger text' },
];

// Two toggle buttons: a screen reader hears "High contrast, toggle button, pressed / not pressed".
export default function DisplaySettings() {
  const { settings, toggle } = useDisplaySettings();

  return (
    <div role="group" aria-labelledby="display-settings-label" className="flex flex-wrap items-center justify-end gap-1.5 text-sm">
      {/* Hidden visually on small phones to save width; screen readers still hear it. */}
      <span id="display-settings-label" className="sr-only font-semibold text-slate-700 sm:not-sr-only">
        Display
      </span>
      {OPTIONS.map((option) => {
        const on = settings[option.name];
        return (
          <button
            key={option.name}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(option.name)}
            className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
              on ? 'border-teal-800 bg-teal-800 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-teal-700'
            }`}
          >
            {/* A tick shows the "on" state without relying on colour alone. */}
            <span
              aria-hidden="true"
              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[0.625rem] leading-none"
            >
              {on ? '✓' : ''}
            </span>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
