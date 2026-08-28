import Link from "next/link";

/** BetIQ logo — neural-node football mark (§9). */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="11" fill="#0D1526" stroke="#1E2A44" />
        <circle cx="20" cy="9" r="3.2" fill="#00E676" />
        <circle cx="10" cy="21" r="3.2" fill="#0E7A45" />
        <circle cx="30" cy="21" r="3.2" fill="#0E7A45" />
        <circle cx="15" cy="31" r="2.6" fill="#00E676" opacity="0.85" />
        <circle cx="25" cy="31" r="2.6" fill="#00E676" opacity="0.85" />
        <path
          d="M20 12 L12 18 M20 12 L28 18 M13 24 L15 28 M27 24 L25 28 M14 22 L26 22"
          stroke="#1E2A44"
          strokeWidth="1.6"
        />
        <path d="M20 12 L20 20" stroke="#00E676" strokeWidth="1.4" opacity="0.6" />
        <circle cx="20" cy="21" r="4.6" fill="#101A30" stroke="#00E676" strokeWidth="1.4" />
        <path d="M20 17.6 l2.1 1.5 -0.8 2.4 h-2.6 l-0.8 -2.4 z" fill="#00E676" />
      </svg>
      <span className="text-xl font-black tracking-tight text-white">
        Bet<span className="text-accent">IQ</span>
      </span>
    </span>
  );
}

export function LogoLink() {
  return (
    <Link href="/" aria-label="BetIQ home">
      <Logo />
    </Link>
  );
}
