const SIZE_CLASSES = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-14 h-14',
};

export default function SchoolLogo({ size = 'md', className = '' }) {
  const dim = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="ALIF KG School Logo"
      className={`${dim} shrink-0 rounded-xl shadow-sm ${className}`}
    >
      <defs>
        <linearGradient id="alifLogoBg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <linearGradient id="alifLogoSun" x1="32" y1="10" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#alifLogoBg)" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="13"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="24" r="9.5" fill="url(#alifLogoSun)" />
      <path
        d="M32 8.5L33.4 11.4L36.6 11.8L34.3 14.1L34.8 17.3L32 15.8L29.2 17.3L29.7 14.1L27.4 11.8L30.6 11.4L32 8.5Z"
        fill="#FEF08A"
      />
      <path
        d="M32 38C32 31.5 26.8 27 21.5 27.5C21.8 33.2 26.2 37.8 32 38Z"
        fill="#A7F3D0"
      />
      <path
        d="M32 38C32 31.5 37.2 27 42.5 27.5C42.2 33.2 37.8 37.8 32 38Z"
        fill="#ECFDF5"
      />
      <path
        d="M13 38.5C13 36.8 14.4 35.6 16.1 35.9C21.8 36.9 27.4 38.6 32 41.2C36.6 38.6 42.2 36.9 47.9 35.9C49.6 35.6 51 36.8 51 38.5V48.2C51 49.7 49.9 50.9 48.4 51.1C43.1 51.7 37.2 53.3 32 55.5C26.8 53.3 20.9 51.7 15.6 51.1C14.1 50.9 13 49.7 13 48.2V38.5Z"
        fill="#FFFFFF"
      />
      <path d="M32 41.2V55.2" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 41.5C21.5 42.1 25 43.2 28 44.6" stroke="#99F6E4" strokeWidth="2" strokeLinecap="round" />
      <path d="M46 41.5C42.5 42.1 39 43.2 36 44.6" stroke="#99F6E4" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
