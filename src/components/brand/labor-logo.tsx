import { cn } from "@/lib/utils";

interface LaborLogoProps {
  variant?: "full" | "horizontal" | "mark";
  tone?: "default" | "on-dark";
  className?: string;
}

function CrownMark({
  className,
  colorClass = "text-gold",
}: {
  className?: string;
  colorClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 84 62"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", colorClass, className)}
      aria-hidden="true"
    >
      <circle cx="11" cy="18" r="6" fill="currentColor" />
      <circle cx="42" cy="10" r="6.5" fill="currentColor" />
      <circle cx="73" cy="18" r="6" fill="currentColor" />
      <path
        d="M11 21L26 34L42 14L58 34L73 21L66 43C65.5 44.6 64 45.7 62.3 45.7H21.7C20 45.7 18.5 44.6 18 43L11 21Z"
        fill="currentColor"
      />
      <rect x="17" y="50" width="50" height="8" rx="3" fill="currentColor" />
    </svg>
  );
}

function ShieldBase({
  className,
  colorClass = "text-gold",
}: {
  className?: string;
  colorClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 84 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", colorClass, className)}
      aria-hidden="true"
    >
      <rect x="10" y="2" width="64" height="16" rx="1.5" fill="currentColor" />
      <path d="M10 19.5H74L42 34L10 19.5Z" fill="currentColor" />
    </svg>
  );
}

export function LaborLogo({
  variant = "horizontal",
  tone = "default",
  className,
}: LaborLogoProps) {
  const brandColor = tone === "on-dark" ? "text-white" : "text-primary";
  const subtitleColor =
    tone === "on-dark" ? "text-white/80" : "text-primary/85";
  const goldColor = tone === "on-dark" ? "text-[#d5bb84]" : "text-gold";

  if (variant === "mark") {
    return (
      <div
        className={cn(
          "inline-flex items-center justify-center rounded-lg",
          className
        )}
        aria-label="Labor Consultoria"
      >
        <CrownMark className="h-7 w-7" colorClass={goldColor} />
      </div>
    );
  }

  if (variant === "full") {
    return (
      <div
        className={cn(
          "inline-flex flex-col items-center text-center select-none",
          className
        )}
      >
        <CrownMark className="mb-3 h-14 w-auto" colorClass={goldColor} />
        <span
          className={cn(
            "text-4xl font-extrabold tracking-[0.14em] leading-none",
            brandColor
          )}
        >
          LABOR
        </span>
        <span
          className={cn(
            "mt-2 text-[11px] font-semibold tracking-[0.22em] uppercase",
            subtitleColor
          )}
        >
          CONSULTORIA E RECRUTAÇÃO
        </span>
        <ShieldBase className="mt-4 h-7 w-auto" colorClass={goldColor} />
      </div>
    );
  }

  return (
    <div
      className={cn("inline-flex items-center gap-2.5 select-none", className)}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
          tone === "on-dark"
            ? "border-white/15 bg-white/10"
            : "border-border bg-gold-soft"
        )}
      >
        <CrownMark className="h-5 w-5" colorClass={goldColor} />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            "text-base font-extrabold tracking-[0.12em]",
            brandColor
          )}
        >
          LABOR
        </span>
        <span
          className={cn(
            "mt-0.5 text-[9px] font-semibold tracking-[0.14em] uppercase",
            subtitleColor
          )}
        >
          Consultoria
        </span>
      </div>
    </div>
  );
}
