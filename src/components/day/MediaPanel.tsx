import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import type { MediaItem, MediaKind } from '@/types';
import { UploadCloud, X, FileText, Play, ImageIcon } from 'lucide-react';
import { fileToDataUrl, formatBytes, cn } from '@/lib/utils';
import { storage } from '@/lib/storage';

function kindFor(file: File): MediaKind {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type === 'application/pdf') return 'pdf';
  return 'file';
}

export function MediaPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files);
      if (!arr.length) return;
      setProgress(0);
      const items: MediaItem[] = [];
      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        const kind = kindFor(f);
        // Try cloud upload first — falls back to inline base64 if offline / not signed in.
        const cloudUrl = await storage.uploadMedia(f);
        if (cloudUrl) {
          items.push({
            id: nanoid(),
            kind,
            name: f.name,
            url: cloudUrl,
            size: f.size,
            mime: f.type,
            addedAt: Date.now(),
          });
        } else {
          const dataUrl = await fileToDataUrl(f);
          items.push({
            id: nanoid(),
            kind,
            name: f.name,
            url: dataUrl,
            dataUrl,
            size: f.size,
            mime: f.type,
            addedAt: Date.now(),
          });
        }
        setProgress(Math.round(((i + 1) / arr.length) * 100));
      }
      updateDay(selectedDate, (d) => ({ ...d, media: [...items, ...d.media] }));
      setTimeout(() => setProgress(null), 400);
    },
    [selectedDate, updateDay],
  );

  function remove(id: string) {
    const item = day.media.find((m) => m.id === id);
    if (item && item.url.startsWith('http')) {
      // Best-effort cloud cleanup; fire-and-forget.
      storage.deleteMediaByUrl(item.url);
    }
    updateDay(selectedDate, (d) => ({ ...d, media: d.media.filter((m) => m.id !== id) }));
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'card cursor-pointer p-6 text-center transition-all',
          drag ? 'border-accent-500/60 bg-accent-500/[0.06]' : 'hover:bg-white/[0.04]',
        )}
      >
        <UploadCloud size={22} className="mx-auto text-accent-300 mb-2" />
        <div className="text-sm font-medium">Drop files here or click to upload</div>
        <div className="text-[11px] text-ink-400 mt-1">Images · Videos · PDFs · any file</div>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept="image/*,video/*,application/pdf"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        {progress !== null && (
          <div className="mt-3 h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-accent-500 to-accent-400"
              animate={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {day.media.length === 0 ? null : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          <AnimatePresence initial={false}>
            {day.media.map((m) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group relative aspect-square rounded-xl overflow-hidden bg-ink-800 border border-white/[0.05] hover:border-accent-500/40 transition"
              >
                <button
                  className="absolute inset-0 w-full h-full"
                  onClick={() => setPreview(m)}
                >
                  {m.kind === 'image' && (
                    <img src={m.dataUrl || m.url} alt={m.name} className="object-cover w-full h-full" />
                  )}
                  {m.kind === 'video' && (
                    <div className="relative w-full h-full grid place-items-center bg-gradient-to-br from-ink-800 to-ink-900">
                      <Play size={20} className="text-accent-300" />
                    </div>
                  )}
                  {m.kind === 'pdf' && (
                    <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ink-800 to-ink-900">
                      <FileText size={20} className="text-accent-300" />
                    </div>
                  )}
                  {m.kind === 'file' && (
                    <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ink-800 to-ink-900">
                      <ImageIcon size={20} className="text-ink-400" />
                    </div>
                  )}
                </button>
                <div className="absolute left-2 right-2 bottom-2 text-[10px] text-white/90 truncate flex items-center justify-between">
                  <span className="truncate">{m.name}</span>
                  <span className="opacity-70 ml-2">{formatBytes(m.size)}</span>
                </div>
                <button
                  onClick={() => remove(m.id)}
                  className="absolute top-1.5 right-1.5 size-6 grid place-items-center rounded-full bg-black/60 backdrop-blur opacity-0 group-hover:opacity-100 transition"
                  aria-label="Remove media"
                ><X size={12} /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/85 grid place-items-center p-6"
            onClick={() => setPreview(null)}
          >
            <button
              className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20"
              onClick={() => setPreview(null)}
            ><X size={18} /></button>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-w-[92vw] max-h-[88vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {preview.kind === 'image' && (
                <img src={preview.dataUrl || preview.url} className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain" />
              )}
              {preview.kind === 'video' && (
                <video src={preview.dataUrl || preview.url} controls autoPlay className="max-h-[88vh] max-w-[92vw] rounded-xl" />
              )}
              {preview.kind === 'pdf' && (
                <iframe src={preview.dataUrl || preview.url} className="w-[88vw] h-[85vh] rounded-xl bg-white" />
              )}
              {preview.kind === 'file' && (
                <a href={preview.dataUrl || preview.url} download={preview.name}
                   className="btn-primary">Download {preview.name}</a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
