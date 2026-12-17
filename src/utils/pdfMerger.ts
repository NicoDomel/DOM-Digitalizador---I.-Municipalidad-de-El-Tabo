import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { FileItem } from '../types';

export interface MetadataExpediente {
  rol: string;
  direccion: string;
  numExpediente: string;
  anoExp: string;
  categoria: string;
  tramite: string;
  usuario: string;
  nombreArchivoFinal: string;
}

export async function mergeExpedientePdfs(
  files: FileItem[],
  metadata: MetadataExpediente
): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await mergedPdf.embedFont(StandardFonts.Helvetica);

  // 1. Generate Official Municipal Cover Sheet (Carátula Oficial DOM)
  const coverPage = mergedPdf.addPage([595.28, 841.89]); // A4 Size in points
  const { width, height } = coverPage.getSize();

  // Draw Header Banner
  coverPage.drawRectangle({
    x: 0,
    y: height - 100,
    width: width,
    height: 100,
    color: rgb(0.09, 0.22, 0.37), // #17375e
  });

  coverPage.drawText('ILUSTRE MUNICIPALIDAD DE EL TABO', {
    x: 40,
    y: height - 42,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  coverPage.drawText('DIRECCIÓN DE OBRAS MUNICIPALES (DOM) — EXPEDIENTE DIGITALIZADO', {
    x: 40,
    y: height - 64,
    size: 10.5,
    font: fontBold,
    color: rgb(0.23, 0.56, 0.82), // Light blue
  });

  coverPage.drawText('SISTEMA MAESTRO DE ARCHIVO Y NOMENCLATURA DOCUMENTAL', {
    x: 40,
    y: height - 80,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.8, 0.85, 0.9),
  });

  // Stamp Box (Sello Oficial)
  coverPage.drawRectangle({
    x: 40,
    y: height - 240,
    width: width - 80,
    height: 120,
    borderColor: rgb(0.23, 0.56, 0.82),
    borderWidth: 1.5,
    color: rgb(0.96, 0.98, 1.0),
  });

  coverPage.drawText('IDENTIFICACIÓN OFICIAL DEL EXPEDIENTE', {
    x: 55,
    y: height - 140,
    size: 11,
    font: fontBold,
    color: rgb(0.09, 0.22, 0.37),
  });

  // Table of details on Cover Page
  const rows = [
    { label: 'ROL MUNICIPAL:', value: metadata.rol || 'S/R' },
    { label: 'DIRECCIÓN / LOCALIDAD:', value: metadata.direccion || 'SIN ESPECIFICAR' },
    { label: 'N° EXPEDIENTE / AÑO:', value: `${metadata.numExpediente || 'S/N'} / ${metadata.anoExp}` },
    { label: 'CATEGORÍA:', value: metadata.categoria },
    { label: 'TRÁMITE ESPECÍFICO:', value: metadata.tramite },
    { label: 'DIGITALIZADOR RESPONSABLE:', value: metadata.usuario },
    { label: 'ARCHIVO DIGITAL UNIFICADO:', value: metadata.nombreArchivoFinal },
    { label: 'FECHA Y HORA DE EMISIÓN:', value: new Date().toLocaleString('es-CL') },
  ];

  let currentY = height - 280;
  for (const r of rows) {
    coverPage.drawText(r.label, {
      x: 50,
      y: currentY,
      size: 9.5,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    });

    coverPage.drawText(r.value, {
      x: 230,
      y: currentY,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.05, 0.05, 0.05),
    });

    // subtle line
    coverPage.drawLine({
      start: { x: 45, y: currentY - 5 },
      end: { x: width - 45, y: currentY - 5 },
      thickness: 0.5,
      color: rgb(0.85, 0.85, 0.85),
    });

    currentY -= 26;
  }

  // Summary of Attached Components
  const docCount = files.filter(f => f.category === 'DOC').length;
  const planoCount = files.filter(f => f.category === 'PLANO').length;

  coverPage.drawText('RESUMEN DE DOCUMENTOS DIGITALES INCLUIDOS EN ESTE PDF:', {
    x: 45,
    y: currentY - 20,
    size: 10,
    font: fontBold,
    color: rgb(0.09, 0.22, 0.37),
  });

  coverPage.drawText(
    `• Oficios / Solicitudes / Resoluciones (PDF, JPG, PNG): ${docCount} documento(s) anexado(s)`,
    {
      x: 55,
      y: currentY - 42,
      size: 9,
      font: fontRegular,
      color: rgb(0.1, 0.4, 0.1),
    }
  );

  coverPage.drawText(
    `• Planos de Arquitectura / Obras (PDF, JPG, PNG): ${planoCount} lámina(s) y plano(s) anexado(s)`,
    {
      x: 55,
      y: currentY - 58,
      size: 9,
      font: fontRegular,
      color: rgb(0.1, 0.3, 0.6),
    }
  );

  // Footer Disclaimer
  coverPage.drawText(
    'Expediente digitalizado conforme a los estándares técnicos y nomenclatura de la Dirección de Obras Municipales.',
    {
      x: 45,
      y: 40,
      size: 8,
      font: fontRegular,
      color: rgb(0.5, 0.5, 0.5),
    }
  );

  // 2. Append all attached files (PDF, JPEG, JPG, PNG)
  // Sort files: DOC first, then PLANO
  const sortedFiles = [...files].sort((a, b) => {
    if (a.category === 'DOC' && b.category === 'PLANO') return -1;
    if (a.category === 'PLANO' && b.category === 'DOC') return 1;
    return 0;
  });

  for (const item of sortedFiles) {
    if (!item.rawFile) continue;
    try {
      const buffer = await item.rawFile.arrayBuffer();
      const fileNameLower = item.name.toLowerCase();
      const isPdf = item.type.includes('pdf') || fileNameLower.endsWith('.pdf');
      const isPng = item.type.includes('png') || fileNameLower.endsWith('.png');
      const isJpg = item.type.includes('jpeg') || item.type.includes('jpg') || fileNameLower.endsWith('.jpg') || fileNameLower.endsWith('.jpeg');

      if (isPdf) {
        const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
        for (const page of copiedPages) {
          mergedPdf.addPage(page);
        }
      } else if (isPng || isJpg) {
        // Embed image with proper orientation (A4 portrait or landscape based on aspect ratio)
        const embeddedImg = isPng 
          ? await mergedPdf.embedPng(buffer)
          : await mergedPdf.embedJpg(buffer);

        const imgWidth = embeddedImg.width;
        const imgHeight = embeddedImg.height;
        const isLandscape = imgWidth > imgHeight;

        // Choose page size according to orientation
        const pageWidth = isLandscape ? 841.89 : 595.28;
        const pageHeight = isLandscape ? 595.28 : 841.89;

        const margin = 30;
        const maxW = pageWidth - margin * 2;
        const maxH = pageHeight - margin * 2;

        const imgDims = embeddedImg.scaleToFit(maxW, maxH);
        const imgPage = mergedPdf.addPage([pageWidth, pageHeight]);

        imgPage.drawImage(embeddedImg, {
          x: (pageWidth - imgDims.width) / 2,
          y: (pageHeight - imgDims.height) / 2,
          width: imgDims.width,
          height: imgDims.height,
        });
      }
    } catch (err) {
      console.warn(`No se pudo anexar el archivo ${item.name} al PDF unificado:`, err);
    }
  }

  return await mergedPdf.save();
}
