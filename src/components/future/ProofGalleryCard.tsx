import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, Trophy, Camera } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl } from '@/lib/utils';
import { fromKey } from '@/lib/date';
import { format } from 'date-fns';

export function ProofGalleryCard() {
  const { futureSelf, addProof, removeProof } = useDayStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<typeof futureSelf.proofs[number] | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onFile(file: File) {
    setUploading(true);
    const url = await storage.uploadMedia(file);
    setImageUrl(url ?? (await fileToDataUrl(file)));
    setUploading(false);
  }

  function submit() {
    if (!title.trim()) return;
    addProof({
      title: title.trim(),
      description: description.trim() || undefined,
      url: imageUrl ?? undefined,
      achievedOn: new Date().toISOString().slice(0, 10),
    });
    setTitle('');
    setDescription('');
    setImageUrl(null);
    setOpen(false);
  }

  const items = [...futureSelf.proofs].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Receipts</div>
          <div className="text-lg font-medium mt-0.5 flex items-center gap-2">
            Proof of progress
            <Trophy size={15} className="text-accent-400" />
          </div>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="btn-soft text-xs">
          {open ? <X size={12} /> : <Plus size={12} />} {open ? 'Close' : 'Add proof'}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-4"
          >
            <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.05] space-y-2.5">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What you achieved (e.g. First $1k month · 100kg deadlift)"
                className="input"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One line about how / why this matters (optional)"
                rows={2}
                className="input resize-none"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => inputRef.current?.click()}
                  className="btn-soft text-xs"
                  disabled={uploading}
                >
                  <Camera size={12} /> {uploading ? 'Uploading…' : imageUrl ? 'Change image' : 'Add image'}
                </button>
                {imageUrl && (
                  <div className="size-10 rounded-lg overflow-hidden border border-white/10">
                    <img src={imageUrl} alt="" className="object-cover w-full h-full" />
                  </div>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
                />
                <button onClick={submit} className="btn-primary text-xs ml-auto">Save proof</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <Trophy size={22} className="mx-auto text-ink-400 mb-2 opacity-60" />
          <div className="text-sm text-ink-300">No proofs yet</div>
          <div className="text-[11px] text-ink-400 mt-1">
            Document every win. The receipt is the reward.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          <AnimatePresence initial={false}>
            {items.map((p) => (
              <motion.button
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={() => setPreview(p)}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/[0.05] hover:border-accent-500/40 transition text-left"
              >
                {p.url ? (
                  <img src={p.url} alt={p.title} className="object-cover w-full h-full group-hover:scale-105 transition" />
                ) : (
                  <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ink-800 to-ink-900">
                    <Trophy size={22} className="text-accent-400 opacity-60" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
                <div className="absolute left-3 right-3 bottom-2.5">
                  <div className="text-[10px] uppercase text-accent-300/80 tracking-wider">
                    {format(fromKey(p.achievedOn), 'MMM d, yyyy')}
                  </div>
                  <div className="text-sm font-medium line-clamp-2 leading-tight mt-0.5">{p.title}</div>
                </div>
              </motion.button>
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
              className="max-w-[860px] w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {preview.url && (
                <img src={preview.url} className="max-h-[70vh] mx-auto rounded-2xl object-contain" />
              )}
              <div className="mt-5 card p-5">
                <div className="text-[10px] uppercase tracking-wider text-accent-300/80">
                  {format(fromKey(preview.achievedOn), 'EEEE · MMM d, yyyy')}
                </div>
                <div className="font-serif text-3xl tracking-tight mt-1">{preview.title}</div>
                {preview.description && (
                  <p className="mt-2 text-sm text-ink-200 leading-relaxed">{preview.description}</p>
                )}
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => { removeProof(preview.id); setPreview(null); }}
                    className="btn-soft text-xs text-rose-300 hover:text-rose-200"
                  >Delete proof</button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
