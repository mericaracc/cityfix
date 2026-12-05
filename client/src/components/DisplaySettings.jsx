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
      <span id="display-settings-label" className="micro sr-only sm:not-sr-only">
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
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-ink px-2.5 py-1 font-semibold ${
              on ? 'bg-ink text-paper' : 'hover:bg-white'
            }`}
          >
            {/* A tick shows the "on" state without relying on colour alone. */}
            <span
              aria-hidden="true"
              className="inline-flex h-3.5 w-3.5 items-center justify-center border border-current text-[0.625rem] leading-none"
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
