import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { Certificate } from "@/types/quiz";
import { getCertificateTier } from "@/lib/certificate-awards";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import i18n, { type Language } from "@/lib/i18n";

type PdfColor = readonly [number, number, number];

function getPdfLanguage(): Language {
  const language = (i18n.resolvedLanguage ?? i18n.language).split("-")[0];
  return language === "sw" || language === "fr" || language === "es" || language === "pt"
    ? language
    : "en";
}

async function logoDataUrl(size: number, opacity = 1): Promise<string | null> {
  if (typeof document === "undefined") return null;

  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      if (!context) {
        resolve(null);
        return;
      }

      context.clearRect(0, 0, size, size);
      context.globalAlpha = opacity;
      context.drawImage(image, 0, 0, size, size);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => resolve(null);
    image.src = "/logo.png";
  });
}

function fittedCenteredText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxLines: number,
  maxFontSize: number,
  minFontSize: number,
): number {
  let fontSize = maxFontSize;
  let lines = doc.splitTextToSize(text, maxWidth) as string[];

  while (lines.length > maxLines && fontSize > minFontSize) {
    fontSize -= 1;
    doc.setFontSize(fontSize);
    lines = doc.splitTextToSize(text, maxWidth) as string[];
  }

  const lineHeight = fontSize * 1.08;
  doc.text(lines, x, y, { align: "center", lineHeightFactor: 1.08 });
  return y + Math.max(0, lines.length - 1) * lineHeight;
}

function setDrawColor(doc: jsPDF, color: PdfColor): void {
  doc.setDrawColor(color[0], color[1], color[2]);
}

function setFillColor(doc: jsPDF, color: PdfColor): void {
  doc.setFillColor(color[0], color[1], color[2]);
}

function drawCornerOrnament(
  doc: jsPDF,
  x: number,
  y: number,
  horizontal: 1 | -1,
  vertical: 1 | -1,
  blue: PdfColor,
  gold: PdfColor,
): void {
  setDrawColor(doc, gold);
  doc.setLineWidth(3);
  doc.line(x, y, x + horizontal * 86, y);
  doc.line(x, y, x, y + vertical * 86);

  setDrawColor(doc, blue);
  doc.setLineWidth(1.1);
  doc.line(x + horizontal * 14, y + vertical * 14, x + horizontal * 70, y + vertical * 14);
  doc.line(x + horizontal * 14, y + vertical * 14, x + horizontal * 14, y + vertical * 70);

  setFillColor(doc, [251, 252, 248]);
  setDrawColor(doc, gold);
  doc.setLineWidth(1);
  doc.circle(x + horizontal * 34, y + vertical * 34, 5, "FD");
  setFillColor(doc, blue);
  doc.circle(x + horizontal * 34, y + vertical * 34, 1.8, "F");
}

function drawCertificateFrame(
  doc: jsPDF,
  width: number,
  height: number,
  blue: PdfColor,
  gold: PdfColor,
): void {
  setDrawColor(doc, [15, 23, 42]);
  doc.setLineWidth(1.2);
  doc.rect(22, 22, width - 44, height - 44);

  setDrawColor(doc, blue);
  doc.setLineWidth(4);
  doc.roundedRect(30, 30, width - 60, height - 60, 8, 8, "S");

  setDrawColor(doc, gold);
  doc.setLineWidth(1.4);
  doc.rect(43, 43, width - 86, height - 86);

  setDrawColor(doc, [203, 213, 225]);
  doc.setLineWidth(0.8);
  doc.rect(56, 56, width - 112, height - 112);

  setFillColor(doc, [232, 240, 254]);
  doc.rect(width / 2 - 120, 30, 240, 4, "F");
  doc.rect(width / 2 - 120, height - 34, 240, 4, "F");
  setFillColor(doc, [245, 229, 184]);
  doc.rect(width / 2 - 82, 43, 164, 2, "F");
  doc.rect(width / 2 - 82, height - 45, 164, 2, "F");

  drawCornerOrnament(doc, 49, 49, 1, 1, blue, gold);
  drawCornerOrnament(doc, width - 49, 49, -1, 1, blue, gold);
  drawCornerOrnament(doc, 49, height - 49, 1, -1, blue, gold);
  drawCornerOrnament(doc, width - 49, height - 49, -1, -1, blue, gold);
}

function drawDivider(doc: jsPDF, width: number, y: number, blue: PdfColor, gold: PdfColor): void {
  setDrawColor(doc, gold);
  doc.setLineWidth(1.2);
  doc.line(width / 2 - 128, y, width / 2 - 22, y);
  doc.line(width / 2 + 22, y, width / 2 + 128, y);
  setFillColor(doc, blue);
  doc.circle(width / 2, y, 3.2, "F");
  setFillColor(doc, gold);
  doc.circle(width / 2 - 12, y, 2, "F");
  doc.circle(width / 2 + 12, y, 2, "F");
}

function drawDiamondWatermark(doc: jsPDF, width: number): void {
  const center = width / 2;
  const topY = 120;
  const upperY = 164;
  const crownY = 218;
  const bottomY = 447;
  const upperLeft = center - 128;
  const upperRight = center + 128;
  const left = center - 214;
  const right = center + 214;

  setFillColor(doc, [248, 250, 252]);
  doc.triangle(center, topY, left, crownY, center, bottomY, "F");
  doc.triangle(center, topY, right, crownY, center, bottomY, "F");
  setFillColor(doc, [253, 250, 240]);
  doc.triangle(center, topY, upperLeft, upperY, left, crownY, "F");
  doc.triangle(center, topY, upperRight, upperY, right, crownY, "F");

  setDrawColor(doc, [219, 231, 248]);
  doc.setLineWidth(0.75);
  doc.line(center, topY, upperLeft, upperY);
  doc.line(upperLeft, upperY, left, crownY);
  doc.line(left, crownY, center, bottomY);
  doc.line(center, bottomY, right, crownY);
  doc.line(right, crownY, upperRight, upperY);
  doc.line(upperRight, upperY, center, topY);
  doc.line(left, crownY, right, crownY);
  doc.line(center, topY, center, bottomY);
  doc.line(center, topY, left, crownY);
  doc.line(center, topY, right, crownY);
  doc.line(upperLeft, upperY, center, crownY);
  doc.line(upperRight, upperY, center, crownY);
  doc.line(left, crownY, center, crownY);
  doc.line(right, crownY, center, crownY);

  setDrawColor(doc, [239, 224, 185]);
  doc.setLineWidth(0.9);
  doc.line(upperLeft, upperY, upperRight, upperY);
  doc.line(upperLeft, upperY, center, bottomY);
  doc.line(upperRight, upperY, center, bottomY);
}

function drawGoldWatermark(doc: jsPDF, width: number): void {
  const centerX = width / 2;
  const centerY = 300;

  setDrawColor(doc, [249, 235, 190]);
  doc.setLineWidth(2);
  doc.circle(centerX, centerY, 170, "S");
  doc.circle(centerX, centerY, 156, "S");

  setDrawColor(doc, [252, 244, 218]);
  doc.setLineWidth(1);
  for (let angle = 0; angle < 360; angle += 15) {
    const radians = (angle * Math.PI) / 180;
    doc.line(
      centerX + Math.cos(radians) * 162,
      centerY + Math.sin(radians) * 162,
      centerX + Math.cos(radians) * 170,
      centerY + Math.sin(radians) * 170,
    );
  }

  const crown = [
    [centerX - 72, centerY - 38],
    [centerX - 48, centerY + 8],
    [centerX - 20, centerY - 20],
    [centerX, centerY + 12],
    [centerX + 20, centerY - 20],
    [centerX + 48, centerY + 8],
    [centerX + 72, centerY - 38],
  ] as const;
  setDrawColor(doc, [246, 226, 168]);
  doc.setLineWidth(7);
  for (let index = 0; index < crown.length - 1; index += 1) {
    const from = crown[index]!;
    const to = crown[index + 1]!;
    doc.line(from[0], from[1], to[0], to[1]);
  }
  doc.line(centerX - 48, centerY + 28, centerX + 48, centerY + 28);
  doc.line(centerX - 48, centerY + 48, centerX + 48, centerY + 48);
}

function drawPlatinumWatermark(doc: jsPDF, width: number): void {
  const centerX = width / 2;
  const centerY = 300;

  setDrawColor(doc, [235, 239, 245]);
  doc.setLineWidth(3);
  doc.circle(centerX, centerY, 92, "S");
  doc.circle(centerX, centerY, 76, "S");

  const starPoints = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? 58 : 25;
    return [centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius] as const;
  });
  setDrawColor(doc, [229, 234, 241]);
  doc.setLineWidth(3);
  for (let index = 0; index < starPoints.length; index += 1) {
    const from = starPoints[index]!;
    const to = starPoints[(index + 1) % starPoints.length]!;
    doc.line(from[0], from[1], to[0], to[1]);
  }

  setDrawColor(doc, [235, 239, 245]);
  doc.setLineWidth(2);
  doc.line(centerX - 52, centerY + 75, centerX - 84, centerY + 180);
  doc.line(centerX - 84, centerY + 180, centerX - 8, centerY + 140);
  doc.line(centerX + 52, centerY + 75, centerX + 84, centerY + 180);
  doc.line(centerX + 84, centerY + 180, centerX + 8, centerY + 140);
}

async function buildCertificatePdf(
  certificate: Certificate,
  verifyUrl: string,
  options: { sample?: boolean } = {},
): Promise<{ blob: Blob; dataUri: string; filename: string }> {
  const isSample = options.sample === true;
  const language = getPdfLanguage();
  const text = (key: string, values?: Record<string, string | number>) =>
    i18n.t(key, { lng: language, ...values });
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  const navy = [12, 21, 38] as const;
  const slate = [100, 116, 139] as const;
  const tier = getCertificateTier(certificate);
  const blue =
    tier === "diamond"
      ? ([3, 105, 161] as const)
      : tier === "platinum"
        ? ([71, 85, 105] as const)
        : tier === "gold"
          ? ([161, 98, 7] as const)
          : ([37, 99, 235] as const);
  const emerald = [4, 120, 87] as const;
  const gold =
    tier === "diamond"
      ? ([125, 211, 252] as const)
      : tier === "platinum"
        ? ([148, 163, 184] as const)
        : tier === "gold"
          ? ([202, 138, 4] as const)
          : ([180, 132, 45] as const);
  const paper =
    tier === "gold"
      ? ([255, 252, 239] as const)
      : tier === "platinum"
        ? ([250, 251, 253] as const)
        : tier === "diamond"
          ? ([247, 251, 255] as const)
          : ([251, 252, 248] as const);
  const issuedDate = new Intl.DateTimeFormat(language, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(certificate.issuedAt));
  const [logo, watermark] = await Promise.all([logoDataUrl(128), logoDataUrl(512, 0.045)]);
  const qrCode = isSample
    ? null
    : await QRCode.toDataURL(verifyUrl, {
        errorCorrectionLevel: "H",
        margin: 1,
        width: 256,
      });

  doc.setProperties({
    title: text("certPdfMetadataTitle", { name: certificate.playerName }),
    subject: text("certPdfMetadataSubject", { quiz: certificate.quizTitle }),
    author: text("certPdfMetadataAuthor"),
    creator: "Quitech",
    keywords: text("certPdfMetadataKeywords"),
  });

  setFillColor(doc, paper);
  doc.rect(0, 0, width, height, "F");

  if (tier === "diamond") {
    drawDiamondWatermark(doc, width);
  } else if (tier === "gold") {
    drawGoldWatermark(doc, width);
  } else if (tier === "platinum") {
    drawPlatinumWatermark(doc, width);
  }

  if (watermark) {
    doc.addImage(watermark, "PNG", width / 2 - 125, height / 2 - 125, 250, 250);
  }

  drawCertificateFrame(doc, width, height, blue, gold);

  if (logo) {
    doc.addImage(logo, "PNG", 72, 58, 44, 44);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text("Quitech", logo ? 126 : 72, 76);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text(text("certPdfLearnTagline"), logo ? 126 : 72, 92);
  doc.setFontSize(7.5);
  doc.text(text("certPdfPoweredBy"), logo ? 126 : 72, 106);

  const badgeColor: PdfColor =
    tier === "diamond"
      ? [3, 105, 161]
      : tier === "platinum"
        ? [71, 85, 105]
        : tier === "gold"
          ? [146, 64, 14]
          : [4, 120, 87];
  const badgeFill: PdfColor =
    tier === "diamond"
      ? [224, 242, 254]
      : tier === "platinum"
        ? [241, 245, 249]
        : tier === "gold"
          ? [254, 243, 199]
          : [236, 253, 245];
  doc.setDrawColor(badgeColor[0], badgeColor[1], badgeColor[2]);
  doc.setFillColor(badgeFill[0], badgeFill[1], badgeFill[2]);
  doc.roundedRect(width - 218, 62, 146, 32, 6, 6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(badgeColor[0], badgeColor[1], badgeColor[2]);
  doc.text(
    isSample
      ? text("certPdfSampleBadge")
      : text("certPdfQuestionBadge", { count: certificate.maxScore }),
    width - 145,
    82,
    { align: "center" },
  );

  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(text("certPdfAchievementTitle"), width / 2, 132, { align: "center" });
  drawDivider(doc, width, 148, blue, gold);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.text(text("certPdfPresentedWithPride"), width / 2, 174, { align: "center" });

  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(36);
  const nameBottom = fittedCenteredText(
    doc,
    certificate.playerName,
    width / 2,
    214,
    width - 240,
    2,
    36,
    23,
  );

  setDrawColor(doc, gold);
  doc.setLineWidth(0.9);
  doc.line(width / 2 - 150, nameBottom + 10, width / 2 + 150, nameBottom + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text(
    certificate.maxScore === 500
      ? text("certPdfCompletionFull")
      : text("certPdfCompletionQuiz", { count: certificate.maxScore }),
    width / 2,
    nameBottom + 32,
    {
      align: "center",
      maxWidth: width - 240,
    },
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  fittedCenteredText(
    doc,
    certificate.quizTitle,
    width / 2,
    nameBottom + 63,
    width - 290,
    2,
    20,
    16,
  );

  doc.setFont("helvetica", "italic");
  doc.setFontSize(10);
  doc.setTextColor(emerald[0], emerald[1], emerald[2]);
  doc.text(text("certPdfAwardedRecognition"), width / 2, 357, { align: "center" });

  const detailY = 375;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(96, detailY, width - 192, 62, 7, 7, "FD");
  doc.line(width / 3, detailY + 12, width / 3, detailY + 50);
  doc.line((width / 3) * 2, detailY + 12, (width / 3) * 2, detailY + 50);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text(text("certPdfFinalScore"), width / 6, detailY + 20, { align: "center" });
  doc.text(text("certPdfDateIssued"), width / 2, detailY + 20, { align: "center" });
  doc.text(text("certPdfCountry"), (width / 6) * 5, detailY + 20, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(emerald[0], emerald[1], emerald[2]);
  doc.text(`${certificate.percentage}%`, width / 6, detailY + 44, { align: "center" });
  doc.setFontSize(11);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text(issuedDate, width / 2, detailY + 44, { align: "center" });
  doc.text(certificate.countryName ?? text("certPdfNotProvided"), (width / 6) * 5, detailY + 44, {
    align: "center",
    maxWidth: 160,
  });

  const verifyX = 82;
  const verifyY = 452;
  const verifyWidth = width - 164;
  const verifyHeight = 72;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(verifyX, verifyY, verifyWidth, verifyHeight, 7, 7, "FD");
  doc.line(342, verifyY + 12, 342, verifyY + verifyHeight - 12);
  doc.line(650, verifyY + 12, 650, verifyY + verifyHeight - 12);

  setFillColor(doc, isSample ? [254, 242, 242] : [236, 253, 245]);
  setDrawColor(doc, isSample ? [252, 165, 165] : [167, 243, 208]);
  doc.circle(103, verifyY + 24, 7, "FD");
  setFillColor(doc, isSample ? [185, 28, 28] : emerald);
  doc.circle(103, verifyY + 24, 2.6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const verificationColor = isSample ? [185, 28, 28] : emerald;
  doc.setTextColor(verificationColor[0], verificationColor[1], verificationColor[2]);
  doc.text(isSample ? text("certPdfSampleOnly") : text("certPdfVerifiedOnline"), 118, verifyY + 27);
  doc.setFontSize(11);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text(
    isSample ? text("certPdfNotRealCredential") : text("certPdfVerification"),
    102,
    verifyY + 46,
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text(
    isSample ? text("certPdfSampleDemonstration") : text("certPdfDigitallyVerifiable"),
    102,
    verifyY + 59,
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.text(
    isSample ? text("certPdfDemoReference") : text("certPdfCredentialId"),
    496,
    verifyY + 22,
    {
      align: "center",
    },
  );
  doc.setFontSize(12);
  doc.setTextColor(navy[0], navy[1], navy[2]);
  doc.text(
    isSample ? `SAMPLE-${certificate.maxScore}-QUESTIONS-NOT-VALID` : certificate.code,
    496,
    verifyY + 43,
    { align: "center", maxWidth: 270 },
  );
  doc.setFontSize(8.5);
  doc.setTextColor(slate[0], slate[1], slate[2]);
  doc.setFont("helvetica", "normal");
  doc.text(
    isSample ? text("certPdfSampleCannotVerify") : text("certPdfUseIdOrScan"),
    496,
    verifyY + 58,
    { align: "center" },
  );

  if (qrCode) {
    const qrSize = 54;
    const qrX = 680;
    const qrY = verifyY + 5;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(qrX - 4, qrY - 3, qrSize + 8, qrSize + 8, 3, 3, "F");
    doc.addImage(qrCode, "PNG", qrX, qrY, qrSize, qrSize);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(slate[0], slate[1], slate[2]);
    doc.text(text("certPdfScanToVerify"), qrX + qrSize / 2, verifyY + 65, { align: "center" });
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(185, 28, 28);
    doc.text(text("certPdfSampleOnly"), 707, verifyY + 35, { align: "center" });
    doc.text(text("certPdfNotValid"), 707, verifyY + 48, { align: "center" });
  }

  const filename = isSample
    ? text("certPdfFilenameSample", { count: certificate.maxScore })
    : text("certPdfFilenameCertificate", { code: certificate.code });

  return {
    blob: doc.output("blob"),
    dataUri: doc.output("datauristring"),
    filename,
  };
}

export async function createCertificatePdfBlob(
  certificate: Certificate,
  options: { sample?: boolean } = {},
): Promise<Blob> {
  const { blob } = await buildCertificatePdf(certificate, "", options);
  return blob;
}

/** Render a certificate as a landscape A4 PDF and trigger a download. */
export async function downloadCertificatePdf(
  certificate: Certificate,
  verifyUrl: string,
  options: { sample?: boolean } = {},
): Promise<void> {
  const { blob, dataUri, filename } = await buildCertificatePdf(certificate, verifyUrl, options);
  if (!Capacitor.isNativePlatform()) {
    const link = document.createElement("a");
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return;
  }

  const base64 = dataUri.slice(dataUri.indexOf(",") + 1);
  const { uri } = await Filesystem.writeFile({
    path: filename,
    data: base64,
    // Cache is shareable through Android's FileProvider without public-storage permissions.
    directory: Directory.Cache,
    recursive: true,
  });
  await Share.share({
    title: i18n.t("certPdfShareTitle", { lng: getPdfLanguage() }),
    text: i18n.t("certPdfShareText", { lng: getPdfLanguage() }),
    files: [uri],
    dialogTitle: i18n.t("certPdfShareDialogTitle", { lng: getPdfLanguage() }),
  });
}
