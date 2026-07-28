import { PdfCoverPage } from "./components/PdfCoverPage";
import { PdfExecutiveSummary } from "./components/PdfExecutiveSummary";
import { PdfTrainingLoadPage } from "./components/PdfTrainingLoadPage";
import { PdfPhysicalPage } from "./components/PdfPhysicalPage";
import { PdfTechnicalTacticalPage } from "./components/PdfTechnicalTacticalPage";
import { PdfWellnessTestingPage } from "./components/PdfWellnessTestingPage";
import { PdfDataTablesPage1, PdfDataTablesPage2 } from "./components/PdfDataTablesPage";
import type { PdfExportModel } from "./export-types";

type Props = { model: PdfExportModel };

/**
 * Root document for the mesocycle monthly plan PDF export.
 *
 * Each child page is sized to exactly A4 (960×1358px) and tagged with
 * data-pdf-page="<id>" so the export function can capture them individually
 * as full PDF pages — no slicing required.
 *
 * Page order:
 *   1 — Cover
 *   2 — Executive Summary
 *   3 — Training Load Overview
 *   4 — Physical Workload
 *   5 — Technical & Tactical
 *   6 — Wellness & Testing
 *   7 — Data Tables: Physical + Technical + Tactical
 *   8 — Data Tables: Testing + Wellness + Coach Notes
 */
export const PdfMesocycleDocument = ({ model }: Props) => (
  <div style={{ background: "#e8ecf3" }}>
    <PdfCoverPage model={model} />
    <PdfExecutiveSummary model={model} pageNumber={2} />
    <PdfTrainingLoadPage model={model} pageNumber={3} />
    <PdfPhysicalPage model={model} pageNumber={4} />
    <PdfTechnicalTacticalPage model={model} pageNumber={5} />
    <PdfWellnessTestingPage model={model} pageNumber={6} />
    <PdfDataTablesPage1 model={model} pageNumber={7} />
    <PdfDataTablesPage2 model={model} pageNumber={8} />
  </div>
);
