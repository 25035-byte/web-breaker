export function DetectiveGlyph({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11.5 21.5h25l-2.7-8.2a4.2 4.2 0 0 0-4-2.8H18.2a4.2 4.2 0 0 0-4 2.8l-2.7 8.2Z"
        fill="currentColor"
      />
      <path
        d="M9.5 21.5h29a2.1 2.1 0 0 1 0 4.2h-29a2.1 2.1 0 0 1 0-4.2Z"
        fill="currentColor"
        opacity=".78"
      />
      <path
        d="M16.4 26.5h15.2v5.8c0 3.8-3.4 6.9-7.6 6.9s-7.6-3.1-7.6-6.9v-5.8Z"
        fill="currentColor"
        opacity=".92"
      />
      <circle cx="20.2" cy="32.2" r="1.5" fill="#241b4d" />
      <circle cx="27.8" cy="32.2" r="1.5" fill="#241b4d" />
      <path
        d="M20.8 36.2c1.9 1.4 4.5 1.4 6.4 0"
        fill="none"
        stroke="#241b4d"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="34.6" cy="35.5" r="5.1" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path
        d="m38.4 39.2 4.3 4.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SendIcon({ size = 18, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m21 3-7.5 18-3.6-7.9L2 9.6 21 3Z" />
      <path d="m9.9 13.1 4.4-4.4" />
    </svg>
  );
}

export function ClockIcon({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </svg>
  );
}

export function PasteIcon({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="8" y="3" width="8" height="4" rx="1.5" />
      <path d="M16 5h2.2A1.8 1.8 0 0 1 20 6.8v12.4a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19.2V6.8A1.8 1.8 0 0 1 5.8 5H8" />
      <path d="M8.5 12h7M8.5 16h4.5" />
    </svg>
  );
}

export function ExitIcon({ size = 16, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2" />
      <path d="M9 12h11M16 8l4 4-4 4" />
    </svg>
  );
}

export function RestartIcon({ size = 17, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4.6 8.8A8.5 8.5 0 1 1 3.5 14" />
      <path d="M4.6 3.8v5h5" />
    </svg>
  );
}

export function SparkIcon({ size = 15, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3.2c.6 4.8 2.3 6.5 7.1 7.1-4.8.6-6.5 2.3-7.1 7.1-.6-4.8-2.3-6.5-7.1-7.1 4.8-.6 6.5-2.3 7.1-7.1Z" />
      <path d="M19 16.5c.2 1.7.9 2.4 2.6 2.6-1.7.2-2.4.9-2.6 2.6-.2-1.7-.9-2.4-2.6-2.6 1.7-.2 2.4-.9 2.6-2.6Z" />
    </svg>
  );
}

export function CheckIcon({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m5 12 4.2 4.2L19 6.5" />
    </svg>
  );
}

export function HumanMark({ className = '' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <circle cx="16" cy="9.5" r="5" fill="currentColor" />
      <path
        d="M5.5 27c.8-5.8 5.2-9.5 10.5-9.5S25.7 21.2 26.5 27"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AiMark({ className = '' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect x="6" y="6" width="20" height="20" rx="5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M11 16h10M16 11v10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="1.9" fill="currentColor" />
    </svg>
  );
}

export function QuestionMark({ className = '' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path
        d="M10.3 11.2a6.2 6.2 0 1 1 9.7 5.2c-2.4 1.5-4 2.8-4 5.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <circle cx="16" cy="26" r="2" fill="currentColor" />
    </svg>
  );
}

export function ShieldIcon({ size = 14, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3 5 6v5.3c0 4.5 2.8 7.8 7 9.7 4.2-1.9 7-5.2 7-9.7V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
