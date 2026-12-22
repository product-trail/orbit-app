import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Seasonal logo switch. Flip this ONE constant to change the full lockup
 * everywhere (login, signup, reset-password, onboarding, sidebar):
 *   "default"   -> public/orbit-logo-full.png      (1200x350, the standard brand lockup)
 *   "christmas" -> public/orbit-logo-christmas.png (1200x401, festive Dec 2026 version)
 * Both files are kept in /public so reverting is a one-word change.
 */
const ACTIVE_LOGO: keyof typeof FULL_LOGOS = "christmas";

const FULL_LOGOS = {
  default: { src: "/orbit-logo-full.png", aspect: 1200 / 350 },
  christmas: { src: "/orbit-logo-christmas.png", aspect: 1200 / 401 },
} as const;

// Natural aspect ratio of the active lockup - used to derive height from a
// given width without distorting the image.
const FULL_LOGO_ASPECT = FULL_LOGOS[ACTIVE_LOGO].aspect;

type OrbitLogoProps = {
  /** "full" renders the single combined mark+wordmark lockup image.
   * "symbol" renders the ring mark only. */
  variant?: "full" | "symbol";
  /** Pixel size of the symbol (square) when variant="symbol". */
  size?: number;
  /** Pixel width of the lockup image when variant="full". */
  width?: number;
  className?: string;
};

/**
 * Orbit brand mark. `variant="full"` renders the single pre-composed
 * lockup image (see `ACTIVE_LOGO` above - ring mark + "Orbits"
 * wordmark baked into one asset by design, not text rendered alongside an
 * icon) so the wordmark's custom typography/weight always matches the
 * brand exactly. `variant="symbol"` renders just the ring mark
 * (`public/logo-mark.png`) for places too cramped for the full lockup.
 */
export function OrbitLogo({
  variant = "full",
  size = 34,
  width = 160,
  className,
}: OrbitLogoProps) {
  if (variant === "symbol") {
    return <OrbitSymbol size={size} className={className} />;
  }

  return (
    <Image
      src={FULL_LOGOS[ACTIVE_LOGO].src}
      alt="Orbits"
      width={width}
      height={Math.round(width / FULL_LOGO_ASPECT)}
      className={cn("shrink-0", className)}
      priority
    />
  );
}

export function OrbitSymbol({
  size = 34,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/logo-mark.png"
      alt="Orbits"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      priority
    />
  );
}
