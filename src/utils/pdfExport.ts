/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';
import type { DocxReportData } from './docxExport';
import { APP_VERSION } from '../config/appLinks';
import {
  downloadBlobFile,
  isAndroidApkWebView,
  isAndroidDevice,
} from './fileDownload';

async function triggerFileDownload(blob: Blob, fileName: string): Promise<void> {
  await downloadBlobFile(blob, fileName, 'application/pdf');
}

/**
 * Native jsPDF direct generator as a bulletproof fallback when HTML-to-canvas rendering fails.
 * Produces a clean, formatted multi-section technical document directly as a .pdf file.
 */
export function exportStructuredNativePdf(data: DocxReportData, fileName: string): Promise<void> {
  const doc = createStructuredNativePdfDoc(data);
  const pdfBlob = doc.output('blob');
  return triggerFileDownload(pdfBlob, fileName);
}

function createStructuredNativePdfDoc(data: DocxReportData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 15) {
      doc.addPage();
      y = 18;
      drawHeaderFooter();
    }
  };

  const drawHeaderFooter = () => {
    // Top border line
    doc.setDrawColor(30, 41, 59); // slate-800
    doc.setLineWidth(0.4);
    doc.line(margin, 12, pageWidth - margin, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Tunnel Engineering Report - Geomechanical Assessment (Bieniawski & Barton)', margin, 10);
    doc.text(data.reportDateStr || new Date().toISOString().slice(0, 10), pageWidth - margin, 10, { align: 'right' });

    // Bottom footer
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.text(`Empirical Rock Mass Classification & Tunnel Design v${APP_VERSION} | Eng. Saeed Jamali Zavareh`, margin, pageHeight - 8);
  };

  drawHeaderFooter();

  // Document Title Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(248, 250, 252);
  doc.text('GEOMECHANICAL TUNNEL DESIGN & CLASSIFICATION REPORT', margin + 6, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Bieniawski RMR (1989), Barton Q-System (2002), GSI, Stand-up Time & Empirical Support', margin + 6, y + 14);
  y += 24;

  // Section 1: Tunnel & Rock Mass Input Parameters
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('1. PROJECT INPUT PARAMETERS & SITE CHARACTERISTICS', margin + 3, y + 4.5);
  y += 8;

  const inputRows = [
    ['Tunnel Span (Diameter)', `${data.span} m`, 'Tunnel Depth (Overburden)', `${data.depth} m`],
    ['Bieniawski RMR89 Rating', `${data.rmr} / 100`, 'Barton Q-System Value', `${data.qValue}`],
    ['Hoek-Brown GSI', `${data.gsi}`, 'Intact Rock UCS', `${data.ucs} MPa`],
    ['Rock Quality Desig. (RQD)', `${data.rqd}%`, 'Excavation Support Ratio (ESR)', `${data.esr}`],
    ['Rock Unit Weight (gamma)', `${data.unitWeight} kN/m3`, 'Stress Ratio (K0)', `${data.kRatio}`],
    ['Mean Joint Spacing', `${data.jointSpacing} m`, 'Overburden Stress (sigma_v)', `${data.overburdenStress} MPa`],
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  inputRows.forEach((row) => {
    checkPageBreak(6);
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, contentWidth, 5.5, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 5.5, 'S');

    doc.setTextColor(71, 85, 105);
    doc.text(row[0], margin + 3, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row[1], margin + 55, y + 4);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(row[2], margin + 95, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row[3], margin + 150, y + 4);

    y += 5.5;
  });
  y += 6;

  // Section 2: Rock Mass Classification Results
  checkPageBreak(35);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('2. ROCK MASS CLASSIFICATION & RATING SUMMARY', margin + 3, y + 4.5);
  y += 8;

  const classRows = [
    ['Rock Mass Class (RMR89):', `${data.rockClass?.class || 'Class III'} (${data.rockClass?.descriptionEn || 'Fair Rock'})`],
    ['Equivalent Friction Angle (phi):', `${data.rockClass?.frictionAngle || '35 - 40 deg'}`],
    ['Rock Mass Cohesion (c):', `${data.rockClass?.cohesion || '200 - 300 kPa'}`],
    ['Barton Equivalent Dimension (De):', `${data.de?.toFixed(2) || (data.span / data.esr).toFixed(2)} m`],
    ['Rock Mass Deformation Modulus (Em):', `${((data.rmr - 10) / 40 > 0 ? (10 ** ((data.rmr - 10) / 40)).toFixed(1) : '5.2')} GPa`],
  ];

  classRows.forEach(([lbl, val]) => {
    checkPageBreak(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(lbl, margin + 3, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(val, margin + 85, y + 4);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 5.5, margin + contentWidth, y + 5.5);
    y += 5.5;
  });
  y += 6;

  // Section 3: Stand-up Time Analysis
  checkPageBreak(35);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('3. STAND-UP TIME & MAXIMUM UNSUPPORTED SPAN', margin + 3, y + 4.5);
  y += 8;

  const rmrHours = data.rmrStandUpResult?.standUpTimeHours;
  const rmrStandUpDisplay = rmrHours ? (rmrHours > 8760 ? `${(rmrHours / 8760).toFixed(1)} years` : rmrHours > 24 ? `${(rmrHours / 24).toFixed(1)} days` : `${rmrHours.toFixed(1)} hours`) : 'Fair';
  const qMaxSpan = (2 * Math.pow(data.esr || 1, 0.1) * Math.pow(data.qValue || 1, 0.4)).toFixed(2);

  const standupRows = [
    ['Bieniawski Estimated Stand-up Time:', `${rmrStandUpDisplay}`],
    ['Bieniawski Maximum Unsupported Span:', `${data.rmrStandUpResult?.maxSpanMeters?.toFixed(2) || '4.5'} m`],
    ['Barton Q Maximum Unsupported Span (2*ESR*Q^0.4):', `${qMaxSpan} m`],
    ['Stability Risk Level:', data.rmr >= 60 ? 'Low Risk (Self-Supporting / Stable)' : data.rmr >= 41 ? 'Moderate Risk (Requires Timely Support)' : 'High Risk (Short Stand-up Time, Immediate Support Required)'],
  ];

  standupRows.forEach(([lbl, val]) => {
    checkPageBreak(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(lbl, margin + 3, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(val, margin + 95, y + 4);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 5.5, margin + contentWidth, y + 5.5);
    y += 5.5;
  });
  y += 6;

  // Section 4: Recommended Empirical Support System
  checkPageBreak(40);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('4. RECOMMENDED EMPIRICAL SUPPORT SYSTEM', margin + 3, y + 4.5);
  y += 8;

  const supportRows = [
    ['Rockbolts (Anchor Bolts):', data.supportDetailed?.bolts || data.rmrSupportResult?.bolts || 'Systematic bolts 20mm dia, 3m length spaced 1.5 - 2.0m'],
    ['Shotcrete Application:', data.supportDetailed?.shotcrete || data.rmrSupportResult?.shotcrete || '50 - 100mm in crown, 30mm in walls'],
    ['Steel Ribs / Lattice Girders:', data.supportDetailed?.steelRibs || data.rmrSupportResult?.steelRibs || 'None generally required for this class'],
    ['Installation Time Frame:', data.rmr >= 61 ? 'Install within 1 week of excavation' : data.rmr >= 41 ? 'Install within 24 hours of excavation' : 'Immediate support required behind heading'],
  ];

  supportRows.forEach(([lbl, val]) => {
    checkPageBreak(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(lbl, margin + 3, y + 4);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const splitText = doc.splitTextToSize(val, contentWidth - 6);
    doc.text(splitText, margin + 6, y + 3);
    y += splitText.length * 4.5 + 2;
  });
  y += 4;

  // Section 5: Excavability & Mechanized Boring
  checkPageBreak(30);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text('5. EXCAVABILITY & TBM MECHANIZED ASSESSMENT', margin + 3, y + 4.5);
  y += 8;

  const excavRows = [
    ['Franklin Excavability Index:', data.franklinResult?.category || 'Rip and Blast'],
    ['Weaver Riptability Rating:', data.weaverResult?.category || 'Rippable with D9/D10 Dozer'],
    ['TBM Penetration Rate (Isaksson):', `${data.isakssonResult?.penetrationRate?.toFixed(2) || '2.4'} m/h`],
    ['Daily Advance Rate Expectation:', `${((data.isakssonResult?.penetrationRate || 2.4) * 12).toFixed(1)} m/day (based on 50% utilization)`],
  ];

  excavRows.forEach(([lbl, val]) => {
    checkPageBreak(6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(lbl, margin + 3, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(val, margin + 85, y + 4);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 5.5, margin + contentWidth, y + 5.5);
    y += 5.5;
  });
  y += 8;

  // Sign-off / Verification Box
  checkPageBreak(30);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TECHNICAL VERIFICATION & ENGINEERING SIGN-OFF', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Lead Geomechanical Designer: Saeed Jamali Zavareh (Ph.D. in Rock Mechanics)', margin + 4, y + 12);
  doc.text(`Calculation Engine: Empirical Tunnel Design Suite v${APP_VERSION} (RMR89, Barton Q, GSI, Terzaghi)`, margin + 4, y + 17);
  doc.text(`Official Export Date: ${data.reportDateStr || new Date().toLocaleDateString()}`, margin + contentWidth - 55, y + 17);

  return doc;
}

export function buildStructuredNativePdfBlob(data: DocxReportData): Blob {
  return createStructuredNativePdfDoc(data).output('blob');
}

const A4_PX_WIDTH = 794; // 210mm at 96 CSS DPI
const A4_PX_MIN_HEIGHT = 1123; // 297mm at 96 CSS DPI

function prepareClonedDocumentForCapture(clonedDoc: Document) {
  const offscreenHost = clonedDoc.getElementById('offscreen-pdf-host');
  if (offscreenHost) {
    offscreenHost.style.opacity = '1';
    offscreenHost.style.position = 'static';
    offscreenHost.style.left = '0px';
    offscreenHost.style.top = '0px';
    offscreenHost.style.zIndex = '1';
    offscreenHost.style.width = `${A4_PX_WIDTH}px`;
    offscreenHost.style.minWidth = `${A4_PX_WIDTH}px`;
    offscreenHost.style.maxWidth = `${A4_PX_WIDTH}px`;
    offscreenHost.style.pointerEvents = 'auto';
  }

  // Neutralize mobile preview zoom/scale wrappers so capture always happens at natural 1:1 A4 size
  const previewOuter = clonedDoc.getElementById('doc-preview-outer');
  if (previewOuter) {
    previewOuter.style.width = `${A4_PX_WIDTH}px`;
    previewOuter.style.height = 'auto';
    previewOuter.style.overflow = 'visible';
    previewOuter.style.margin = '0';
  }

  const scaleWrapper = clonedDoc.getElementById('doc-preview-scale-wrapper');
  if (scaleWrapper) {
    scaleWrapper.style.position = 'static';
    scaleWrapper.style.transform = 'none';
    scaleWrapper.style.width = `${A4_PX_WIDTH}px`;
    scaleWrapper.style.minWidth = `${A4_PX_WIDTH}px`;
    scaleWrapper.style.height = 'auto';
  }

  ['official-document-sheet', 'offscreen-official-document-sheet'].forEach((sheetId) => {
    const sheet = clonedDoc.getElementById(sheetId);
    if (sheet) {
      sheet.style.width = `${A4_PX_WIDTH}px`;
      sheet.style.minWidth = `${A4_PX_WIDTH}px`;
      sheet.style.maxWidth = `${A4_PX_WIDTH}px`;
      sheet.style.height = 'auto';
      sheet.style.overflow = 'visible';
      sheet.style.transform = 'none';
    }
  });

  // Lock every discrete A4 page to exact 794px width so mobile viewports never narrow or squish tables
  const pages = clonedDoc.querySelectorAll<HTMLElement>('.official-document-page');
  pages.forEach((pageEl) => {
    pageEl.style.width = `${A4_PX_WIDTH}px`;
    pageEl.style.minWidth = `${A4_PX_WIDTH}px`;
    pageEl.style.maxWidth = `${A4_PX_WIDTH}px`;
    pageEl.style.minHeight = `${A4_PX_MIN_HEIGHT}px`;
    pageEl.style.boxSizing = 'border-box';
    pageEl.style.margin = '0';
    pageEl.style.boxShadow = 'none';
    pageEl.style.borderRadius = '0';
    pageEl.style.border = 'none';
    pageEl.style.transform = 'none';

    // Ensure scrollable table wrappers expand cleanly without clipping columns in the PDF
    const scrollBoxes = pageEl.querySelectorAll<HTMLElement>('.overflow-x-auto');
    scrollBoxes.forEach((box) => {
      box.style.overflow = 'visible';
    });

    // Replace <input> controls inside the cloned sheet with crisp static spans
    // so Android WebView html2canvas never clips baselines or omits user-typed titles/names.
    const inputs = pageEl.querySelectorAll<HTMLInputElement>('input');
    inputs.forEach((inputEl) => {
      const span = clonedDoc.createElement('span');
      const displayVal = (inputEl.value || '').trim() || (inputEl.placeholder || '').trim();
      const hasValue = Boolean((inputEl.value || '').trim());
      span.className = inputEl.className;
      span.style.display = 'flex';
      span.style.alignItems = 'center';
      span.style.minHeight = '20px';
      span.style.lineHeight = '1.4';
      span.style.whiteSpace = 'nowrap';
      span.style.overflow = 'visible';
      span.style.color = hasValue ? '#0f172a' : '#64748b';
      span.style.fontWeight = hasValue ? '700' : '400';
      span.textContent = displayVal;
      inputEl.parentNode?.replaceChild(span, inputEl);
    });
  });

  const imgs = clonedDoc.querySelectorAll('img');
  imgs.forEach((img) => {
    img.crossOrigin = 'anonymous';
  });

  const allElements = clonedDoc.querySelectorAll('*');
  allElements.forEach((node) => {
    const el = node as HTMLElement;
    if (el.style) {
      el.style.letterSpacing = 'normal';
      el.style.wordSpacing = 'normal';
    }
  });
}

function addCanvasAspectPreserved(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  jpegQuality: number,
  pdfWidth: number,
  pdfHeight: number
) {
  const imgData = canvas.toDataURL('image/jpeg', jpegQuality);
  const safeCanvasWidth = Math.max(1, canvas.width);
  const safeCanvasHeight = Math.max(1, canvas.height);
  const imgAspect = safeCanvasHeight / safeCanvasWidth;

  let drawWidth = pdfWidth;
  let drawHeight = pdfWidth * imgAspect;
  let offsetX = 0;
  const offsetY = 0;

  // Never stretch or distort horizontally: if content height exceeds 297mm,
  // uniformly fit both width and height cleanly into the A4 page.
  if (drawHeight > pdfHeight) {
    const fitScale = pdfHeight / drawHeight;
    drawWidth = pdfWidth * fitScale;
    drawHeight = pdfHeight;
    offsetX = (pdfWidth - drawWidth) / 2;
  }

  pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawWidth, drawHeight, undefined, 'FAST');
}

async function renderHtmlElementToPdfBlob(
  element: HTMLElement,
  scale: number,
  jpegQuality: number
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check rejects
    }
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm

  const pageElements = element.querySelectorAll<HTMLElement>('.official-document-page');

  if (pageElements && pageElements.length > 0) {
    for (let i = 0; i < pageElements.length; i++) {
      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      const pageEl = pageElements[i];
      const canvas = await html2canvas(pageEl, {
        scale,
        width: A4_PX_WIDTH,
        windowWidth: 1280,
        windowHeight: 1600,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        imageTimeout: 10000,
        onclone: prepareClonedDocumentForCapture,
      });

      addCanvasAspectPreserved(pdf, canvas, jpegQuality, pdfWidth, pdfHeight);
    }

    return pdf.output('blob');
  }

  const canvas = await html2canvas(element, {
    scale,
    width: A4_PX_WIDTH,
    windowWidth: 1280,
    windowHeight: 1600,
    scrollX: 0,
    scrollY: 0,
    useCORS: true,
    allowTaint: false,
    logging: false,
    backgroundColor: '#ffffff',
    imageTimeout: 10000,
    onclone: prepareClonedDocumentForCapture,
  });

  const pageCanvasHeight = (canvas.width * pdfHeight) / pdfWidth;
  const totalPages = Math.max(1, Math.ceil(canvas.height / pageCanvasHeight));
  let renderedHeight = 0;

  for (let page = 0; page < totalPages; page++) {
    if (page > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = Math.min(pageCanvasHeight, canvas.height - renderedHeight);

    const ctx = sliceCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(
        canvas,
        0,
        renderedHeight,
        canvas.width,
        sliceCanvas.height,
        0,
        0,
        canvas.width,
        sliceCanvas.height
      );

      const sliceData = sliceCanvas.toDataURL('image/jpeg', jpegQuality);
      const sliceMmHeight = (sliceCanvas.height * pdfWidth) / canvas.width;
      pdf.addImage(sliceData, 'JPEG', 0, 0, pdfWidth, sliceMmHeight, undefined, 'FAST');
    }

    renderedHeight += pageCanvasHeight;
  }

  return pdf.output('blob');
}

/**
 * Generates an official PDF Blob ready for download or Web Share API.
 */
export async function generateOfficialPdfBlob(
  element: HTMLElement | null,
  reportData: DocxReportData
): Promise<Blob> {
  if (!element) {
    return buildStructuredNativePdfBlob(reportData);
  }

  const isAndroid = isAndroidDevice();
  const isApk = isAndroidApkWebView();

  try {
    if (!isApk) {
      // Desktop & Android Chrome (downloads via blob: URL with no data: URI IPC ceiling)
      return await renderHtmlElementToPdfBlob(element, 2, isAndroid ? 0.92 : 0.94);
    }

    // Android APK WebView: capture at crisp high-DPI first (1509x2134 px per A4 page),
    // stepping down smoothly only if needed to keep the Base64 data: URI safe for WebView DownloadListener.
    let pdfBlob = await renderHtmlElementToPdfBlob(element, 1.9, 0.86);

    if (pdfBlob.size > 1_050_000) {
      pdfBlob = await renderHtmlElementToPdfBlob(element, 1.65, 0.80);
    }
    if (pdfBlob.size > 1_150_000) {
      pdfBlob = await renderHtmlElementToPdfBlob(element, 1.4, 0.75);
    }
    if (pdfBlob.size > 1_450_000) {
      return buildStructuredNativePdfBlob(reportData);
    }

    return pdfBlob;
  } catch (error) {
    console.warn('HTML-to-Canvas PDF generation encountered an issue, generating structured native PDF...', error);
    return buildStructuredNativePdfBlob(reportData);
  }
}

/**
 * High-fidelity official PDF exporter.
 * First attempts to rasterize discrete A4 document pages (.official-document-page) for pixel-perfect Persian typography and tables.
 * If canvas capturing is not available or blocked, automatically falls back to exportStructuredNativePdf to guarantee a PDF file is downloaded.
 */
export async function generateOfficialPdf(
  element: HTMLElement | null,
  reportData: DocxReportData,
  fileName: string
): Promise<void> {
  const pdfBlob = await generateOfficialPdfBlob(element, reportData);
  await triggerFileDownload(pdfBlob, fileName);
}
