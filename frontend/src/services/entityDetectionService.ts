/**
 * Entity Detection Service
 *
 * Efficiently detects entity names in text and provides matching information
 * for automatic entity linking in the editor.
 */

export interface Entity {
  id: string;
  name: string;
  type: 'character' | 'location' | 'item' | 'organization';
}

interface WordMapping {
  word: string; // lowercase word
  entities: Entity[]; // entities that contain this word
}

// Common words to exclude from entity matching
const EXCLUDED_WORDS = new Set([
  // Articles
  'a', 'an', 'the',
  // Prepositions
  'of', 'in', 'to', 'for', 'with', 'on', 'at', 'from', 'by', 'about', 'as',
  'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between',
  'under', 'over', 'among', 'against', 'within', 'without', 'throughout',
  // Conjunctions
  'and', 'but', 'or', 'nor', 'so', 'yet',
  // Pronouns
  'he', 'she', 'it', 'they', 'we', 'i', 'you', 'him', 'her', 'them', 'us', 'me',
  'his', 'hers', 'its', 'their', 'our', 'my', 'your',
  // Common verbs
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might',
  'must', 'can', 'shall',
  // Other common words
  'that', 'this', 'these', 'those', 'who', 'what', 'where', 'when', 'why',
  'how', 'which', 'if', 'then', 'than', 'not', 'only', 'just', 'also',
  'very', 'too', 'much', 'many', 'more', 'most', 'some', 'any', 'all',
  'each', 'every', 'both', 'either', 'neither', 'no', 'yes', 'there', 'here',
]);

class EntityDetectionService {
  private entities: Entity[] = [];
  private wordMap: Map<string, Entity[]> = new Map();
  private lastFetchTime: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private fetchPromise: Promise<void> | null = null;

  /**
   * Fetch all entities from the backend
   */
  async fetchEntities(): Promise<void> {
    const now = Date.now();

    // Return cached data if still fresh
    if (now - this.lastFetchTime < this.CACHE_DURATION && this.entities.length > 0) {
      return;
    }

    // If already fetching, return the existing promise
    if (this.fetchPromise) {
      return this.fetchPromise;
    }

    this.fetchPromise = this._doFetch();
    await this.fetchPromise;
    this.fetchPromise = null;
  }

  private async _doFetch(): Promise<void> {
    try {
      // Fetch all entity types in parallel
      const [charactersRes, locationsRes, itemsRes, organizationsRes] = await Promise.all([
        fetch('/api/characters/all', { credentials: 'include' }),
        fetch('/api/locations/all', { credentials: 'include' }),
        fetch('/api/items/all', { credentials: 'include' }),
        fetch('/api/organizations/all', { credentials: 'include' }),
      ]);

      const [charactersData, locationsData, itemsData, organizationsData] = await Promise.all([
        charactersRes.json(),
        locationsRes.json(),
        itemsRes.json(),
        organizationsRes.json(),
      ]);

      // Combine all entities with their types
      const allEntities: Entity[] = [
        ...(charactersData.characters || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          type: 'character' as const,
        })),
        ...(locationsData.locations || []).map((l: any) => ({
          id: l.id,
          name: l.name,
          type: 'location' as const,
        })),
        ...(itemsData.items || []).map((i: any) => ({
          id: i.id,
          name: i.name,
          type: 'item' as const,
        })),
        ...(organizationsData.organizations || []).map((o: any) => ({
          id: o.id,
          name: o.name,
          type: 'organization' as const,
        })),
      ];

      this.entities = allEntities;
      this.buildWordMap();
      this.lastFetchTime = Date.now();
    } catch (error) {
      console.error('Failed to fetch entities for detection:', error);
      throw error;
    }
  }

  /**
   * Build a word map for efficient lookups
   * Maps each word in entity names to the entities that contain that word
   */
  private buildWordMap(): void {
    this.wordMap.clear();

    for (const entity of this.entities) {
      // Split name into words and normalize
      const words = entity.name
        .toLowerCase()
        .split(/\s+/)
        .filter(word => word.length > 0 && !EXCLUDED_WORDS.has(word)); // Exclude common words

      // Map each word to this entity
      for (const word of words) {
        const existing = this.wordMap.get(word) || [];
        existing.push(entity);
        this.wordMap.set(word, existing);
      }
    }
  }

  /**
   * Find entity matches in a text string
   * Returns positions and entity info for all matches
   */
  detectEntities(text: string): Array<{
    start: number;
    end: number;
    word: string;
    entity: Entity;
  }> {
    if (!text || this.entities.length === 0) {
      return [];
    }

    const matches: Array<{
      start: number;
      end: number;
      word: string;
      entity: Entity;
    }> = [];

    // Match word boundaries (letters, numbers, hyphens, apostrophes)
    const wordRegex = /\b[\w'-]+\b/g;
    let match;

    while ((match = wordRegex.exec(text)) !== null) {
      const word = match[0];
      const wordLower = word.toLowerCase();

      // Check if this word matches any entity
      const matchingEntities = this.wordMap.get(wordLower);

      if (matchingEntities && matchingEntities.length > 0) {
        // If multiple entities match, prefer the first one (could add smarter logic later)
        const entity = matchingEntities[0];

        matches.push({
          start: match.index,
          end: match.index + word.length,
          word: word,
          entity: entity,
        });
      }
    }

    return matches;
  }

  /**
   * Check if a specific word matches any entity
   */
  matchWord(word: string): Entity | null {
    const wordLower = word.toLowerCase();
    const matchingEntities = this.wordMap.get(wordLower);
    return matchingEntities && matchingEntities.length > 0 ? matchingEntities[0] : null;
  }

  /**
   * Get all entities
   */
  getAllEntities(): Entity[] {
    return [...this.entities];
  }

  /**
   * Clear cache and force refresh on next fetch
   */
  clearCache(): void {
    this.lastFetchTime = 0;
  }
}

// Export singleton instance
export const entityDetectionService = new EntityDetectionService();
