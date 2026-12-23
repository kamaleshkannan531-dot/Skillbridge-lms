import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export interface CertificatePdfInput {
  certificateCode: string;
  studentName: string;
  schoolName: string;
  courseTitle: string;
  issuedAt: string;
  verificationUrl: string;
}

export async function generateCertificatePdf(input: CertificatePdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // Landscape A4: 841.89 x 595.28
  const page = pdfDoc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // Palette: #1E3A8A, #2563EB, #10B981, #0F172A
  const navy = rgb(0.118, 0.227, 0.541);
  const blue = rgb(0.145, 0.388, 0.922);
  const emerald = rgb(0.063, 0.725, 0.506);
  const slateInk = rgb(0.059, 0.09, 0.165);
  const mutedInk = rgb(0.35, 0.42, 0.52);
  const softBg = rgb(0.973, 0.98, 0.988);

  // Soft surface background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: softBg,
  });

  // Outer institutional border
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: navy,
    borderWidth: 3,
  });

  // Inner accent border
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: emerald,
    borderWidth: 1,
  });

  // Top header banner strip
  page.drawRectangle({
    x: 34,
    y: height - 96,
    width: width - 68,
    height: 62,
    color: navy,
  });

  page.drawText("SKILLBRIDGE LMS", {
    x: 56,
    y: height - 64,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText("Building Skills. Shaping Futures.", {
    x: 56,
    y: height - 82,
    size: 10,
    font: fontItalic,
    color: rgb(0.82, 0.9, 1),
  });

  page.drawText(`Certificate ID: ${input.certificateCode}`, {
    x: width - 255,
    y: height - 70,
    size: 10,
    font: fontBold,
    color: rgb(0.85, 0.97, 0.92),
  });

  // Certificate heading
  const centerText = (text: string, y: number, size: number, font = fontRegular, color = slateInk) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color,
    });
  };

  centerText("CERTIFICATE OF COMPLETION", height - 155, 28, fontBold, navy);
  centerText("This is proudly awarded to", height - 195, 13, fontRegular, mutedInk);

  centerText(input.studentName, height - 242, 30, fontBold, slateInk);

  // Decorative divider under student name
  page.drawLine({
    start: { x: 220, y: height - 256 },
    end: { x: width - 220, y: height - 256 },
    thickness: 1.5,
    color: blue,
  });

  centerText(`of ${input.schoolName}`, height - 282, 13, fontRegular, mutedInk);
  centerText(
    "for successfully completing the Career Development Skills (CDS) curriculum,",
    height - 318,
    13,
    fontRegular,
    slateInk
  );
  centerText(input.courseTitle, height - 346, 20, fontBold, blue);

  const formattedDate = new Date(input.issuedAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  centerText(`Awarded on ${formattedDate}`, height - 382, 11, fontRegular, mutedInk);

  // Generate QR code PNG buffer
  const qrDataUrl = await QRCode.toDataURL(input.verificationUrl, {
    width: 140,
    margin: 1,
    color: {
      dark: "#1E3A8A",
      light: "#FFFFFF",
    },
  });
  const qrBase64 = qrDataUrl.split(",")[1];
  const qrImage = await pdfDoc.embedPng(Buffer.from(qrBase64, "base64"));

  page.drawImage(qrImage, {
    x: 68,
    y: 58,
    width: 84,
    height: 84,
  });

  page.drawText("Scan to verify authenticity", {
    x: 62,
    y: 44,
    size: 8.5,
    font: fontRegular,
    color: mutedInk,
  });

  // Authorized School Signature Placeholder
  page.drawLine({
    start: { x: width - 270, y: 92 },
    end: { x: width - 68, y: 92 },
    thickness: 1,
    color: slateInk,
  });
  page.drawText("Authorized School Signatory", {
    x: width - 235,
    y: 74,
    size: 10,
    font: fontBold,
    color: slateInk,
  });
  page.drawText("Principal / Academic Coordinator", {
    x: width - 242,
    y: 60,
    size: 9,
    font: fontRegular,
    color: mutedInk,
  });

  return pdfDoc.save();
}
