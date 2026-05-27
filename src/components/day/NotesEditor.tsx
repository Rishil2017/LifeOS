import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { useDayStore } from '@/store/DayStore';
import { useEffect, useRef } from 'react';
import {
  Bold, Italic, Underline as UnderlineIcon, Highlighter, List, ListOrdered,
  ListChecks, Quote, Code2, Heading1, Heading2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function NotesEditor() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);

  // Use a ref to avoid stale closure on selectedDate change.
  const dateRef = useRef(selectedDate);
  dateRef.current = selectedDate;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight,
      Underline,
      Placeholder.configure({ placeholder: 'Capture today — thoughts, observations, ideas…' }),
    ],
    content: day.notesHtml || '',
    editorProps: {
      attributes: {
        class: 'tiptap min-h-[260px] px-4 py-4',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      updateDay(dateRef.current, { notesHtml: html });
    },
  });

  // When selected date changes, hydrate editor with new content.
  useEffect(() => {
    if (!editor) return;
    const fresh = getDay(selectedDate).notesHtml || '';
    if (editor.getHTML() !== fresh) {
      editor.commands.setContent(fresh, false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, editor]);

  if (!editor) return null;

  return (
    <div className="card overflow-hidden">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const btn = (active: boolean) =>
    cn(
      'p-1.5 rounded-md transition text-ink-300 hover:text-white hover:bg-white/5',
      active && 'bg-accent-500/20 text-accent-200',
    );
  return (
    <div className="sticky top-0 z-[1] px-3 py-2 border-b border-white/[0.05] bg-ink-900/60 backdrop-blur-xl flex flex-wrap items-center gap-0.5">
      <button className={btn(editor.isActive('heading', { level: 1 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="H1"><Heading1 size={15} /></button>
      <button className={btn(editor.isActive('heading', { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="H2"><Heading2 size={15} /></button>
      <Divider />
      <button className={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><Bold size={14} /></button>
      <button className={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><Italic size={14} /></button>
      <button className={btn(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon size={14} /></button>
      <button className={btn(editor.isActive('highlight'))} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Highlight"><Highlighter size={14} /></button>
      <Divider />
      <button className={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullets"><List size={14} /></button>
      <button className={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered"><ListOrdered size={14} /></button>
      <button className={btn(editor.isActive('taskList'))} onClick={() => editor.chain().focus().toggleTaskList().run()} title="Checklist"><ListChecks size={14} /></button>
      <Divider />
      <button className={btn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote"><Quote size={14} /></button>
      <button className={btn(editor.isActive('codeBlock'))} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code"><Code2 size={14} /></button>
      <div className="ml-auto text-[10px] text-ink-400 pr-1">Saved</div>
    </div>
  );
}

function Divider() {
  return <span className="mx-1 w-px h-4 bg-white/10" />;
}
