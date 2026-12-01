import { useEffect, useRef, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { renderAsync } from 'docx-preview';
import { Button } from '../ui/Button';
import styles from './FilePreviewDialog.module.css';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

type PreviewFile = {
  name: string;
  url: string;
  type: string;
};

function extension(name: string) {
  return name.split('.').pop()?.toLowerCase() || '';
}

function isDocx(file: PreviewFile) {
  return file.type.includes('wordprocessingml') || extension(file.name) === 'docx';
}

function isLegacyDoc(file: PreviewFile) {
  return file.type === 'application/msword' || (extension(file.name) === 'doc' && extension(file.name) !== 'docx');
}

function isText(file: PreviewFile) {
  return file.type.startsWith('text/') || extension(file.name) === 'txt';
}

function isPdf(file: PreviewFile) {
  return file.type === 'application/pdf' || extension(file.name) === 'pdf';
}

export const FilePreviewDialog = ({ file, onClose }: { file: PreviewFile; onClose: () => void }) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const download = () => {
    const link = document.createElement('a');
    link.href = file.url;
    link.download = file.name;
    link.click();
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={file.name}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.toolbar}>
          <h2 className={styles.title}>{file.name}</h2>
          <div className={styles.toolbarActions}>
            <Button type="button" variant="secondary" size="sm" onClick={download}>Download</Button>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close preview">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className={styles.stage}>
          <PreviewBody file={file} />
        </div>
      </div>
    </div>
  );
};

function PreviewBody({ file }: { file: PreviewFile }) {
  if (file.type.startsWith('image/')) {
    return <img src={file.url} alt={file.name} className={styles.image} />;
  }
  if (file.type.startsWith('video/')) {
    return <video src={file.url} controls className={styles.video} />;
  }
  if (file.type.startsWith('audio/')) {
    return (
      <div className={styles.audioCard}>
        <p className={styles.audioName}>{file.name}</p>
        <audio src={file.url} controls className={styles.audio} />
      </div>
    );
  }
  if (isPdf(file)) return <PdfView url={file.url} />;
  if (isDocx(file)) return <DocxView url={file.url} />;
  if (isText(file)) return <TextView url={file.url} />;
  if (isLegacyDoc(file)) {
    return (
      <div className={styles.notice}>
        <p>Older Word .doc files cannot be rendered in the browser.</p>
        <p>Use Download to open this file locally.</p>
      </div>
    );
  }
  return (
    <div className={styles.notice}>
      <p>This file type does not have an in-app preview.</p>
      <p>Use Download to open it locally.</p>
    </div>
  );
}

function stepZoom(current: number, direction: -1 | 1) {
  const next = Math.round((current + direction * 0.15) * 100) / 100;
  return Math.min(2.2, Math.max(0.7, next));
}

function ZoomControls({ zoom, onZoom }: { zoom: number; onZoom: (next: number) => void }) {
  return (
    <>
      <button type="button" className={styles.iconButton} onClick={() => onZoom(stepZoom(zoom, -1))} aria-label="Zoom out">
        <ZoomOut size={16} />
      </button>
      <span>{Math.round(zoom * 100)}%</span>
      <button type="button" className={styles.iconButton} onClick={() => onZoom(stepZoom(zoom, 1))} aria-label="Zoom in">
        <ZoomIn size={16} />
      </button>
    </>
  );
}

function PdfView({ url }: { url: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      const host = hostRef.current;
      if (!host) return;
      host.replaceChildren();
      try {
        const response = await fetch(url);
        const data = await response.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;
        setPages(pdf.numPages);
        const pixelRatio = window.devicePixelRatio || 1;
        const scale = 1.35;
        for (let index = 1; index <= pdf.numPages; index += 1) {
          const pdfPage = await pdf.getPage(index);
          if (cancelled) return;
          const viewport = pdfPage.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.className = styles.canvas;
          canvas.width = Math.floor(viewport.width * pixelRatio);
          canvas.height = Math.floor(viewport.height * pixelRatio);
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;
          host.appendChild(canvas);
          await pdfPage.render({
            canvas,
            viewport,
            transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
          }).promise;
        }
      } catch {
        if (!cancelled) setError('This PDF could not be rendered.');
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <div className={styles.notice}><p>{error}</p></div>;

  return (
    <div className={styles.pdfWrap}>
      <div className={styles.pdfTools}>
        <span>{pages ? `${pages} ${pages === 1 ? 'page' : 'pages'}` : 'Opening PDF…'}</span>
        <ZoomControls zoom={zoom} onZoom={setZoom} />
      </div>
      <div className={styles.zoomLayer} style={{ zoom }}>
        <div ref={hostRef} className={styles.pageStack} />
      </div>
    </div>
  );
}

function DocxView({ url }: { url: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const host = hostRef.current;
      if (!host) return;
      host.replaceChildren();
      try {
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        if (cancelled || !hostRef.current) return;
        await renderAsync(buffer, hostRef.current, hostRef.current, {
          className: 'docx',
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
          ignoreFonts: false,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
        });
      } catch {
        if (!cancelled) setError('This Word document could not be rendered.');
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <div className={styles.notice}><p>{error}</p></div>;
  return (
    <div className={styles.pdfWrap}>
      <div className={styles.pdfTools}>
        <span>Document</span>
        <ZoomControls zoom={zoom} onZoom={setZoom} />
      </div>
      <div className={styles.zoomLayer} style={{ zoom }}>
        <div ref={hostRef} className={styles.pageStack} />
      </div>
    </div>
  );
}

function TextView({ url }: { url: string }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((response) => response.text())
      .then((value) => {
        if (!cancelled) setText(value);
      })
      .catch(() => {
        if (!cancelled) setError('This text file could not be read.');
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <div className={styles.notice}><p>{error}</p></div>;
  return <pre className={styles.text}>{text || 'Opening text…'}</pre>;
}
