import { DragEvent, useRef, useState } from 'react';

/** Área que aceita arquivos arrastados do computador. */
export function useArrastarArquivos(onFiles: (files: File[]) => void, disabled = false) {
  const [arrastando, setArrastando] = useState(false);
  const contador = useRef(0);

  const temArquivo = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');

  const handlers = {
    onDragEnter: (e: DragEvent) => {
      if (!temArquivo(e)) return;
      e.preventDefault();
      if (disabled) return;
      contador.current += 1;
      setArrastando(true);
    },
    onDragOver: (e: DragEvent) => {
      if (!temArquivo(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    },
    onDragLeave: (e: DragEvent) => {
      if (!temArquivo(e)) return;
      contador.current = Math.max(0, contador.current - 1);
      if (contador.current === 0) setArrastando(false);
    },
    onDrop: (e: DragEvent) => {
      if (!temArquivo(e)) return;
      e.preventDefault();
      contador.current = 0;
      setArrastando(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files ?? []);
      if (files.length) onFiles(files);
    },
  };

  return { arrastando, handlers };
}
