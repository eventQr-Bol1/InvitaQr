function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.Tesseract) return resolve(window.Tesseract);
      existing.addEventListener('load', () => resolve(window.Tesseract));
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Tesseract')));
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => reject(new Error('No se pudo cargar el motor OCR'));
    document.head.appendChild(script);
  });
}

export async function extractTextFromImageWithTesseract(dataUrl) {
  const Tesseract = await loadScriptOnce(
    'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
  );
  const { data } = await Tesseract.recognize(dataUrl, 'spa');
  return data?.text || '';
}
