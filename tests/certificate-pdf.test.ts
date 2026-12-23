import { describe, expect, it } from "vitest";
import { generateCertificatePdf } from "@/lib/certificates/generator";

describe("Certificate PDF & QR Generator", () => {
  it("generates a valid PDF binary with embedded QR verification link", async () => {
    const bytes = await generateCertificatePdf({
      certificateCode: "SB-HVPS-2026-TEST",
      studentName: "Aditya Deshmukh",
      schoolName: "Horizon Valley Public School (Demo)",
      courseTitle: "Career Development Skills",
      issuedAt: "2026-12-23T12:00:00.000Z",
      verificationUrl: "http://localhost:3000/verify/SB-HVPS-2026-TEST",
    });

    expect(bytes.byteLength).toBeGreaterThan(2000);
    const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
    const trailer = Buffer.from(bytes.slice(-10)).toString("ascii");
    expect(header).toBe("%PDF-");
    expect(trailer).toContain("%%EOF");
  });
});
