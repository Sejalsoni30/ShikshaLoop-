export function BrandLogo({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-16 w-16'
  };

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${sizes[size] || sizes.md} ${className}`}
    >
      <defs>
        <linearGradient id="slBadgeGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#slBadgeGrad)" />
      {/* Learning Loop Arc + Forward Mastery Arrow */}
      <path
        d="M35.5 22.5C34.7 15.8 29 11 22.2 11.4C15.5 11.8 10.6 17.5 11.4 24.3C12.2 31.1 18.2 35.8 25 35.2C28.8 34.8 32 32.8 34 29.8"
        stroke="#6EE7B7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M31.5 22.8L35.8 24.2L37.4 19.9"
        stroke="#A7F3D0"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Open Book / Insight Spark Inside the Loop */}
      <path
        d="M17.5 20.5C19.8 19.6 22 20 23.5 21.4C25 20 27.2 19.6 29.5 20.5V28.3C27.2 27.5 25 27.9 23.5 29.2C22 27.9 19.8 27.5 17.5 28.3V20.5Z"
        fill="#FFFFFF"
      />
      <circle cx="23.5" cy="17" r="1.8" fill="#FDE68A" />
    </svg>
  );
}
