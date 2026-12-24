import { ImageResponse } from "next/og";

export const alt = "PulseShelf — Your platforms owe you money. Find it.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09080F",
          color: "#F4F2FA",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#6A45FF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              P
            </div>
            <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              PulseShelf
            </span>
          </div>
          <span
            style={{
              fontSize: "16px",
              color: "#A6A2BD",
              border: "1px solid #6F6A9E",
              padding: "6px 14px",
              borderRadius: "6px",
            }}
          >
            Revenue assurance · Integer paise
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "940px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.04, letterSpacing: "-0.03em" }}>
            Your platforms owe you money. Find it.
          </div>
          <div style={{ fontSize: "24px", color: "#A6A2BD", lineHeight: 1.4 }}>
            Match POs, GRNs, deductions, credit notes, and bank UTRs across Blinkit, Zepto, Swiggy
            Instamart, Flipkart Minutes, and BigBasket.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #2A2740",
            paddingTop: "24px",
            fontSize: "18px",
          }}
        >
          <div style={{ display: "flex", gap: "28px" }}>
            <span style={{ color: "#3DFFB0" }}>Matched UTRs verified</span>
            <span style={{ color: "#FFB224" }}>Shortfalls flagged in paise</span>
          </div>
          <span style={{ color: "#A78BFF" }}>pulseshelf.in</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
