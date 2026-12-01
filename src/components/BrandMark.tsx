/** EN TEC Streaming brand screen-play mark. */
export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="10" width="52" height="44" rx="13" stroke="#00CC99" strokeWidth="5.5" />
      <path d="M27 22v20l16-10-16-10Z" fill="#FFFFFF" />
      <circle cx="55.5" cy="8.5" r="4.2" fill="#35BDF2" />
    </svg>
  );
}
