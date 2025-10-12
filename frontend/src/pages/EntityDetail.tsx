import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { Trash2, Plus } from 'lucide-react';
import Breadcrumb from '../components/Breadcrumb';
import CustomFieldsPanel from '../components/CustomFieldsPanel';
import RelationshipsPanel from '../components/RelationshipsPanel';
import MomentsList from '../components/MomentsList';
import Toast from '../components/Toast';
import Editor from '../components/Editor';

interface EntityData {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  custom_fields?: Record<string, string>;
  relationships?: Array<{ type: string; target: string }>;
}

interface Moment {
  id: string;
  title: string;
  summary?: string;
  preview?: string;
  content: string;
  word_count?: number;
  timestamp?: string;
  created_at: string;
  updated_at: string;
}

interface Label {
  id: string;
  text: string;
  color?: string;
  created_at: string;
}

type EntityType = 'character' | 'location' | 'item' | 'organization';

interface EntityConfig {
  type: EntityType;
  pluralLabel: string;
  singularLabel: string;
  apiEndpoint: string;
  listPath: string;
}

const entityConfigs: Record<string, EntityConfig> = {
  'character': {
    type: 'character',
    pluralLabel: 'Characters',
    singularLabel: 'Character',
    apiEndpoint: '/api/characters',
    listPath: '/characters'
  },
  'location': {
    type: 'location',
    pluralLabel: 'Locations',
    singularLabel: 'Location',
    apiEndpoint: '/api/locations',
    listPath: '/locations'
  },
  'item': {
    type: 'item',
    pluralLabel: 'Items',
    singularLabel: 'Item',
    apiEndpoint: '/api/items',
    listPath: '/items'
  },
  'organization': {
    type: 'organization',
    pluralLabel: 'Organizations',
    singularLabel: 'Organization',
    apiEndpoint: '/api/organizations',
    listPath: '/organizations'
  }
};

export default function EntityDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Extract entity type from the URL path
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const entityType = pathSegments[0]; // e.g., 'characters', 'locations', etc.

  // Convert plural to singular for config lookup
  const entityTypeKey = entityType?.replace(/s$/, ''); // Remove trailing 's'
  const config = entityTypeKey ? entityConfigs[entityTypeKey] : null;

  const [entity, setEntity] = useState<EntityData | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [activeTab, setActiveTab] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isAddingLabel, setIsAddingLabel] = useState(false);
  const [newLabelText, setNewLabelText] = useState('');
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [editedLabelText, setEditedLabelText] = useState('');
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    if (config && id) {
      fetchEntity();
      fetchMoments();
      fetchLabels();
    }
  }, [entityType, id]);

  // Update current time every 10 seconds to keep relative time display fresh
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  // Set active tab to first label when labels are loaded
  useEffect(() => {
    if (labels.length > 0 && !activeTab) {
      setActiveTab(labels[0].text);
    }
  }, [labels]);

  const fetchEntity = async () => {
    if (!config || !id) return;

    try {
      setLoading(true);
      const response = await fetch(`${config.apiEndpoint}/get/${id}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${config.singularLabel.toLowerCase()}: ${response.status}`);
      }

      const data = await response.json();
      // The API returns data wrapped in a key (e.g., { character: {...} })
      const entityKey = config.type;
      const entityData = data[entityKey] || data;
      setEntity(entityData);
      setEditedName(entityData.name);
      setEditedDescription(entityData.description || '');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to fetch ${config.singularLabel.toLowerCase()}`);
      console.error(`Error fetching ${config.singularLabel.toLowerCase()}:`, err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMoments = async () => {
    if (!config || !id) return;

    try {
      const response = await fetch(`/api/moments/all?entity_id=${id}&entity_type=${config.type}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setMoments(data.moments || []);
      }
    } catch (err) {
      console.error('Error fetching moments:', err);
      // Don't show error for moments - it's not critical
    }
  };

  const fetchLabels = async () => {
    if (!config || !id) return;

    try {
      // Capitalize first letter for node_type (Character, Location, etc.)
      const nodeType = config.singularLabel;
      const response = await fetch(`/api/labels/for-node/${id}?node_type=${nodeType}`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setLabels(data.labels || []);
      }
    } catch (err) {
      console.error('Error fetching labels:', err);
      // Don't show error for labels - it's not critical
    }
  };

  const createLabel = async (labelText: string) => {
    if (!config || !id || !labelText.trim()) return;

    try {
      const nodeType = config.singularLabel;
      const response = await fetch('/api/labels/create-on-node', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          node_id: id,
          node_type: nodeType,
          label_text: labelText.trim(),
          color: '#6366F1', // Default indigo color
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Add the new label to the list
        setLabels([...labels, data.label]);
        // Set it as the active tab
        setActiveTab(data.label.text);
        // Clear the input
        setNewLabelText('');
        setIsAddingLabel(false);
        // Show success toast
        setToast({
          message: 'Label created successfully!',
          type: 'success'
        });
      } else {
        throw new Error('Failed to create label');
      }
    } catch (err) {
      console.error('Error creating label:', err);
      setToast({
        message: 'Failed to create label',
        type: 'error'
      });
    }
  };

  const updateLabel = async (labelId: string, newText: string) => {
    if (!newText.trim()) {
      setToast({
        message: 'Label text cannot be empty',
        type: 'error'
      });
      return;
    }

    try {
      const response = await fetch(`/api/labels/update/${labelId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          label_text: newText.trim(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Update the label in the list
        setLabels(labels.map(label =>
          label.id === labelId
            ? { ...label, text: data.label.text }
            : label
        ));
        // Update active tab if it was the edited label
        const oldLabel = labels.find(l => l.id === labelId);
        if (oldLabel && activeTab === oldLabel.text) {
          setActiveTab(data.label.text);
        }
        // Clear editing state
        setEditingLabelId(null);
        setEditedLabelText('');
        // Show success toast
        setToast({
          message: 'Label updated successfully!',
          type: 'success'
        });
      } else {
        throw new Error('Failed to update label');
      }
    } catch (err) {
      console.error('Error updating label:', err);
      setToast({
        message: 'Failed to update label',
        type: 'error'
      });
      // Reset editing state on error
      setEditingLabelId(null);
      setEditedLabelText('');
    }
  };

  const handleLabelInputChange = (value: string) => {
    setNewLabelText(value);

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer - create label after 800ms of no typing
    if (value.trim()) {
      debounceTimerRef.current = setTimeout(() => {
        createLabel(value);
      }, 800);
    }
  };

  const handleLabelDoubleClick = (label: Label) => {
    setEditingLabelId(label.id);
    setEditedLabelText(label.text);
  };

  const handleEditLabelKeyDown = (e: React.KeyboardEvent, labelId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      updateLabel(labelId, editedLabelText);
    } else if (e.key === 'Escape') {
      // Cancel editing
      setEditingLabelId(null);
      setEditedLabelText('');
    }
  };

  const handleEditLabelBlur = (labelId: string) => {
    // Save on blur if there's text
    if (editedLabelText.trim()) {
      updateLabel(labelId, editedLabelText);
    } else {
      // Cancel if empty
      setEditingLabelId(null);
      setEditedLabelText('');
    }
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const handleSave = async (silent = false) => {
    if (!config || !id) return;

    // Don't save if nothing has changed
    if (entity && editedName === entity.name && editedDescription === entity.description) {
      return;
    }

    try {
      setIsSaving(true);
      const startTime = Date.now();

      const response = await fetch(`${config.apiEndpoint}/update/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          name: editedName,
          description: editedDescription,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update ${config.singularLabel.toLowerCase()}: ${response.status}`);
      }

      const data = await response.json();
      // The API returns data wrapped in a key (e.g., { character: {...} })
      const entityKey = config.type;
      const entityData = data[entityKey] || data;
      setEntity(entityData);
      setError(null);

      // Force time display to update immediately
      setCurrentTime(Date.now());

      if (!silent) {
        setToast({
          message: 'Saved successfully',
          type: 'success'
        });
      }

      // Ensure the saving indicator displays for at least 2 seconds
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 2000 - elapsed);

      await new Promise(resolve => setTimeout(resolve, remainingTime));
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to update ${config.singularLabel.toLowerCase()}`);
      console.error(`Error updating ${config.singularLabel.toLowerCase()}:`, err);
      setToast({
        message: 'Failed to save changes',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNameChange = (value: string) => {
    setEditedName(value);

    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer - save after 3 seconds of no typing
    autoSaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, 3000);
  };

  const handleDescriptionChange = (value: string) => {
    setEditedDescription(value);

    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer - save after 3 seconds of no typing
    autoSaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, 3000);
  };

  const handleDelete = async () => {
    if (!config || !id) return;

    if (!confirm(`Are you sure you want to delete this ${config.singularLabel.toLowerCase()}?`)) {
      return;
    }

    try {
      const response = await fetch(`${config.apiEndpoint}/delete/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete ${config.singularLabel.toLowerCase()}: ${response.status}`);
      }

      // Show success toast
      setToast({
        message: `${config.singularLabel} deleted successfully!`,
        type: 'success'
      });

      // Navigate after a short delay to show the toast
      setTimeout(() => {
        navigate(config.listPath);
      }, 800);
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : `Failed to delete ${config.singularLabel.toLowerCase()}`,
        type: 'error'
      });
      console.error(`Error deleting ${config.singularLabel.toLowerCase()}:`, err);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();

    // Check if it's today
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      // Calculate time difference in milliseconds
      const diffMs = now.getTime() - date.getTime();
      const diffMinutes = Math.floor(diffMs / 60000); // 60000ms = 1 minute
      const diffHours = Math.floor(diffMinutes / 60);

      if (diffMinutes < 2) {
        return 'now';
      } else if (diffMinutes < 60) {
        return diffMinutes === 1 ? '1 minute ago' : `${diffMinutes} minutes ago`;
      } else {
        return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
      }
    }

    // Not today, show the date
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

  if (loading) {
    return (
      <div className="flex-1 bg-background min-h-screen flex items-center justify-center pt-[57px] lg:pt-0">
        <div className="text-light-text">Loading {config.singularLabel.toLowerCase()}...</div>
      </div>
    );
  }

  if (error || !entity) {
    return (
      <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
            {error || `${config.singularLabel} not found`}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
      {/* Header */}
      <div className="bg-background sticky top-[57px] lg:top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-6">
          {/* Breadcrumb - Desktop only */}
          <div className="hidden lg:block mb-4 sm:mb-6">
            <Breadcrumb
              items={[
                { label: `Back to ${config.pluralLabel}`, href: config.listPath }
              ]}
            />
          </div>

          <div>
            {/* Tabs and Delete button row */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                {/* Dynamic label badges */}
                {labels.map((label) => (
                  editingLabelId === label.id ? (
                    <input
                      key={label.id}
                      type="text"
                      value={editedLabelText}
                      onChange={(e) => setEditedLabelText(e.target.value)}
                      onKeyDown={(e) => handleEditLabelKeyDown(e, label.id)}
                      onBlur={() => handleEditLabelBlur(label.id)}
                      className="px-3 py-1 rounded-md text-sm font-medium bg-card-on-card text-accent border border-accent focus:outline-none"
                      autoFocus
                    />
                  ) : (
                    <button
                      key={label.id}
                      onClick={() => setActiveTab(label.text)}
                      onDoubleClick={() => handleLabelDoubleClick(label)}
                      className="px-3 py-1 rounded-md text-sm font-medium bg-card-on-card text-accent hover:bg-foreground transition-colors"
                      title="Double-click to edit"
                    >
                      {label.text}
                    </button>
                  )
                ))}

                {/* Add label input or button */}
                {isAddingLabel ? (
                  <input
                    type="text"
                    value={newLabelText}
                    onChange={(e) => handleLabelInputChange(e.target.value)}
                    onBlur={() => {
                      // Cancel if empty
                      if (!newLabelText.trim()) {
                        setIsAddingLabel(false);
                        setNewLabelText('');
                      }
                    }}
                    className="w-24 px-3 py-1 rounded-md text-sm font-medium bg-card-on-card text-accent border border-accent focus:outline-none"
                    placeholder="Label..."
                    autoFocus
                  />
                ) : (
                  <button
                    onClick={() => setIsAddingLabel(true)}
                    className="w-6 h-6 flex items-center justify-center rounded-md text-sm font-medium bg-card-on-card text-accent hover:bg-foreground transition-colors"
                    title="Add label"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Delete button */}
              <button
                onClick={handleDelete}
                className="flex items-center gap-2 p-2 text-red-400 hover:bg-card rounded-lg transition-colors"
                title="Delete entity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 mb-4">
              <input
                type="text"
                value={editedName}
                onChange={(e) => handleNameChange(e.target.value)}
                className="text-3xl sm:text-4xl font-bold text-white-text w-full bg-transparent border-none focus:outline-none focus:bg-card/30 rounded-lg px-2 py-1 -ml-2 transition-colors"
                placeholder="Untitled"
              />
              {isSaving && (
                <div className="text-sm text-accent flex-shrink-0 animate-pulse">
                  Saving...
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-light-text mb-4">
              <span className="px-3 py-1 rounded-md bg-card-on-card">
                Last Updated: {formatDate(entity.updated_at || entity.created_at)}
              </span>
              <div className="flex items-center gap-4">
                <span>{moments.length} Moments</span>
                <span>24 Chapters</span>
                <span>5 Books</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Description and Moments (Desktop only) */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            <div>
              <Editor
                content={editedDescription}
                onUpdate={handleDescriptionChange}
                enableEntityDetection={false}
              />
            </div>

            {/* Moments Section - Desktop only */}
            <div className="hidden lg:block">
              <MomentsList moments={moments} entityName={entity.name} />
            </div>
          </div>

          {/* Right Column - Custom Fields and Relationships */}
          {/* On mobile/tablet: wraps below description and shows side-by-side */}
          {/* On desktop: stays in right column and stacks vertically */}
          <div className="lg:col-span-1">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
              {/* Custom Fields */}
              <div className="bg-card rounded-lg p-6 border border-card-on-card">
                <CustomFieldsPanel
                  fields={[
                    { label: 'Home Planet', value: 'Tatooine' },
                    { label: 'Species', value: 'Human' },
                    { label: 'Force Sensitive', value: 'Yes' },
                  ]}
                  onAddNew={() => console.log('Add custom field')}
                />
              </div>

              {/* Relationships */}
              <div className="bg-card rounded-lg p-6 border border-card-on-card">
                <RelationshipsPanel
                  relationships={[
                    { type: 'Trained_By', target: 'Yoda' },
                    { type: 'Related_To', target: 'Leia' },
                    { type: 'Starship', target: 'X-Wing' },
                  ]}
                  onAddNew={() => console.log('Add relationship')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Moments Section - Mobile/Tablet only (below custom fields) */}
        <div className="lg:hidden mt-8">
          <MomentsList moments={moments} entityName={entity.name} />
        </div>
      </div>

      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
