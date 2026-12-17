import QRCode from "qrcode";

function dispararDescarga(dataUrl, nombreArchivo) {
  const enlace = document.createElement("a");
  enlace.href = dataUrl;
  enlace.download = nombreArchivo.endsWith(".png") ? nombreArchivo : `${nombreArchivo}.png`;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
}

export async function descargarQrPng(valorQr, nombreArchivo = "invitacion-qr.png") {
  if (!valorQr) throw new Error("No hay contenido para el código QR.");
  const dataUrl = await QRCode.toDataURL(String(valorQr), {
    errorCorrectionLevel: "M",
    type: "image/png",
    width: 800,
    margin: 4,
    color: { dark: "#000000", light: "#FFFFFF" },
  });
  dispararDescarga(dataUrl, nombreArchivo);
}

export async function descargarTarjetaQrPng({
  valorQr,
  titulo = "Invitación",
  subtitulo = "",
  nombreArchivo = "invitacion.png",
}) {
  if (!valorQr) throw new Error("No hay contenido para el código QR.");
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 980;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, String(valorQr), {
    width: 600,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#FFFFFF" },
  });
  const qrX = (canvas.width - qrCanvas.width) / 2;
  const qrY = 70;
  ctx.drawImage(qrCanvas, qrX, qrY);
  ctx.fillStyle = "#111827";
  ctx.textAlign = "center";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText(titulo, canvas.width / 2, qrY + qrCanvas.height + 70);
  if (subtitulo) {
    ctx.fillStyle = "#4B5563";
    ctx.font = "28px sans-serif";
    ctx.fillText(subtitulo, canvas.width / 2, qrY + qrCanvas.height + 120);
  }
  dispararDescarga(canvas.toDataURL("image/png"), nombreArchivo);
}
