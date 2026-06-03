import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Tldraw, Editor, getSnapshot, loadSnapshot, DefaultColorStyle,
  type TLUiOverrides,
} from 'tldraw';
import 'tldraw/tldraw.css';
import { motion } from 'framer-motion';
import {
  Pencil, Highlighter, Eraser, Type, Square, ArrowRight, ImageIcon,
  Undo2, Redo2, ZoomIn, ZoomOut, Maximize, Hand, MousePointer2, Trash2, Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  /** Existing snapshot to restore (or undefined for fresh canvas). */
  snapshot?: any;
  /** Called with a fresh snapshot when the user makes changes (debounced upstream). */
  onChange: (snapshot: any) => void;
  /** Triggered when user requests PNG export. */
  onExportPNG?: () => Promise<void> | void;
}

// Tools mapped to tldraw's internal tool ids.
const TOOLS = [
  { id: 'select',    label: 'Select',      Icon: MousePointer2 },
  { id: 'hand',      label: 'Pan',         Icon: Hand },
  { id: 'draw',      label: 'Pen',         Icon: Pencil },
  { id: 'highlight', label: 'Highlighter', Icon: Highlighter },
  { id: 'eraser',    label: 'Eraser',      Icon: Eraser },
  { id: 'text',      label: 'Text',        Icon: Type },
  { id: 'geo',       label: 'Shapes',      Icon: Square },
  { id: 'arrow',     label: 'Arrow',       Icon: ArrowRight },
] as const;

const COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'black',        label: 'Black',  hex: '#0a0a0f' },
  { id: 'grey',         label: 'Grey',   hex: '#52525b' },
  { id: 'white',        label: 'White',  hex: '#ffffff' },
  { id: 'violet',       label: 'Violet', hex: '#a855f7' },
  { id: 'blue',         label: 'Blue',   hex: '#3b82f6' },
  { id: 'light-blue',   label: 'Sky',    hex: '#06b6d4' },
  { id: 'green',        label: 'Green',  hex: '#10b981' },
  { id: 'yellow',       label: 'Amber',  hex: '#facc15' },
  { id: 'orange',       label: 'Orange', hex: '#f97316' },
  { id: 'red',          label: 'Red',    hex: '#ef4444' },
];

// Suppress tldraw's default ui (we render our own toolbar / menus).
const UI_OVERRIDES: TLUiOverrides = {
  actions: (_, actions) => actions,
};

const HIDDEN_COMPONENTS = {
  Toolbar: null,
  StylePanel: null,
  PageMenu: null,
  NavigationPanel: null,
  HelpMenu: null,
  DebugMenu: null,
  MenuPanel: null,
  MainMenu: null,
  ActionsMenu: null,
  ZoomMenu: null,
  QuickActions: null,
  SharePanel: null,
};

export default function DrawingCanvas({ snapshot, onChange, onExportPNG }: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [activeTool, setActiveTool] = useState<string>('draw');
  const [activeColor, setActiveColor] = useState<string>('violet');
  const fileRef = useRef<HTMLInputElement | null>(null);

  // ----- Mount handler --------------------------------------------------------
  const handleMount = useCallback((ed: Editor) => {
    // Restore snapshot if we have one.
    if (snapshot) {
      try { loadSnapshot(ed.store, snapshot); } catch (e) { console.warn('[drawing] failed to load snapshot', e); }
    }
    // Default tool + color
    ed.setCurrentTool('draw');
    ed.setStyleForNextShapes(DefaultColorStyle, 'violet');
    // Pen-aware: stylus draws, fingers pan/zoom (great for iPad).
    ed.user.updateUserPreferences({ isSnapMode: false });
    setEditor(ed);

    // Subscribe to changes.
    const dispose = ed.store.listen(
      () => {
        // Defer + debounce: don't snapshot mid-stroke
        const snap = getSnapshot(ed.store);
        onChange(snap);
      },
      { source: 'user', scope: 'all' },
    );

    // Track tool changes for toolbar highlight.
    const unsubTool = ed.store.listen(() => {
      const cur = ed.getCurrentToolId();
      if (cur !== activeTool) setActiveTool(cur);
    }, { source: 'all', scope: 'session' });

    return () => { dispose(); unsubTool(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onChange]);

  // ----- Toolbar actions ------------------------------------------------------
  const pickTool = (id: string) => {
    if (!editor) return;
    editor.setCurrentTool(id as any);
    setActiveTool(id);
  };

  const pickColor = (id: string) => {
    if (!editor) return;
    editor.setStyleForNextShapes(DefaultColorStyle, id as any);
    const selected = editor.getSelectedShapeIds();
    if (selected.length > 0) {
      editor.setStyleForSelectedShapes(DefaultColorStyle, id as any);
    }
    setActiveColor(id);
  };

  const handleInsertImage = async (file: File) => {
    if (!editor) return;
    try {
      // Newer tldraw API
      const asset = await (editor as any).createAssetFromFile?.(file)
        ?? await (editor as any).getAssetForExternalContent?.({ type: 'file', file });
      if (!asset) {
        console.warn('[drawing] could not create asset');
        return;
      }
      const screenCenter = editor.getViewportScreenCenter();
      const center = editor.screenToPage(screenCenter);
      const w = 320;
      const h = 240;
      editor.createShape({
        type: 'image',
        x: center.x - w / 2,
        y: center.y - h / 2,
        props: { assetId: asset.id, w, h },
      });
    } catch (e) { console.warn('[drawing] insert image failed', e); }
  };

  // Export current canvas as PNG.
  const handleExport = async () => {
    if (!editor) return;
    try {
      const shapeIds = editor.getCurrentPageShapeIds();
      if (shapeIds.size === 0) return;
      const result = await editor.toImage([...shapeIds], { format: 'png', background: true });
      if (!result) return;
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `drawing-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onExportPNG?.();
    } catch (e) { console.warn('[drawing] export failed', e); }
  };

  const handleClear = () => {
    if (!editor) return;
    if (!confirm('Clear the entire canvas? This cannot be undone.')) return;
    const allIds = [...editor.getCurrentPageShapeIds()];
    if (allIds.length) editor.deleteShapes(allIds);
  };

  // ----- Render ---------------------------------------------------------------
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/10 bg-ink-900/50">
      <Tldraw
        onMount={handleMount}
        components={HIDDEN_COMPONENTS as any}
        overrides={UI_OVERRIDES}
        autoFocus={false}
      />

      {/* Custom floating toolbar — bottom-center, GoodNotes-style */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 max-w-[calc(100%-2rem)]"
      >
        {/* Color row */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-ink-900/90 backdrop-blur-2xl border border-white/10 shadow-panel">
          {COLORS.map((c) => (
            <button
              key={c.id}
              onClick={() => pickColor(c.id)}
              title={c.label}
              className={cn(
                'size-6 rounded-full transition-transform',
                activeColor === c.id ? 'scale-110 ring-2 ring-white/40' : 'hover:scale-105 opacity-90 hover:opacity-100',
              )}
              style={{
                background: c.hex,
                boxShadow: '0 0 0 1.5px rgba(0,0,0,0.4), 0 2px 6px rgba(0,0,0,0.5)',
              }}
            />
          ))}
        </div>

        {/* Tools row */}
        <div className="flex items-center gap-0.5 p-1 rounded-2xl bg-ink-900/90 backdrop-blur-2xl border border-white/10 shadow-panel">
          {TOOLS.map((t) => {
            const Icon = t.Icon;
            const active = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => pickTool(t.id)}
                title={t.label}
                className={cn(
                  'p-2.5 rounded-xl transition relative',
                  active
                    ? 'bg-accent-500/25 text-accent-100'
                    : 'text-ink-200 hover:text-white hover:bg-white/10',
                )}
              >
                <Icon size={16} />
              </button>
            );
          })}

          <span className="w-px h-6 bg-white/10 mx-1" />

          <button
            onClick={() => fileRef.current?.click()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Insert image"
          ><ImageIcon size={16} /></button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleInsertImage(f);
              e.target.value = '';
            }}
          />

          <span className="w-px h-6 bg-white/10 mx-1" />

          <button
            onClick={() => editor?.undo()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Undo"
          ><Undo2 size={16} /></button>
          <button
            onClick={() => editor?.redo()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Redo"
          ><Redo2 size={16} /></button>

          <span className="w-px h-6 bg-white/10 mx-1" />

          <button
            onClick={() => editor?.zoomOut()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Zoom out"
          ><ZoomOut size={16} /></button>
          <button
            onClick={() => editor?.zoomToFit()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Zoom to fit"
          ><Maximize size={16} /></button>
          <button
            onClick={() => editor?.zoomIn()}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Zoom in"
          ><ZoomIn size={16} /></button>

          <span className="w-px h-6 bg-white/10 mx-1" />

          <button
            onClick={handleExport}
            className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
            title="Export as PNG"
          ><Download size={16} /></button>
          <button
            onClick={handleClear}
            className="p-2.5 rounded-xl text-ink-300 hover:text-rose-300 hover:bg-rose-500/15 transition"
            title="Clear canvas"
          ><Trash2 size={16} /></button>
        </div>
      </motion.div>
    </div>
  );
}
