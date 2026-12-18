export default function SparkleIcon({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sparkleGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
      </defs>
      <path
        d="M18 2C18.9 10.6 25.4 17.1 34 18C25.4 18.9 18.9 25.4 18 34C17.1 25.4 10.6 18.9 2 18C10.6 17.1 17.1 10.6 18 2Z"
        fill="url(#sparkleGrad)"
      />
    </svg>
  );
}
