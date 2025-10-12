import { Mark, mergeAttributes } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { entityDetectionService, Entity } from '../services/entityDetectionService';

export interface EntityMentionOptions {
  HTMLAttributes: Record<string, any>;
  onEntityClick?: (entityId: string, entityType: string) => void;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    entityMention: {
      /**
       * Set an entity mention
       */
      setEntityMention: (attributes: { entityId: string; entityType: string; entityName: string }) => ReturnType;
      /**
       * Unset an entity mention
       */
      unsetEntityMention: () => ReturnType;
    };
  }
}

export const EntityMention = Mark.create<EntityMentionOptions>({
  name: 'entityMention',

  priority: 1000,

  addOptions() {
    return {
      HTMLAttributes: {
        class: 'entity-mention',
      },
      onEntityClick: undefined,
    };
  },

  addAttributes() {
    return {
      entityId: {
        default: null,
        parseHTML: element => element.getAttribute('data-entity-id'),
        renderHTML: attributes => {
          if (!attributes.entityId) {
            return {};
          }
          return {
            'data-entity-id': attributes.entityId,
          };
        },
      },
      entityType: {
        default: null,
        parseHTML: element => element.getAttribute('data-entity-type'),
        renderHTML: attributes => {
          if (!attributes.entityType) {
            return {};
          }
          return {
            'data-entity-type': attributes.entityType,
          };
        },
      },
      entityName: {
        default: null,
        parseHTML: element => element.getAttribute('data-entity-name'),
        renderHTML: attributes => {
          if (!attributes.entityName) {
            return {};
          }
          return {
            'data-entity-name': attributes.entityName,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-entity-id]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'entity-mention text-accent cursor-pointer hover:underline',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setEntityMention:
        attributes =>
        ({ commands }) => {
          return commands.setMark(this.name, attributes);
        },
      unsetEntityMention:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
    };
  },

  addProseMirrorPlugins() {
    const pluginKey = new PluginKey('entityMentionAutoDetect');
    let debounceTimer: NodeJS.Timeout | null = null;

    return [
      new Plugin({
        key: pluginKey,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, oldState) => {
            // Map decorations to new positions
            if (tr.docChanged) {
              return oldState.map(tr.mapping, tr.doc);
            }
            return oldState;
          },
        },
        props: {
          handleClick: (view, pos, event) => {
            const target = event.target as HTMLElement;

            // Check if clicked on entity mention
            if (target.classList.contains('entity-mention')) {
              event.preventDefault();
              const entityId = target.getAttribute('data-entity-id');
              const entityType = target.getAttribute('data-entity-type');

              if (entityId && entityType && this.options.onEntityClick) {
                this.options.onEntityClick(entityId, entityType);
              }
              return true;
            }
            return false;
          },
        },
        appendTransaction: (transactions, oldState, newState) => {
          // Only process if document changed and not already applying marks
          const docChanged = transactions.some(tr => tr.docChanged);
          if (!docChanged) {
            return null;
          }

          // Debounce the auto-detection to avoid performance issues
          if (debounceTimer) {
            clearTimeout(debounceTimer);
          }

          debounceTimer = setTimeout(() => {
            // This will trigger on next update
            const { tr } = newState;
            this.detectAndMarkEntities(tr, newState);
          }, 500);

          return null;
        },
      }),
    ];
  },

  // Helper method to detect and mark entities
  detectAndMarkEntities(tr: any, state: any) {
    const { doc } = state;
    let hasChanges = false;

    doc.descendants((node: any, pos: number) => {
      // Only process text nodes
      if (!node.isText || !node.text) {
        return;
      }

      const text = node.text;
      const matches = entityDetectionService.detectEntities(text);

      if (matches.length === 0) {
        return;
      }

      // Apply marks for each match
      matches.forEach(match => {
        const from = pos + match.start;
        const to = pos + match.end;

        // Check if this range already has an entity mention mark
        const existingMark = state.doc.rangeHasMark(from, to, this.type);

        if (!existingMark) {
          tr.addMark(
            from,
            to,
            this.type.create({
              entityId: match.entity.id,
              entityType: match.entity.type,
              entityName: match.entity.name,
            })
          );
          hasChanges = true;
        }
      });
    });

    return hasChanges ? tr : null;
  },
});
