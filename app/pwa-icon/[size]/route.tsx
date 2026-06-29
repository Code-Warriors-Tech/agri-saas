import { ImageResponse } from "next/og";

export const runtime = "edge";

const BRAND_GREEN = "#14532d";
const BRAND_LIGHT = "#dcfce7";

function parseIconSize(raw: string) {
  const size = Number.parseInt(raw, 10);
  if (!Number.isFinite(size)) {
    return 512;
  }
  return Math.min(512, Math.max(48, size));
}

export async function GET(
  _request: Request,
  { params }: { params: { size: string } },
) {
  const dimension = parseIconSize(params.size);
  const fontSize = Math.round(dimension * 0.42);
  const radius = Math.round(dimension * 0.2);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: BRAND_GREEN,
          borderRadius: radius,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: Math.round(dimension * 0.72),
            height: Math.round(dimension * 0.72),
            borderRadius: Math.round(dimension * 0.16),
            background: BRAND_LIGHT,
            color: BRAND_GREEN,
            fontSize,
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          A
        </div>
      </div>
    ),
    {
      width: dimension,
      height: dimension,
    },
  );
}
