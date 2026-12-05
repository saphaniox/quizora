import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export interface ResultCardData {
  quizTitle: string;
  category: string;
  levelName: string;
  difficulty: string;
  percentage: number;
  score: number;
  maxScore: number;
  shareUrl: string;
}

function drawWrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      context.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines === maxLines) break;
    } else {
      line = candidate;
    }
  }
  if (lines < maxLines && line) {
    context.fillText(line, x, y + lines * lineHeight);
    lines += 1;
  }
  return lines;
}

function renderCard(data: ResultCardData): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your device couldn’t prepare the score card.");

  const background = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  background.addColorStop(0, "#0b1220");
  background.addColorStop(1, "#173b73");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#1b9aaa";
  context.beginPath();
  context.arc(950, 135, 250, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(255,255,255,0.06)";
  context.beginPath();
  context.arc(950, 135, 190, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ffffff";
  context.font = "700 48px Arial, sans-serif";
  context.fillText("QUITECH", 80, 110);
  context.fillStyle = "#a9c8ee";
  context.font = "600 30px Arial, sans-serif";
  context.fillText("PRACTICE PROGRESS", 80, 250);
  context.fillStyle = "#ffffff";
  context.font = "700 212px Arial, sans-serif";
  context.fillText(`${data.percentage}%`, 70, 510);

  context.fillStyle = "#a9c8ee";
  context.font = "600 34px Arial, sans-serif";
  context.fillText(`${data.score} of ${data.maxScore} correct`, 84, 590);

  context.fillStyle = "#ffffff";
  context.font = "700 54px Arial, sans-serif";
  drawWrappedText(context, data.quizTitle, 80, 745, 910, 70, 3);

  context.fillStyle = "#c8d8ec";
  context.font = "500 32px Arial, sans-serif";
  const detail = `${data.category}  ·  ${data.levelName}  ·  ${data.difficulty}`;
  drawWrappedText(context, detail, 80, 1000, 910, 46, 2);

  context.fillStyle = "#ffffff";
  context.font = "600 36px Arial, sans-serif";
  context.fillText("Keep learning. Keep moving.", 80, 1195);
  context.fillStyle = "#a9c8ee";
  context.font = "500 28px Arial, sans-serif";
  context.fillText("quitech.online", 80, 1255);

  return canvas;
}

export async function shareResultCard(data: ResultCardData): Promise<"shared" | "downloaded"> {
  const canvas = renderCard(data);
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((encoded) => {
      if (encoded) resolve(encoded);
      else reject(new Error("Your device couldn’t encode the score card."));
    }, "image/png");
  }).catch((failure: unknown) => {
    if (failure instanceof Error) throw failure;
    throw new Error("Your device couldn’t encode the score card.");
  });
  const file = new File([blob], "quitech-score-card.png", { type: "image/png" });
  const text = `A ${data.percentage}% practice score in ${data.quizTitle}. Try the quiz: ${data.shareUrl}`;

  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    const { uri } = await Filesystem.writeFile({
      path: `quitech-score-card-${Date.now()}.png`,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: "My Quitech score card",
      text,
      url: data.shareUrl,
      files: [uri],
      dialogTitle: "Share your score card",
    });
    return "shared";
  }

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: "My Quitech score card",
      text,
      url: data.shareUrl,
      files: [file],
    });
    return "shared";
  }

  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  return "downloaded";
}
