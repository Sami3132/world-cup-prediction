import { ImageResponse } from "next/og";
import { getGroupByInviteCode } from "@/lib/groups";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const group = await getGroupByInviteCode(code);

  const groupName = group?.name ?? "Your group";
  const description = group?.description
    ? group.description
    : "Build the bracket, predict the matches, and chase points together.";

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          position: "relative",
          background:
            "radial-gradient(circle at 20% 20%, rgba(45,227,113,0.34), transparent 30%), radial-gradient(circle at 80% 15%, rgba(255,176,32,0.28), transparent 24%), linear-gradient(135deg, #0B0F0C 0%, #111814 48%, #0B0F0C 100%)",
          color: "#F2F5F3",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.06), transparent 40%)",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            padding: "56px 64px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 72,
                height: 72,
                borderRadius: 20,
                background: "rgba(45,227,113,0.16)",
                border: "1px solid rgba(45,227,113,0.4)",
                color: "#2DE371",
                fontSize: 34,
                fontWeight: 800,
              }}
            >
              WC
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 24, letterSpacing: 3, color: "#8B968E" }}>
                WC PREDICTOR
              </div>
              <div style={{ fontSize: 18, color: "#56615A" }}>
                World Cup 2026 prediction league
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                maxWidth: 980,
              }}
            >
              <div
                style={{
                  fontSize: 30,
                  letterSpacing: 4,
                  color: "#8B968E",
                  textTransform: "uppercase",
                }}
              >
                You&apos;re invited to join
              </div>
              <div
                style={{
                  fontSize: 86,
                  lineHeight: 0.95,
                  fontWeight: 800,
                  letterSpacing: -2,
                }}
              >
                {groupName}
              </div>
              <div
                style={{
                  maxWidth: 980,
                  fontSize: 28,
                  lineHeight: 1.35,
                  color: "#D7DED9",
                }}
              >
                {description}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "20px 24px",
                width: "fit-content",
                borderRadius: 22,
                background: "rgba(19,26,21,0.92)",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 24px 70px rgba(0,0,0,0.4)",
              }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 999,
                  background: "#2DE371",
                  boxShadow: "0 0 0 8px rgba(45,227,113,0.16)",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 20, fontWeight: 700 }}>
                  Predict every match.
                </div>
                <div style={{ fontSize: 18, color: "#8B968E" }}>
                  Compete on points, climb the board, and take your shot.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}