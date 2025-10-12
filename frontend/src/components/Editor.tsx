'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import Link from '@tiptap/extension-link';
import { useEffect } from 'react';
import { entityDetectionService } from '../services/entityDetectionService';
import { EntityHighlight } from '../extensions/EntityHighlight';

interface EditorProps {
  content?: string;
  onUpdate?: (content: string) => void;
  onCharacterCountUpdate?: (count: number) => void;
  onWordCountUpdate?: (count: number) => void;
  onEntityClick?: (entityId: string, entityType: 'character' | 'location' | 'item' | 'organization') => void;
  enableEntityDetection?: boolean;
}

export default function Editor({
  content = '',
  onUpdate,
  onCharacterCountUpdate,
  onWordCountUpdate,
  onEntityClick,
  enableEntityDetection = true
}: EditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        // Disable link from StarterKit since we configure it separately below
        link: false,
      }),
      Placeholder.configure({
        placeholder: "Click to start writing...",
      }),
      CharacterCount,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-accent hover:underline cursor-pointer',
        },
      }),
      EntityHighlight.configure({
        enabled: enableEntityDetection,
        onEntityClick: onEntityClick,
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class: 'prose prose-invert max-w-none focus:outline-none',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onUpdate?.(html);

      // Update character and word counts
      const characterCount = editor.storage.characterCount.characters();
      const wordCount = editor.storage.characterCount.words();
      onCharacterCountUpdate?.(characterCount);
      onWordCountUpdate?.(wordCount);
    },
  });

  // Update counts on mount
  useEffect(() => {
    if (editor) {
      const characterCount = editor.storage.characterCount.characters();
      const wordCount = editor.storage.characterCount.words();
      onCharacterCountUpdate?.(characterCount);
      onWordCountUpdate?.(wordCount);
    }
  }, [editor, onCharacterCountUpdate, onWordCountUpdate]);

  // Update editor content when prop changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // Fetch entities on mount
  useEffect(() => {
    entityDetectionService.fetchEntities().catch(err => {
      console.error('Failed to fetch entities for auto-detection:', err);
    });
  }, []);

  // Update extension options when enableEntityDetection changes
  useEffect(() => {
    if (editor) {
      editor.extensionManager.extensions.forEach(extension => {
        if (extension.name === 'entityHighlight') {
          extension.options.enabled = enableEntityDetection;
          extension.options.onEntityClick = onEntityClick;
        }
      });
      // Force a redraw of decorations with metadata to signal recalculation
      const tr = editor.state.tr;
      tr.setMeta('forceEntityRecalc', true);
      editor.view.dispatch(tr);
    }
  }, [editor, enableEntityDetection, onEntityClick]);

  return (
    <div className="w-full">
      <EditorContent
        editor={editor}
        className="
          min-h-[150px]
          text-light-text
          leading-relaxed
          text-base
          md:text-lg
          [&_.ProseMirror]:outline-none
          [&_.ProseMirror]:min-h-[150px]
          [&_.ProseMirror]:py-4
          [&_.ProseMirror_p]:mb-6
          [&_.ProseMirror_p]:leading-relaxed
          [&_.ProseMirror_h1]:text-3xl
          [&_.ProseMirror_h1]:font-bold
          [&_.ProseMirror_h1]:text-white-text
          [&_.ProseMirror_h1]:mb-4
          [&_.ProseMirror_h1]:mt-8
          [&_.ProseMirror_h2]:text-2xl
          [&_.ProseMirror_h2]:font-bold
          [&_.ProseMirror_h2]:text-white-text
          [&_.ProseMirror_h2]:mb-3
          [&_.ProseMirror_h2]:mt-6
          [&_.ProseMirror_h3]:text-xl
          [&_.ProseMirror_h3]:font-bold
          [&_.ProseMirror_h3]:text-white-text
          [&_.ProseMirror_h3]:mb-2
          [&_.ProseMirror_h3]:mt-4
          [&_.ProseMirror_ul]:list-disc
          [&_.ProseMirror_ul]:ml-6
          [&_.ProseMirror_ul]:mb-6
          [&_.ProseMirror_ol]:list-decimal
          [&_.ProseMirror_ol]:ml-6
          [&_.ProseMirror_ol]:mb-6
          [&_.ProseMirror_li]:mb-2
          [&_.ProseMirror_code]:bg-card-on-card
          [&_.ProseMirror_code]:text-accent
          [&_.ProseMirror_code]:px-1.5
          [&_.ProseMirror_code]:py-0.5
          [&_.ProseMirror_code]:rounded
          [&_.ProseMirror_code]:text-sm
          [&_.ProseMirror_pre]:bg-card-on-card
          [&_.ProseMirror_pre]:p-4
          [&_.ProseMirror_pre]:rounded-lg
          [&_.ProseMirror_pre]:mb-6
          [&_.ProseMirror_pre]:overflow-x-auto
          [&_.ProseMirror_blockquote]:border-l-4
          [&_.ProseMirror_blockquote]:border-accent
          [&_.ProseMirror_blockquote]:pl-4
          [&_.ProseMirror_blockquote]:italic
          [&_.ProseMirror_blockquote]:text-light-text/80
          [&_.ProseMirror_blockquote]:mb-6
          [&_.ProseMirror_.is-editor-empty:first-child::before]:text-light-text/40
          [&_.ProseMirror_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]
          [&_.ProseMirror_.is-editor-empty:first-child::before]:float-left
          [&_.ProseMirror_.is-editor-empty:first-child::before]:h-0
          [&_.ProseMirror_.is-editor-empty:first-child::before]:pointer-events-none
          [&_.ProseMirror_.mention]:bg-accent/20
          [&_.ProseMirror_.mention]:text-accent
          [&_.ProseMirror_.mention]:px-1
          [&_.ProseMirror_.mention]:rounded
          [&_.ProseMirror_.mention]:cursor-pointer
          [&_.ProseMirror_.mention:hover]:bg-accent/30
          [&_.ProseMirror_a]:text-accent
          [&_.ProseMirror_a]:no-underline
          [&_.ProseMirror_a:hover]:underline
          [&_.ProseMirror_a]:cursor-pointer
          [&_.ProseMirror_.entity-highlight]:text-accent
          [&_.ProseMirror_.entity-highlight]:no-underline
          [&_.ProseMirror_.entity-highlight:hover]:underline
          [&_.ProseMirror_.entity-highlight]:cursor-pointer
        "
      />
    </div>
  );
}
