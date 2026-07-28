import type { ReactNode } from "react";
import { PDF_BRAND } from "../branding";
import { PdfPageHeader } from "./PdfPageHeader";
import { PdfPageFooter } from "./PdfPageFooter";
import type { PdfExportModel } from "../export-types";

const B = PDF_BRAND;

type Props = {
  pageId: string;
  model: PdfExportModel;
  pageLabel: string;
  pageNumber: number;
  children: ReactNode;
  accentColor?: string;
};

export const PdfInnerPage = ({
  pageId,
  model,
  pageLabel,
  pageNumber,
  children,
  accentColor,
}: Props) => (
  <div
    data-pdf-page={pageId}
    style={{
      width: B.page.width,
      height: B.page.height,
      background: B.colors.white,
      position: "relative",
      fontFamily: B.font,
      boxSizing: "border-box",
      overflow: "hidden",
    }}
  >
    {/* Header */}
    <PdfPageHeader
      logoSrc={model.logoSrc}
      reportTitle={model.report.title}
      pageLabel={pageLabel}
      pageNumber={pageNumber}
    />

    {/* Optional left accent */}
    {accentColor ? (
      <div
        style={{
          position: "absolute",
          top: B.page.headerHeight,
          left: 0,
          width: 4,
          bottom: B.page.footerHeight,
          background: accentColor,
        }}
      />
    ) : null}

    {/* Content area */}
    <div
      style={{
        position: "absolute",
        top: B.page.headerHeight,
        left: B.page.paddingX,
        right: B.page.paddingX,
        bottom: B.page.footerHeight,
        paddingTop: 28,
        paddingBottom: 24,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {children}
    </div>

    {/* Footer */}
    <PdfPageFooter
      generatedAt={model.generatedAt}
      reportType={model.reportTypeLabel}
    />
  </div>
);

type SectionHeadingProps = {
  overline: string;
  title: string;
  description?: string;
  accentColor?: string;
};

export const PdfSectionHeading = ({
  overline,
  title,
  description,
  accentColor = PDF_BRAND.colors.primary,
}: SectionHeadingProps) => (
  <div style={{ marginBottom: 24 }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 6,
      }}
    >
      <div
        style={{
          width: 3,
          height: 16,
          borderRadius: 2,
          background: accentColor,
        }}
      />
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: B.colors.text.light,
          textTransform: "uppercase",
          letterSpacing: "0.2em",
        }}
      >
        {overline}
      </span>
    </div>
    <div
      style={{
        fontSize: 24,
        fontWeight: 800,
        color: B.colors.text.dark,
        lineHeight: 1.2,
        marginBottom: description ? 8 : 0,
      }}
    >
      {title}
    </div>
    {description ? (
      <div style={{ fontSize: 13, color: B.colors.text.muted, lineHeight: 1.5 }}>
        {description}
      </div>
    ) : null}
  </div>
);
