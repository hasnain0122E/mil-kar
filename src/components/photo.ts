const MAX_SIDE = 1280;
const MAX_BASE64 = 700_000;

/** Shrinks a photo to a JPEG of at most 1280 px and 700,000 base64 characters. */
export async function shrinkPhoto(file: File): Promise<{ blob: Blob; base64: string }> {
  const bitmap = await createImageBitmap(file);
  let side = MAX_SIDE;
  for (const quality of [0.8, 0.65, 0.5, 0.5, 0.5]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "white"; // see-through PNGs would turn black
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (base64.length <= MAX_BASE64) {
      bitmap.close();
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      return { blob: new Blob([bytes], { type: "image/jpeg" }), base64 };
    }
    if (quality === 0.5) side *= 0.75;
  }
  throw new Error("Photo is too large");
}
