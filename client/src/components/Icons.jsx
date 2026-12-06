// Small inline SVG icons (Lucide-style strokes). They are always decorative:
// aria-hidden, because the text next to them carries the meaning.

function Svg({ className = 'h-5 w-5', children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

// The brand mark: a red rounded square with a white tick.
export function LogoMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      <rect width="32" height="32" rx="8" fill="#C4161C" />
      <path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RoadIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 21 8 3M20 21 16 3M12 4v2M12 10v3M12 17v3" />
    </Svg>
  );
}

function GarbageIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6" />
    </Svg>
  );
}

function StreetlightIcon(props) {
  return (
    <Svg {...props}>
      <path d="M8 21h6M11 21V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1M15 6h6l-1 3h-4z" />
    </Svg>
  );
}

function AccessibilityIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="4" r="1.5" />
      <path d="M12 7v6h5l2 6M12 10h5M9 10.5a6 6 0 1 0 7.5 8" />
    </Svg>
  );
}

function OtherIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 2 2 20h20z" />
      <path d="M12 9v4M12 17h.01" />
    </Svg>
  );
}

function OpenIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
    </Svg>
  );
}

function InProgressIcon(props) {
  return (
    <Svg {...props}>
      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
    </Svg>
  );
}

function ResolvedIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </Svg>
  );
}

function RejectedIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m15 9-6 6M9 9l6 6" />
    </Svg>
  );
}

export function HandIcon(props) {
  return (
    <Svg {...props}>
      <path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15" />
    </Svg>
  );
}

export function CopyIcon(props) {
  return (
    <Svg {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </Svg>
  );
}

export function PinIcon(props) {
  return (
    <Svg {...props}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </Svg>
  );
}

export function CommentIcon(props) {
  return (
    <Svg {...props}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </Svg>
  );
}

export function AlertIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </Svg>
  );
}

export function UserIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Svg>
  );
}

export function ChevronDownIcon(props) {
  return (
    <Svg {...props}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function MenuIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Svg>
  );
}

export function SearchIcon(props) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Svg>
  );
}

// Staff sidebar icons.
export function OverviewIcon(props) {
  return (
    <Svg {...props}>
      <path d="M3 12 12 4l9 8M5 10v10h14V10" />
    </Svg>
  );
}

export function QueueIcon(props) {
  return (
    <Svg {...props}>
      <path d="M4 6h16M4 12h16M4 18h10" />
    </Svg>
  );
}

export function DistrictsIcon(props) {
  return (
    <Svg {...props}>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
    </Svg>
  );
}

export function DownloadIcon(props) {
  return (
    <Svg {...props}>
      <path d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" />
    </Svg>
  );
}

export function ArrowLeftIcon(props) {
  return (
    <Svg {...props}>
      <path d="M19 12H5m6-6-6 6 6 6" />
    </Svg>
  );
}

const CATEGORY_ICONS = {
  road: RoadIcon,
  garbage: GarbageIcon,
  streetlight: StreetlightIcon,
  accessibility: AccessibilityIcon,
  other: OtherIcon,
};

const STATUS_ICONS = {
  open: OpenIcon,
  in_progress: InProgressIcon,
  resolved: ResolvedIcon,
  rejected: RejectedIcon,
};

const DISTRICT_STATE_ICONS = {
  needs_attention: AlertIcon,
  in_hand: InProgressIcon,
  clear: ResolvedIcon,
};

export function DistrictStateIcon({ state, className }) {
  const Icon = DISTRICT_STATE_ICONS[state] ?? InProgressIcon;
  return <Icon className={className} />;
}

export function CategoryIcon({ category, className }) {
  const Icon = CATEGORY_ICONS[category] ?? OtherIcon;
  return <Icon className={className} />;
}

export function StatusIcon({ status, className }) {
  const Icon = STATUS_ICONS[status] ?? OpenIcon;
  return <Icon className={className} />;
}
