// Draws a twist as a 4:5 picture and hands it to the device's share menu, or saves it.

const W = 1080, H = 1350, PAD = 84;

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

/** Writes wrapped text, shrinking it until it fits the height. Returns where it ended. */
function write(ctx, text, font, size, top, height) {
  let rows;
  do { ctx.font = `${font.weight} ${size}px ${font.family}`; rows = lines(ctx, text); size -= 4; }
  while (rows.length * size * 1.22 > height && size > 28);
  for (const row of rows) { top += size * 1.22; ctx.fillText(row, PAD, top); }
  return top;
}

async function bust() {
  const svg = document.querySelector(".bust svg").cloneNode(true);
  svg.setAttribute("width", 840);
  svg.setAttribute("height", 1000);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await image.decode();
  return image;
}

export async function drawPicture({ headline, twist, color }) {
  const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink");
  await Promise.all([document.fonts.load("90px Shrikhand"), document.fonts.load('700 60px "Space Grotesk"')]);
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(await bust(), W - 560, H - 640, 540, 643);
  ctx.fillStyle = ink;
  const end = write(ctx, headline, { weight: 400, family: "Shrikhand" }, 100, 60, 230);
  write(ctx, twist, { weight: 700, family: '"Space Grotesk"' }, 66, end + 24, H - 640 - end - 40);
  ctx.font = '700 40px "Space Grotesk"';
  ctx.fillText("b'ironyLore", PAD, H - PAD);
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
