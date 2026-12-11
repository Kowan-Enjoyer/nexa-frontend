import { ImageResponse } from "next/og";

export const alt = "NEXA: small online tools, one place.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview image shown when a NEXA page is shared. Built at build time. */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 96,
        background: "#0a0a0a",
        color: "#fafafa",
      }}
    >
      <div style={{ fontSize: 120, fontWeight: 700, letterSpacing: -4 }}>
        NEXA
      </div>
      <div style={{ fontSize: 48, marginTop: 24, color: "#a1a1a1" }}>
        Shorten links · Image to PDF · Merge PDF
      </div>
    </div>,
    size,
  );
}
