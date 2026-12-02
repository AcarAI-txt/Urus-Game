interface WarriorPawnProps {
  seat: number;
  color: string;
  name: string;
  isCurrent?: boolean;
  isMe?: boolean;
  hopping?: boolean;
  size?: "board" | "badge";
}

/**
 * 4 farkli Turk savasci figuru:
 * 0: Boru Han — Bork Migferli & Baltali Alp
 * 1: Tomris Hatun — Saka Kralicesi Baslikli & Yayli Okcu
 * 2: Alp Er Tunga — Kalkanli & Egri Kilicli Noyan
 * 3: Bilge Kagan — Imperial Tacli & Tuglu Kagan
 */
export function WarriorPawn({
  seat,
  color,
  name,
  isCurrent = false,
  isMe = false,
  hopping = false,
  size = "board",
}: WarriorPawnProps) {
  const variant = ((seat % 5) + 5) % 5;
  const dims =
    size === "badge"
      ? "h-4 w-4"
      : "h-[14px] w-[14px] sm:h-[21px] sm:w-[21px]";

  return (
    <span
      title={isMe ? `${name} (SEN)` : name}
      className={`warrior-pawn relative inline-flex shrink-0 items-center justify-center transition-transform duration-200 ${dims} ${
        hopping ? "pawn-hop" : ""
      } ${isCurrent ? "scale-115 z-[2]" : ""}`}
      style={{
        filter: isCurrent
          ? "drop-shadow(0 0 4px rgba(251,191,36,0.95)) drop-shadow(0 1px 2px rgba(0,0,0,0.95))"
          : isMe
            ? "drop-shadow(0 0 3px rgba(255,255,255,0.85)) drop-shadow(0 1px 2px rgba(0,0,0,0.95))"
            : "drop-shadow(0 1px 2px rgba(0,0,0,0.95))",
      }}
    >
      {size === "board" && isMe && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] rounded-full border border-white/85 bg-white/10"
        />
      )}
      <svg viewBox="0 0 32 32" className="h-full w-full overflow-visible" aria-hidden="true">
        {/* Pelerin / Govde */}
        <path
          d="M7 29 C7 21 10 18 16 18 C22 18 25 21 25 29 Z"
          fill={color}
          stroke="#0f0905"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Zirh kemer detayi */}
        <path d="M10 24 H22" stroke="#f5d076" strokeWidth="1.4" strokeLinecap="round" />

        {variant === 0 && (
          <>
            {/* Börü Han: Sivri Türk Tolgası & Balta */}
            <path d="M25 6 V27" stroke="#c8b08a" strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M25 7 C29 7 30 11 29 14 L25 13 Z"
              fill="#e5e7eb"
              stroke="#0f0905"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="13" r="4.2" fill="#ebd2ad" stroke="#0f0905" strokeWidth="1.3" />
            <path
              d="M10.5 13 C11 7 13.5 3.5 16 2 C18.5 3.5 21 7 21.5 13 Z"
              fill={color}
              stroke="#0f0905"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M10 13 H22" stroke="#f5d076" strokeWidth="2.1" strokeLinecap="round" />
          </>
        )}

        {variant === 1 && (
          <>
            {/* Tomris Hatun: Saka Yüksek Başlığı & Yay */}
            <path
              d="M24 7 C28 11 28 21 24 25"
              fill="none"
              stroke="#f5d076"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path d="M24 7 L24 25" stroke="#ebd7b2" strokeWidth="0.9" />
            <circle cx="15.5" cy="13" r="4.1" fill="#ebd2ad" stroke="#0f0905" strokeWidth="1.3" />
            <path
              d="M11 12 L13 3 L15.5 6.5 L18 3 L20 12 Z"
              fill="#f5d076"
              stroke="#0f0905"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path d="M10.5 12 H20.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {variant === 2 && (
          <>
            {/* Alp Er Tunga: Kalkan & Eğri Kılıç */}
            <path
              d="M24 21 C26 16 28 11 27 6"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <circle cx="16" cy="13" r="4.1" fill="#ebd2ad" stroke="#0f0905" strokeWidth="1.3" />
            <path
              d="M11 12.5 C11 8 13.5 5 16 5 C18.5 5 21 8 21 12.5 Z"
              fill="#94a3b8"
              stroke="#0f0905"
              strokeWidth="1.3"
            />
            <path d="M16 5 L14 1.5 L18 3.5 Z" fill={color} stroke="#0f0905" strokeWidth="1" />
            {/* Kalkan */}
            <circle cx="9" cy="22" r="5" fill={color} stroke="#f5d076" strokeWidth="1.5" />
            <circle cx="9" cy="22" r="1.7" fill="#f5d076" />
          </>
        )}

        {variant === 3 && (
          <>
            {/* Bilge Kağan: Kağan Tacı & Tuğ Sancağı */}
            <path d="M6 5 V28" stroke="#f5d076" strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M6 6 L11 8.5 L6 12 Z"
              fill="#f5d076"
              stroke="#0f0905"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <circle cx="16.5" cy="13.5" r="4.1" fill="#ebd2ad" stroke="#0f0905" strokeWidth="1.3" />
            <path
              d="M11.5 12.5 L12.5 5.5 L15.5 8.5 L16.5 3.5 L17.5 8.5 L20.5 5.5 L21.5 12.5 Z"
              fill="#f5d076"
              stroke="#0f0905"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M12.5 15.5 Q16.5 18.5 20.5 15.5" stroke="#3b2614" strokeWidth="1.4" fill="none" />
          </>
        )}

        {variant === 4 && (
          <>
            {/* Mete Han: Boynuzlu Hun Tolgası & Uzun Kargı */}
            <path d="M26 3 V28" stroke="#e2d5b5" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M26 2 L23.5 7 H28.5 Z" fill="#f5d076" stroke="#0f0905" strokeWidth="1" />
            <circle cx="15.5" cy="13.5" r="4.1" fill="#ebd2ad" stroke="#0f0905" strokeWidth="1.3" />
            <path
              d="M10.5 12.5 C10.5 7.5 13 5 15.5 5 C18 5 20.5 7.5 20.5 12.5 Z"
              fill={color}
              stroke="#0f0905"
              strokeWidth="1.3"
            />
            <path d="M11 8 Q8.5 4 10 1.5" stroke="#f5d076" strokeWidth="1.7" fill="none" strokeLinecap="round" />
            <path d="M20 8 Q22.5 4 21 1.5" stroke="#f5d076" strokeWidth="1.7" fill="none" strokeLinecap="round" />
          </>
        )}
      </svg>
    </span>
  );
}
