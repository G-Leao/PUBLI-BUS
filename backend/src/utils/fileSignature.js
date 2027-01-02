/** Confere a assinatura real do arquivo, não só o MIME declarado. */
export function hasValidSignature(buffer, mime) {
  if (!buffer || buffer.length < 12) return false;
  const b = buffer;
  if (mime === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === "image/png")
    return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (mime === "image/webp")
    return b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  if (mime === "video/mp4") return b.toString("ascii", 4, 8) === "ftyp";
  return false;
}

export function assertValidSignature(buffer, mime) {
  if (!hasValidSignature(buffer, mime)) {
    const error = new Error("Conteúdo do arquivo não corresponde ao tipo declarado");
    error.statusCode = 400;
    throw error;
  }
}

