/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface LogoProps {
  /** Size of the icon box in px (default 36) */
  size?: number;
  /** "dark" = navy bg + lime mark (default), "light" = transparent bg + white mark */
  variant?: "dark" | "light";
  /** Whether to show the wordmark beside the icon */
  showName?: boolean;
  /** Extra class on the wrapper */
  className?: string;
}

/** HireIQ brand logo — diamond + checkmark SVG mark */
export default function Logo({ size = 36, variant = "dark", showName = true, className = "" }: LogoProps) {
  const bg   = variant === "dark" ? "#1A1A2E" : "transparent";
  const lime = "#C8F04D";
  const white = "#FFFFFF";
  const markColor = variant === "dark" ? lime : white;
  const nameColor = variant === "dark" ? "#1A1A2E" : "#FFFFFF";

  const r = size * 0.22; // border-radius

  return (
    <div className={`flex items-center gap-2.5 ${className}`} style={{ userSelect: "none" }}>
      {/* Icon box */}
      <div
        style={{
          width: size,
          height: size,
          background: bg,
          borderRadius: r,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          boxShadow: variant === "dark" ? "0 2px 8px rgba(26,26,46,0.18)" : "none",
        }}
      >
        <svg
          width={size * 0.62}
          height={size * 0.62}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Diamond outline */}
          <path
            d="M12 2L20 9L12 22L4 9L12 2Z"
            stroke={markColor}
            strokeWidth="1.8"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Inner checkmark */}
          <path
            d="M8.5 10L11 13L15.5 8"
            stroke={markColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Wordmark */}
      {showName && (
        <span
          style={{
            color: nameColor,
            fontWeight: 800,
            fontSize: size * 0.42,
            letterSpacing: "-0.02em",
            lineHeight: 1,
          }}
        >
          Hire<span style={{ color: lime }}>IQ</span>
        </span>
      )}
    </div>
  );
}
