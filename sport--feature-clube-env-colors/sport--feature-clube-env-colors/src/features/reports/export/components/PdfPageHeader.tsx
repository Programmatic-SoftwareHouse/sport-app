import { PDF_BRAND } from "../branding";

const B = PDF_BRAND;

type Props = {
  logoSrc: string;
  reportTitle: string;
  pageLabel: string;
  pageNumber: number;
};

export const PdfPageHeader = ({
  logoSrc,
  reportTitle,
  pageLabel,
  pageNumber,
}: Props) => (
  <div
    style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: B.page.headerHeight,
      background: B.colors.tertiary,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: B.page.paddingX,
      paddingRight: B.page.paddingX,
      boxSizing: "border-box",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <img
        src={logoSrc}
        alt=""
        style={{ height: 24, width: "auto", objectFit: "contain" }}
        crossOrigin="anonymous"
      />
      <div
        style={{
          width: 1,
          height: 18,
          background: "rgba(255,255,255,0.2)",
        }}
      />
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "rgba(255,255,255,0.6)",
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          maxWidth: 480,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {reportTitle}
      </span>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span
        style={{
          fontSize: 10,
          color: "rgba(255,255,255,0.4)",
          textTransform: "uppercase",
          letterSpacing: "0.12em",
        }}
      >
        {pageLabel}
      </span>
      <div
        style={{
          fontSize: 10,
          color: "rgba(255,255,255,0.35)",
          background: "rgba(255,255,255,0.08)",
          padding: "2px 9px",
          borderRadius: 10,
          fontWeight: 600,
        }}
      >
        {pageNumber}
      </div>
    </div>
  </div>
);
