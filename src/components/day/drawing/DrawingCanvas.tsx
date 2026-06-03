import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Tldraw, Editor, getSnapshot, loadSnapshot, DefaultColorStyle,
  type TLUiOverrides,
} from 'tldraw';
import 'tldraw/tldraw.css';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Pencil, Highlighter, Eraser, Type, Square, ArrowRight, ImageIcon,
  Undo2, Redo2, ZoomIn, ZoomOut, Maximize, Hand, MousePointer2, Trash2, Download,
  GripHorizontal, ChevronDown, ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  /** Existing snapshot to restore (or undefined for fresh canvas). */
  snapshot?: any;
  /** Called with a fresh snapshot when the user makes changes (debounced upstream). */
  onChange: (snapshot: any) => void;
  /** Triggered when user requests PNG export. */
  onExportPNG?: () => Promise<void> | void;
  /** Render as a transparent overlay (calendar visible behind). */
  transparent?: boolean;
  /** Optional close button shown on the toolbar header. */
  onClose?: () => void;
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

export default function DrawingCanvas({ snapshot, onChange, onExportPNG, transparent, onClose }: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [activeTool, setActiveTool] = useState<string>('draw');
  const [activeColor, setActiveColor] = useState<string>('violet');
  const [toolbarHidden, setToolbarHidden] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  // Constrains the draggable toolbar to stay inside the canvas frame.
  const canvasFrameRef = useRef<HTMLDivElement | null>(null);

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
  // When transparent, also kill tldraw's Background component so the host
  // surface (the calendar) shows straight through.
  const components = transparent
    ? { ...HIDDEN_COMPONENTS, Background: null }
    : HIDDEN_COMPONENTS;

  return (
    <div
      ref={canvasFrameRef}
      className={cn(
        'relative w-full h-full overflow-hidden',
        transparent
          ? 'tldraw-transparent'
          : 'rounded-2xl border border-white/10 bg-ink-900/50',
      )}
    >
      <Tldraw
        onMount={handleMount}
        components={components as any}
        overrides={UI_OVERRIDES}
        autoFocus={false}
      />

      {/*
        Centering strategy: a full-width, pointer-events:none rail at the
        bottom hosts a flex-justify-center inner that holds the actual
        toolbar. This way the toolbar's "home" position is mathematically
        the canvas centerline no matter how wide the canvas grows.
        Drag offsets are applied via framer-motion's internal motion values
        on top of that centering — so the toolbar always returns to dead-
        center on remount but can be moved anywhere within the canvas.
      */}
      <AnimatePresence initial={false} mode="wait">
        {!toolbarHidden ? (
          <motion.div
            key="toolbar"
            className="absolute left-0 right-0 bottom-4 z-20 flex justify-center pointer-events-none px-4"
          >
            <motion.div
              drag
              dragMomentum={false}
              dragElastic={0.05}
              dragConstraints={canvasFrameRef}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex flex-col items-stretch gap-2 max-w-[calc(100%-1rem)]"
              style={{ touchAction: 'none' }}
            >
              {/* Drag handle + hide / close button strip */}
              <div className="self-center flex items-center gap-0 p-0.5 rounded-full bg-ink-900/85 backdrop-blur-2xl border border-white/10 shadow-soft">
                <div
                  className="px-4 py-1 cursor-grab active:cursor-grabbing select-none"
                  title="Drag to move toolbar"
                >
                  <GripHorizontal size={12} className="text-ink-400" />
                </div>
                <span className="w-px h-3.5 bg-white/10" />
                <button
                  onClick={() => setToolbarHidden(true)}
                  className="px-2 py-1 text-ink-400 hover:text-white transition"
                  title="Hide toolbar"
                  aria-label="Hide toolbar"
                >
                  <ChevronDown size={12} />
                </button>
                {onClose && (
                  <>
                    <span className="w-px h-3.5 bg-white/10" />
                    <button
                      onClick={onClose}
                      className="px-2.5 py-1 text-ink-300 hover:text-white transition text-[11px] font-medium"
                      title="Exit sketch mode"
                    >
                      Done
                    </button>
                  </>
                )}
              </div>

              {/* Color row */}
              <div className="self-center flex items-center gap-1.5 p-1.5 rounded-full bg-ink-900/90 backdrop-blur-2xl border border-white/10 shadow-panel">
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
              <div className="self-center flex items-center gap-0.5 p-1 rounded-2xl bg-ink-900/90 backdrop-blur-2xl border border-white/10 shadow-panel">
                {TOOLS.map((t) => {
                  const Icon = t.Icon;
                  const active = activeTool === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => pickTool(t.id)}
                      title={t.label}
                      className={cn(
                        'p-2.5 rounded-xl transition',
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

                <button onClick={() => editor?.undo()} title="Undo"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><Undo2 size={16} /></button>
                <button onClick={() => editor?.redo()} title="Redo"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><Redo2 size={16} /></button>

                <span className="w-px h-6 bg-white/10 mx-1" />

                <button onClick={() => editor?.zoomOut()} title="Zoom out"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><ZoomOut size={16} /></button>
                <button onClick={() => editor?.zoomToFit()} title="Zoom to fit"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><Maximize size={16} /></button>
                <button onClick={() => editor?.zoomIn()} title="Zoom in"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><ZoomIn size={16} /></button>

                <span className="w-px h-6 bg-white/10 mx-1" />

                <button onClick={handleExport} title="Export as PNG"
                  className="p-2.5 rounded-xl text-ink-200 hover:text-white hover:bg-white/10 transition"
                ><Download size={16} /></button>
                <button onClick={handleClear} title="Clear canvas"
                  className="p-2.5 rounded-xl text-ink-300 hover:text-rose-300 hover:bg-rose-500/15 transition"
                ><Trash2 size={16} /></button>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          /* Collapsed state — a single pill anchored bottom-center to bring
             the toolbar back when the user is ready. */
          <motion.div
            key="show"
            className="absolute left-0 right-0 bottom-4 z-20 flex justify-center pointer-events-none"
          >
            <motion.button
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -2 }}
              onClick={() => setToolbarHidden(false)}
              className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 rounded-full
                         bg-ink-900/90 backdrop-blur-2xl border border-white/10 shadow-panel
                         text-[12px] text-ink-100 hover:text-white"
            >
              <ChevronUp size={12} className="text-accent-300" />
              <span>Show tools</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
