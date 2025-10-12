import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Grid3x3, List, ChevronDown } from 'lucide-react';
import EntityListCard from '../components/EntityListCard';

interface EntityItem {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  moments_count?: number;
}

type EntityType = 'character' | 'location' | 'item' | 'organization';

interface EntityConfig {
  type: EntityType;
  pluralLabel: string;
  singularLabel: string;
  description: string;
  apiEndpoint: string;
  apiKey: string;
}

const entityConfigs: Record<string, EntityConfig> = {
  '/characters': {
    type: 'character',
    pluralLabel: 'Characters',
    singularLabel: 'character',
    description: 'Browse and manage all characters in your universe.',
    apiEndpoint: '/api/characters/all',
    apiKey: 'characters'
  },
  '/locations': {
    type: 'location',
    pluralLabel: 'Locations',
    singularLabel: 'location',
    description: 'Browse and manage all locations in your universe.',
    apiEndpoint: '/api/locations/all',
    apiKey: 'locations'
  },
  '/items': {
    type: 'item',
    pluralLabel: 'Items',
    singularLabel: 'item',
    description: 'Browse and manage all items in your universe.',
    apiEndpoint: '/api/items/all',
    apiKey: 'items'
  },
  '/organizations': {
    type: 'organization',
    pluralLabel: 'Organizations',
    singularLabel: 'organization',
    description: 'Browse and manage all organizations in your universe.',
    apiEndpoint: '/api/organizations/all',
    apiKey: 'organizations'
  }
};

export default function Entity() {
  const location = useLocation();
  const navigate = useNavigate();
  const config = entityConfigs[location.pathname];

  const [entities, setEntities] = useState<EntityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (config) {
      fetchEntities();
    }
  }, [location.pathname]);

  const fetchEntities = async () => {
    if (!config) return;

    try {
      setLoading(true);
      const response = await fetch(config.apiEndpoint, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${config.pluralLabel.toLowerCase()}: ${response.status}`);
      }

      const data = await response.json();
      setEntities(data[config.apiKey] || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to fetch ${config.pluralLabel.toLowerCase()}`);
      console.error(`Error fetching ${config.pluralLabel.toLowerCase()}:`, err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEntities = entities.filter(entity =>
    entity.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (entity.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (!config) {
    return (
      <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
        <div className="text-light-text">Invalid entity type</div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
      {/* Header */}
      <div className="border-b border-card-on-card bg-background sticky top-[57px] lg:top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white-text mb-2">{config.pluralLabel}</h1>
              <p className="text-light-text text-sm sm:text-base">{config.description}</p>
            </div>

            {/* Search bar */}
            <div className="relative w-full lg:w-96">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-light-text" />
              <input
                type="text"
                placeholder="Search entities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-card border border-card-on-card rounded-lg pl-10 pr-4 py-2.5 text-white-text placeholder-light-text focus:outline-none focus:border-accent transition-colors"
              />
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2 bg-card border border-card-on-card rounded-lg text-white-text hover:border-accent transition-colors">
                <span className="text-sm">All {config.pluralLabel}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <span className="text-sm text-light-text">
                {filteredEntities.length} {filteredEntities.length === 1 ? 'entity' : 'entities'}
              </span>
            </div>

            {/* View mode toggle - Desktop only */}
            <div className="hidden lg:flex items-center gap-2 bg-card border border-card-on-card rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-accent text-white'
                    : 'text-light-text hover:text-white-text'
                }`}
                title="Grid view"
              >
                <Grid3x3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list'
                    ? 'bg-accent text-white'
                    : 'text-light-text hover:text-white-text'
                }`}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-light-text">Loading {config.pluralLabel.toLowerCase()}...</div>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
            {error}
          </div>
        )}

        {!loading && !error && filteredEntities.length === 0 && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <p className="text-light-text mb-2">No {config.pluralLabel.toLowerCase()} found</p>
              {searchQuery && (
                <p className="text-sm text-light-text">Try adjusting your search</p>
              )}
            </div>
          </div>
        )}

        {!loading && !error && filteredEntities.length > 0 && (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'flex flex-col gap-4'
            }
          >
            {filteredEntities.map((entity) => (
              <EntityListCard
                key={entity.id}
                id={entity.id}
                type={config.type}
                name={entity.name}
                description={entity.description || 'No description available'}
                momentsCount={entity.moments_count || 0}
                lastUpdated={formatDate(entity.created_at)}
                viewMode={viewMode}
                onClick={() => navigate(`${location.pathname}/${entity.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
