import { useState, useEffect } from 'react';
import { X, ChevronDown, ChevronUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface EntityData {
  id: string;
  name: string;
  description: string;
  updated_at: string;
}

interface Moment {
  id: string;
  title: string;
  preview?: string;
  content: string;
}

interface EntityQuickLookProps {
  entityId: string;
  entityType: 'character' | 'location' | 'item' | 'organization';
  onClose: () => void;
}

const entityConfig = {
  character: {
    label: 'CHARACTER',
    apiEndpoint: '/api/characters',
    routePath: '/characters'
  },
  location: {
    label: 'LOCATION',
    apiEndpoint: '/api/locations',
    routePath: '/locations'
  },
  item: {
    label: 'ITEM',
    apiEndpoint: '/api/items',
    routePath: '/items'
  },
  organization: {
    label: 'ORGANIZATION',
    apiEndpoint: '/api/organizations',
    routePath: '/organizations'
  }
};

export default function EntityQuickLook({ entityId, entityType, onClose }: EntityQuickLookProps) {
  const navigate = useNavigate();
  const [entity, setEntity] = useState<EntityData | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedMoments, setExpandedMoments] = useState(false);

  const config = entityConfig[entityType];

  useEffect(() => {
    fetchEntity();
    fetchMoments();
  }, [entityId, entityType]);

  const fetchEntity = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${config.apiEndpoint}/get/${entityId}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        const entityData = data[entityType] || data;
        setEntity(entityData);
      }
    } catch (err) {
      console.error('Error fetching entity:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMoments = async () => {
    try {
      const response = await fetch(`/api/moments/all?entity_id=${entityId}&entity_type=${entityType}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setMoments(data.moments || []);
      }
    } catch (err) {
      console.error('Error fetching moments:', err);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const stripHtml = (html: string) => {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  const getPreview = (content: string, maxLength: number = 150) => {
    const text = stripHtml(content);
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
  };

  const handleViewFull = () => {
    navigate(`${config.routePath}/${entityId}`);
  };

  if (loading) {
    return (
      <div className="bg-card rounded-lg p-6 border border-card-on-card sticky top-24">
        <div className="text-light-text text-center">Loading...</div>
      </div>
    );
  }

  if (!entity) {
    return (
      <div className="bg-card rounded-lg p-6 border border-card-on-card sticky top-24">
        <div className="text-light-text text-center">Entity not found</div>
      </div>
    );
  }

  const displayedMoments = expandedMoments ? moments : moments.slice(0, 3);

  return (
    <div className="bg-card rounded-lg border border-card-on-card sticky top-24 max-h-[calc(100vh-120px)] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-card-on-card flex items-start justify-between">
        <div className="flex-1">
          <div className="text-xs text-light-text uppercase tracking-wider mb-2">
            {config.label}
          </div>
          <h2 className="text-2xl font-bold text-white-text mb-2">{entity.name}</h2>
          <div className="text-sm text-light-text">
            Last Updated: {formatDate(entity.updated_at)}
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-light-text hover:text-white-text hover:bg-card-on-card transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Description */}
        {entity.description && (
          <div>
            <p className="text-light-text leading-relaxed text-sm">
              {getPreview(entity.description, 300)}
            </p>
            {entity.description.length > 300 && (
              <button
                onClick={handleViewFull}
                className="text-accent text-sm hover:underline mt-2"
              >
                Read more
              </button>
            )}
          </div>
        )}

        {/* Moments Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-white-text">Moments</h3>
            {moments.length > 3 && (
              <button
                onClick={() => setExpandedMoments(!expandedMoments)}
                className="text-accent text-sm flex items-center gap-1 hover:underline"
              >
                {expandedMoments ? (
                  <>
                    Show Less <ChevronUp className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    View All ({moments.length}) <ChevronDown className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>

          {moments.length === 0 ? (
            <p className="text-light-text text-sm">No moments yet</p>
          ) : (
            <div className="space-y-3">
              {displayedMoments.map((moment) => (
                <div
                  key={moment.id}
                  className="bg-card-on-card rounded-lg p-3 hover:bg-foreground transition-colors cursor-pointer"
                  onClick={() => navigate(`/write?moment=${moment.id}`)}
                >
                  <div className="flex items-start gap-2 mb-2">
                    <span className="text-sm font-medium text-white-text flex-1">
                      {moment.title || 'Untitled Moment'}
                    </span>
                  </div>
                  {moment.content && (
                    <p className="text-xs text-light-text leading-relaxed">
                      {getPreview(moment.content, 80)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-card-on-card">
        <button
          onClick={handleViewFull}
          className="w-full px-4 py-2 bg-accent text-white-text rounded-lg text-sm font-medium hover:brightness-110 transition-all"
        >
          View Full Profile
        </button>
      </div>
    </div>
  );
}
