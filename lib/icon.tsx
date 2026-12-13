import { ImageResponse } from "next/og";

import { ACCENT, ACCENT_FG } from "./constants";

/** App icon: a dark grey wheelie-bin glyph on a light grey square, drawn with divs for Satori. */
export function binIcon(size: number, { maskable = true } = {}) {
  const u = size / 100; // design on a 100-unit grid
  const glyph = ACCENT_FG;
  // Maskable icons are cropped to a circle, so keep the glyph in the safe zone
  const scale = maskable ? 0.8 : 1;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: ACCENT,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            transform: `scale(${scale})`,
          }}
        >
          {/* handle */}
          <div
            style={{
              width: 16 * u,
              height: 5 * u,
              borderTopLeftRadius: 3 * u,
              borderTopRightRadius: 3 * u,
              border: `${2.5 * u}px solid ${glyph}`,
              borderBottom: "none",
            }}
          />
          {/* lid */}
          <div
            style={{
              width: 52 * u,
              height: 7 * u,
              marginTop: 1 * u,
              borderRadius: 2.5 * u,
              background: glyph,
            }}
          />
          {/* body */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              width: 42 * u,
              height: 46 * u,
              marginTop: 3 * u,
              borderBottomLeftRadius: 6 * u,
              borderBottomRightRadius: 6 * u,
              background: glyph,
              padding: `0 ${5 * u}px`,
            }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: 3.5 * u,
                  height: 30 * u,
                  borderRadius: 2 * u,
                  background: ACCENT,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
