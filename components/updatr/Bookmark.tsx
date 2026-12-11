/** The bookmark: a hairline flag, filled when the entry is followed. */
export function Bookmark({ on, crossed = false, size = "1em", weight = 1.5 }: { on: boolean; crossed?: boolean; size?: string; weight?: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill={on ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
      focusable="false"
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      <path d="M4 2.25H12V14L8 10.75L4 14Z" />
      {/* Crossed: taking it out of saved (the swipe's key on the Saved page). */}
      {crossed ? <path d="M2.2 13.8L13.8 2.2" fill="none" /> : null}
    </svg>
  );
}

/** The eye: watching an entry's date (the bookmark diamond's left choice), its pupil filled while watched. */
export function Eye({ on, size = "1em", weight = 1.5 }: { on: boolean; size?: string; weight?: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinejoin="miter"
      aria-hidden
      focusable="false"
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      <path d="M1.4 8C3.2 4.8 5.4 3.4 8 3.4S12.8 4.8 14.6 8C12.8 11.2 10.6 12.6 8 12.6S3.2 11.2 1.4 8Z" />
      <circle cx="8" cy="8" r="2.1" fill={on ? "currentColor" : "none"} />
    </svg>
  );
}
