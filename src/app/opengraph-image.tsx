import { ImageResponse } from "next/og";

export const alt = "DevOps Beat — Privacy-First DevOps Workbench";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          padding: 80,
          background: "#0b1220",
          color: "#f4f4f5",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 40,
            color: "#10b981",
            fontWeight: 700,
          }}
        >
          {">_ DevOps Beat"}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 72,
            fontWeight: 800,
            lineHeight: 1.1,
          }}
        >
          Free online DevOps tools that never see your data
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 32,
            fontSize: 32,
            color: "#a1a1aa",
          }}
        >
          Secrets · CI/CD · Docker · Kubernetes · Terraform · CIDR · Diagrams
        </div>
      </div>
    ),
    size
  );
}
