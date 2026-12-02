import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export function openPalacePdf(url) {
  const job = getDocument({ url, isEvalSupported:false, enableXfa:false, useSystemFonts:true });
  return { ready:job.promise, dispose:() => job.destroy() };
}
