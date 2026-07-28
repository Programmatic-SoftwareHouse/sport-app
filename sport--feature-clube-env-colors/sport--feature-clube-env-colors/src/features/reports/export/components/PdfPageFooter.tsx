import { PDF_BRAND } from "../branding";
import { formatDateShort } from "../export-helpers";

const B = PDF_BRAND;

type Props = {
  generatedAt: string;
  reportType: string;
};

export const PdfPageFooter = ({ generatedAt, reportType }: Props) => (
  <div
    style={{
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      height: B.page.footerHeight,
      borderTop: `1px solid ${B.colors.border}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: B.page.paddingX,
      paddingRight: B.page.paddingX,
      boxSizing: "border-box",
      background: B.colors.white,
    }}
  >
    <span
      style={{
        fontSize: 9,
        color: B.colors.text.light,
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        fontFamily: B.font,
      }}
    >
      {reportType}
    </span>
    <span
      style={{
        fontSize: 9,
        color: B.colors.text.light,
        fontFamily: B.font,
      }}
    >
      Generated {formatDateShort(generatedAt)}
    </span>
  </div>
);
