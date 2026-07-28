import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { env } from "@/lib/env";
import { readClubLogoPath, readLastClubLogoPath } from "@/lib/club-logo-preference";
import { PdfMesocycleDocument } from "@/features/reports/export/PdfMesocycleDocument";
import { PdfMacrocycleDocument } from "@/features/reports/export/PdfMacrocycleDocument";
import { PdfPlayerTestingDocument } from "@/features/reports/export/PdfPlayerTestingDocument";
import { buildReportExportModel } from "@/features/reports/export/export-helpers";
import { PDF_BRAND } from "@/features/reports/export/branding";
import type { ReportRecord } from "@/types/reports";

type ExportReportPdfOptions = {
  report: ReportRecord;
  createdByName: string;
  updatedByName: string;
};

const EXPORT_ERROR_MESSAGE =
  "Couldn't export the report right now. Please try again.";

const waitForFrame = () =>
  new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

const waitForImages = async (element: HTMLElement) => {
  const images = Array.from(element.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          image.onload = () => resolve();
          image.onerror = () => resolve();
        }),
    ),
  );
};

const buildFileName = (title: string) =>
  `${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "report"}-export.pdf`;

const pickLogoSource = (clubId: string) =>
  readClubLogoPath(clubId) ??
  readLastClubLogoPath() ??
  env.clubLogoUrl ??
  "/logo_white.svg";

const loadImageAsDataUrl = async (src: string) => {
  try {
    const response = await fetch(src, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const loadLogoDataUrl = async (src: string) =>
  (await loadImageAsDataUrl(src)) ??
  (await loadImageAsDataUrl("/logo_white.svg")) ??
  "/logo_white.svg";

const addPageToDocument = (
  pdf: InstanceType<typeof import("jspdf").jsPDF>,
  canvas: HTMLCanvasElement,
  isFirstPage: boolean,
) => {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  if (!isFirstPage) pdf.addPage();

  const imgData = canvas.toDataURL("image/jpeg", 0.92);
  pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight);
};

const addFallbackPage = (
  pdf: InstanceType<typeof import("jspdf").jsPDF>,
  report: ReportRecord,
  createdByName: string,
  updatedByName: string,
) => {
  const metadata = report.payload.metadata;
  const hasPhase =
    "phase" in metadata &&
    typeof metadata.phase === "string" &&
    metadata.phase.trim().length > 0;
  const phaseLine = hasPhase ? `Phase: ${metadata.phase}` : null;
  const coachLine =
    metadata.coach && metadata.coach.trim().length > 0
      ? `Coach: ${metadata.coach}`
      : null;

  const lines = [
    report.title || "Report",
    "",
    `Type: ${report.reportType}`,
    `Target: ${report.targetName} (${report.targetType})`,
    `Month: ${metadata.month || "—"}`,
    phaseLine,
    coachLine,
    `Created by: ${createdByName}`,
    `Updated by: ${updatedByName}`,
    "",
    "The detailed PDF layout could not be rendered in this session.",
  ].filter((line): line is string => Boolean(line));

  pdf.setFontSize(16);
  pdf.text(lines[0] ?? "Report", 14, 20);
  pdf.setFontSize(11);
  let y = 32;
  for (const line of lines.slice(1)) {
    pdf.text(line, 14, y);
    y += 7;
  }
};

export const exportReportPdf = async ({
  report,
  createdByName,
  updatedByName,
}: ExportReportPdfOptions) => {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const logoSrc = pickLogoSource(report.clubId);
  const logoDataUrl = await loadLogoDataUrl(logoSrc);

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = [
    "position:fixed",
    "left:-10000px",
    "top:0",
    `width:${PDF_BRAND.page.width}px`,
    "pointer-events:none",
    "background:#ffffff",
    "z-index:-1",
  ].join(";");
  document.body.appendChild(host);

  const root = createRoot(host);

  try {
    const generatedAt = new Date().toISOString();
    flushSync(() => {
      if (report.reportType === "mesocycle_monthly_plan") {
        const exportModel = buildReportExportModel(
          report,
          logoDataUrl,
          createdByName,
          updatedByName,
        );
        root.render(createElement(PdfMesocycleDocument, { model: exportModel }));
        return;
      }

      if (report.reportType === "player_testing_performance_tracking") {
        root.render(
          createElement(PdfPlayerTestingDocument, {
            report,
            logoSrc: logoDataUrl,
            createdByName,
            updatedByName,
            generatedAt,
          }),
        );
        return;
      }

      root.render(
        createElement(PdfMacrocycleDocument, {
          report,
          logoSrc: logoDataUrl,
          createdByName,
          updatedByName,
          generatedAt,
        }),
      );
    });

    await waitForFrame();
    await waitForFrame();
    if ("fonts" in document) {
      await document.fonts.ready;
    }
    await waitForImages(host);

    const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    const fileName = buildFileName(report.title.trim());

    const pages = Array.from(
      host.querySelectorAll<HTMLElement>("[data-pdf-page]"),
    );

    if (pages.length === 0) {
      throw new Error(EXPORT_ERROR_MESSAGE);
    }

    let capturedCount = 0;
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const pageId = page.getAttribute("data-pdf-page") ?? `page-${i + 1}`;

      try {
        const isDarkPage =
          pageId === "cover" ||
          pageId === "macrocycle-cover" ||
          pageId === "player-testing-cover";
        const bgColor = isDarkPage ? "#002244" : "#ffffff";

        const canvas = await html2canvas(page, {
          backgroundColor: bgColor,
          useCORS: true,
          scale: 2,
          logging: false,
          width: PDF_BRAND.page.width,
          height: PDF_BRAND.page.height,
        });

        addPageToDocument(pdf, canvas, i === 0);
        capturedCount += 1;
      } catch (pageError) {
        console.error(
          `Report PDF: failed to capture page "${pageId}"`,
          pageError,
        );
      }
    }

    if (capturedCount === 0) {
      addFallbackPage(pdf, report, createdByName, updatedByName);
    }

    pdf.save(fileName);
  } catch (error) {
    console.error("Report PDF export failed", error);
    throw new Error(
      error instanceof Error && error.message
        ? error.message
        : EXPORT_ERROR_MESSAGE,
    );
  } finally {
    root.unmount();
    host.remove();
  }
};
