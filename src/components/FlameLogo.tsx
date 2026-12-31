export default function FlameLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="flame-logo-bg" x1="5" y1="3" x2="27" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFB02E" />
          <stop offset=".5" stopColor="#FF6B1A" />
          <stop offset="1" stopColor="#E0281F" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="url(#flame-logo-bg)" />
      <path
        d="M18.3 4.8c-.7 2.5-.2 4.5 1.4 6.4 1.9 2.2 3.4 4.2 3.4 7.1 0 4.2-3.2 7.5-7.3 7.5s-7.3-3.4-7.3-7.6c0-3.4 1.9-6.3 4.3-8.3-.1 2.3.7 3.8 2.4 4.5-.6-3.6.7-6.9 3.1-9.6z"
        fill="#fff"
      />
      <path
        d="M16.2 15.1c1.3 1.8 2.8 3.1 2.8 5.4 0 2.2-1.4 3.6-3.1 3.6s-3.1-1.4-3.1-3.6c0-1.5 1-2.6 2-3.7.1 1 .5 1.6 1.1 1.9 0-1.2.1-2.4.3-3.6z"
        fill="url(#flame-logo-bg)"
      />
    </svg>
  );
}
