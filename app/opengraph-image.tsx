import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "CollabFab: Find people to build with, on a live 3D globe";

/** Social preview card, in the same layout as the other APILayer devtools. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "#10161f",
          color: "#f5f7fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: "#ED661D" }}>
          <div style={{ width: 26, height: 26, borderRadius: 7, background: "#ED661D" }} />
          CollabFab
        </div>
        <div style={{ display: "flex", marginTop: 26, fontSize: 74, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
          Find people to build with, on a live 3D globe
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 30, color: "#a8b3c4", maxWidth: 960, lineHeight: 1.35 }}>
          See who has the page open, placed by IP geolocation.
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 22, color: "#7c8798" }}>
          Free from APILayer, powered by the ipstack API
        </div>
      </div>
    ),
    size,
  );
}
