import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { entityDetectionService } from '../services/entityDetectionService';

export interface EntityHighlightOptions {
  onEntityClick?: (entityId: string, entityType: string) => void;
  enabled: boolean;
}

export const EntityHighlight = Extension.create<EntityHighlightOptions>({
  name: 'entityHighlight',

  addOptions() {
    return {
      onEntityClick: undefined,
      enabled: true,
    };
  },

  addProseMirrorPlugins() {
    const extension = this;

    // Define the getDecorations function in plugin scope
    const getDecorations = (doc: any): DecorationSet => {
      if (!extension.options.enabled) {
        return DecorationSet.empty;
      }

      const decorations: Decoration[] = [];

      doc.descendants((node: any, pos: number) => {
        if (!node.isText || !node.text) {
          return;
        }

        const text = node.text;
        const matches = entityDetectionService.detectEntities(text);

        matches.forEach(match => {
          const from = pos + match.start;
          const to = pos + match.end;

          // Create an inline decoration with custom styling
          const decoration = Decoration.inline(from, to, {
            class: 'entity-highlight text-accent hover:underline cursor-pointer',
            'data-entity-id': match.entity.id,
            'data-entity-type': match.entity.type,
          });

          decorations.push(decoration);
        });
      });

      return DecorationSet.create(doc, decorations);
    };

    return [
      new Plugin({
        key: new PluginKey('entityHighlight'),

        state: {
          init(_, { doc }) {
            return getDecorations(doc);
          },

          apply(tr, oldState) {
            // If forced recalculation is requested (e.g., when toggling enabled state)
            const forceRecalc = tr.getMeta('forceEntityRecalc');
            if (forceRecalc) {
              return extension.options.enabled ? getDecorations(tr.doc) : DecorationSet.empty;
            }

            // Always return empty decorations when disabled
            if (!extension.options.enabled) {
              return DecorationSet.empty;
            }

            // If document changed, recalculate decorations
            if (tr.docChanged) {
              return getDecorations(tr.doc);
            }

            // If we're enabled but have no decorations, recalculate
            // (this happens when toggling from disabled to enabled)
            const decorations = oldState.find();
            if (decorations.length === 0) {
              return getDecorations(tr.doc);
            }

            // Map decorations to new positions
            return oldState.map(tr.mapping, tr.doc);
          },
        },

        props: {
          decorations(state) {
            return this.getState(state);
          },

          handleClick(view, pos, event) {
            if (!extension.options.enabled) {
              return false;
            }

            const target = event.target as HTMLElement;

            // Check if clicked on entity highlight
            if (target.classList.contains('entity-highlight')) {
              event.preventDefault();
              event.stopPropagation();

              const entityId = target.getAttribute('data-entity-id');
              const entityType = target.getAttribute('data-entity-type');

              if (entityId && entityType && extension.options.onEntityClick) {
                extension.options.onEntityClick(entityId, entityType);
              }

              return true;
            }

            return false;
          },
        },
      }),
    ];
  },
});
