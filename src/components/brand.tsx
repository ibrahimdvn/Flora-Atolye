export function BotanicalMark({ size = 42 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 42C20 34 26 23 34 7M20 32C13 32 8 28 7 20c7 0 13 4 16 8M25 23c-7-1-11-6-11-13 7 2 11 6 13 11M30 15c-2-6 0-10 5-13 2 5 2 9-2 14M23 29c6-6 13-7 19-6-3 7-10 11-20 10M28 20c5-5 11-7 17-6-3 6-8 9-17 10" />
      <path d="m9 22 11 8m-4-17 10 9m14 3-15 6" />
    </g>
  </svg>;
}
export function Brand() {
  return <span className="brand"><BotanicalMark /><span className="brand-name"><span>flora<span className="brand-dot">.</span></span><small>ATÖLYE</small></span></span>;
}
