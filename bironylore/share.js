// Draws a twist as a 4:5 painting in its frame and hands it to the device's share menu, or saves it.
import { ART } from "./art/list.js";
import { SCENES } from "./art/scenes.js";
import { artUrl, hasStamp, pickGreat, sceneUrl } from "./stamps.js";

const W = 1080, H = 1350, F = 46, PAD = 104;
const CREAM = "#f3e6c8";

/** A Claude artifact can't share or save files, so the button stays away there. */
export const canShare = !window.claude;

function lines(ctx, text) {
  const out = [""];
  for (const word of text.split(/\s+/)) {
    const next = `${out.at(-1)} ${word}`.trim();
    if (ctx.measureText(next).width > W - 2 * PAD && out.at(-1)) out.push(word);
    else out[out.length - 1] = next;
  }
  return out;
}

/** Wraps text, shrinking it until it fits the height. */
function fit(ctx, text, font, size, height) {
  let rows;
  do { ctx.font = `${font} ${size}px ${font.includes("400") ? "Pinyon" : "Cormorant"}`; rows = lines(ctx, text); size -= 2; }
  while (rows.length * size * 1.22 > height && size > 28);
  return { rows, font: ctx.font, step: size * 1.22 };
}

async function picture(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** The carved frame: four corners, and four sides with the pattern repeated a whole number of times. */
async function drawFrame(ctx) {
  const image = await picture(new URL("art/gallery/frame.webp", import.meta.url).href);
  const s = image.width, c = s / 5, side = s - 2 * c;
  ctx.filter = "brightness(.84)";
  for (let turn = 0; turn < 4; turn++) {
    const [w, h] = turn % 2 ? [H, W] : [W, H];
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((turn * Math.PI) / 2);
    ctx.translate(-w / 2, -h / 2);
    const count = Math.round((w - 2 * F) / (side * (F / c))), step = (w - 2 * F) / count;
    for (let i = 0; i < count; i++) ctx.drawImage(image, c, 0, side, c, F + i * step, 0, step + 1, F);
    ctx.drawImage(image, 0, 0, c, c, 0, 0, F, F);
    ctx.restore();
  }
  ctx.filter = "none";
}

/** The little engraving, its edges melting into the painting. */
async function drawFace(ctx, id, x, y, w) {
  const face = await picture(artUrl(id)), h = w * 1.25;
  const soft = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const p = soft.getContext("2d");
  p.filter = "sepia(.75) saturate(1.3) brightness(.8)";
  p.drawImage(face, 0, 0, w, h);
  p.filter = "none";
  p.globalCompositeOperation = "destination-in";
  p.scale(1, 1.25);
  const fade = p.createRadialGradient(w / 2, w / 2, w * 0.24, w / 2, w / 2, w / 2);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "#0000");
  p.fillStyle = fade;
  p.fillRect(0, 0, w, w);
  Object.assign(ctx, { globalCompositeOperation: "screen", globalAlpha: 0.6 });
  ctx.drawImage(soft, x, y);
  Object.assign(ctx, { globalCompositeOperation: "source-over", globalAlpha: 1 });
}

export async function drawPicture({ headline, twist, great = pickGreat(`${headline} ${twist}`) }) {
  await Promise.all(["400 90px Pinyon", "italic 600 60px Cormorant"].map((font) => document.fonts.load(font)));
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  const dark = "#020b0d";
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, W, H);

  // The words sit along the bottom, so how tall they are says where the painting sinks into the dark.
  const about = [great && SCENES[great] && `${SCENES[great].title}, ${SCENES[great].by}`, great && ART[great]?.[2] && `Portrait: ${ART[great][2]}`].filter(Boolean);
  const story = fit(ctx, twist, "italic 600", 58, 430), title = fit(ctx, headline, "400", 88, 210);
  const foot = H - F - 48;
  const small = foot - 62 - about.length * 30;
  const storyTop = small - 26 - story.rows.length * story.step;
  const titleTop = storyTop - title.rows.length * title.step - 8;

  const scene = sceneUrl(great) && await picture(sceneUrl(great));
  if (scene) {
    const tall = Math.min(H, titleTop + 330);
    const scale = Math.max(W / scene.width, tall / scene.height);
    const [x, y] = SCENES[great].at.split(" ").map((n) => parseFloat(n) / 100);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, tall);
    ctx.clip();
    ctx.drawImage(scene, (W - scene.width * scale) * x, (tall - scene.height * scale) * y, scene.width * scale, scene.height * scale);
    ctx.restore();
    const fade = ctx.createLinearGradient(0, 0, 0, tall);
    fade.addColorStop(Math.max(0, (titleTop - 230) / tall), "#020b0d00");
    fade.addColorStop(titleTop / tall, "#020b0da8");
    fade.addColorStop(1, dark);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, W, tall + 1);
  }
  if (great && hasStamp(great)) await drawFace(ctx, great, W - F - 250, titleTop - 190, 210);

  Object.assign(ctx, { shadowColor: "#000c", shadowBlur: 14 });
  const ink = ctx.createLinearGradient(PAD, 0, W - PAD, 0);
  ink.addColorStop(0.45, CREAM);
  ink.addColorStop(1, "#f3e6c899");
  const write = ({ rows, font, step }, top, color) => {
    Object.assign(ctx, { font, fillStyle: color });
    rows.forEach((row, i) => ctx.fillText(row, PAD, top + (i + 0.8) * step));
  };
  write(title, titleTop, ink);
  write(story, storyTop, "#fff3d2");

  // What the painting is, whose portrait it is when the license asks, and who we are.
  let size = 25;
  do ctx.font = `italic 600 ${size--}px Cormorant`; while (about.some((line) => ctx.measureText(line).width > W - 2 * PAD));
  ctx.fillStyle = "#d9ccab";
  about.forEach((line, i) => ctx.fillText(line, PAD, small + 24 + i * 30));
  ctx.drawImage(await picture(new URL("icons/toast.webp", import.meta.url).href), PAD - 6, foot - 58, 72, 76);
  ctx.fillStyle = CREAM;
  ctx.font = "400 46px Pinyon";
  ctx.fillText("b’ironyLore", PAD + 84, foot - 4);
  ctx.shadowColor = "#0000";
  await drawFrame(ctx);
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

export async function sharePicture(card) {
  const file = new File([await drawPicture(card)], "bironylore.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (error) { if (error.name === "AbortError") return; }
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
