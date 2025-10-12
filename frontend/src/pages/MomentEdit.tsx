import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Maximize2, Minimize2, Plus } from 'lucide-react';
import Editor from '../components/Editor';
import EntityQuickLook from '../components/EntityQuickLook';
import Toast from '../components/Toast';

interface Moment {
  id: string;
  title: string;
  content: string;
  book_id?: string;
  chapter_id?: string;
  book_name?: string;
  chapter_name?: string;
  created_at: string;
  updated_at: string;
}

interface Label {
  id: string;
  text: string;
  color?: string;
  created_at: string;
}

export default function MomentEdit() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const momentId = searchParams.get('moment');

  const [moment, setMoment] = useState<Moment | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [characterCount, setCharacterCount] = useState(0);
  const [wordCount, setWordCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(true);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedEntityType, setSelectedEntityType] = useState<'character' | 'location' | 'item' | 'organization' | null>(null);

  // Label management state
  const [labels, setLabels] = useState<Label[]>([]);
  const [isAddingLabel, setIsAddingLabel] = useState(false);
  const [newLabelText, setNewLabelText] = useState('');
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [editedLabelText, setEditedLabelText] = useState('');

  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update current time every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Fetch moment data if editing
  useEffect(() => {
    if (momentId) {
      fetchMoment();
    } else {
      // New moment
      setLoading(false);
    }
  }, [momentId]);

  // Notify parent about full-screen mode for sidebar collapse
  useEffect(() => {
    // Dispatch custom event to notify sidebar about full-screen state
    window.dispatchEvent(new CustomEvent('momentFullScreenChange', {
      detail: { isFullScreen }
    }));
  }, [isFullScreen]);

  const fetchMoment = async () => {
    if (!momentId) return;

    try {
      setLoading(true);
      // Include ?full=true to get complete content, not just preview
      const response = await fetch(`/api/moments/get/${momentId}?full=true`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch moment: ${response.status}`);
      }

      const data = await response.json();
      const momentData = data.moment || data;
      setMoment(momentData);
      setTitle(momentData.title || '');
      setContent(momentData.content || '');

      // Fetch labels for this moment
      fetchLabels();
    } catch (err) {
      console.error('Error fetching moment:', err);
      setToast({
        message: 'Failed to load moment',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchLabels = async () => {
    if (!momentId) return;

    try {
      const response = await fetch(`/api/labels/for-node/${momentId}?node_type=Moment`, {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setLabels(data.labels || []);
      }
    } catch (err) {
      console.error('Error fetching labels:', err);
    }
  };

  const createLabel = async (labelText: string) => {
    if (!momentId || !labelText.trim()) return;

    try {
      const response = await fetch('/api/labels/create-on-node', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          node_id: momentId,
          node_type: 'Moment',
          label_text: labelText.trim(),
          color: '#6366F1',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setLabels([...labels, data.label]);
        setNewLabelText('');
        setIsAddingLabel(false);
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
    if (!newText.trim()) return;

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
        setLabels(labels.map(label =>
          label.id === labelId ? { ...label, text: newText.trim() } : label
        ));
        setEditingLabelId(null);
        setEditedLabelText('');
      }
    } catch (err) {
      console.error('Error updating label:', err);
      setToast({
        message: 'Failed to update label',
        type: 'error'
      });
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
      setEditingLabelId(null);
      setEditedLabelText('');
    }
  };

  const handleEditLabelBlur = (labelId: string) => {
    if (editedLabelText.trim() && editedLabelText !== labels.find(l => l.id === labelId)?.text) {
      updateLabel(labelId, editedLabelText);
    } else {
      setEditingLabelId(null);
      setEditedLabelText('');
    }
  };

  const handleSave = async (silent = false) => {
    try {
      setIsSaving(true);
      const startTime = Date.now();

      const url = momentId
        ? `/api/moments/update/${momentId}`
        : '/api/moments/create';

      const method = momentId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title,
          content,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to save moment: ${response.status}`);
      }

      const data = await response.json();
      const savedMoment = data.moment || data;
      setMoment(savedMoment);

      // Update current time display
      setCurrentTime(Date.now());

      if (!silent) {
        setToast({
          message: 'Saved successfully',
          type: 'success'
        });
      }

      // If it was a new moment, update the URL
      if (!momentId && savedMoment.id) {
        navigate(`/write?moment=${savedMoment.id}`, { replace: true });
      }

      // Ensure saving indicator displays for at least 2 seconds
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 2000 - elapsed);
      await new Promise(resolve => setTimeout(resolve, remainingTime));
    } catch (err) {
      console.error('Error saving moment:', err);
      setToast({
        message: 'Failed to save changes',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    scheduleAutoSave();
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    scheduleAutoSave();
  };

  const scheduleAutoSave = () => {
    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer - save after 3 seconds of no typing
    autoSaveTimerRef.current = setTimeout(() => {
      handleSave(true);
    }, 3000);
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      const diffMs = now.getTime() - date.getTime();
      const diffMinutes = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMinutes / 60);

      if (diffMinutes < 2) return 'now';
      if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
      return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const calculateReadTime = () => {
    // Average reading speed is 200-250 words per minute
    const wordsPerMinute = 200;
    const minutes = Math.ceil(wordCount / wordsPerMinute);
    return `${minutes} Minute Read`;
  };

  const handleEntityClick = (entityId: string, entityType: 'character' | 'location' | 'item' | 'organization') => {
    setSelectedEntityId(entityId);
    setSelectedEntityType(entityType);
    setIsFullScreen(false);
  };

  const handleCloseEntityQuickLook = () => {
    setSelectedEntityId(null);
    setSelectedEntityType(null);
  };

  if (loading) {
    return (
      <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
        <div className="text-light-text">Loading moment...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background min-h-screen">
      {/* Header */}
      <div className="bg-background sticky top-0 z-10 border-b border-card-on-card">
        <div className={`mx-auto px-4 sm:px-8 py-4 sm:py-6 transition-all ${
          isFullScreen ? 'max-w-4xl' : 'max-w-7xl'
        }`}>
          {/* Labels */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {labels.map((label) => (
              editingLabelId === label.id ? (
                <input
                  key={label.id}
                  type="text"
                  value={editedLabelText}
                  onChange={(e) => setEditedLabelText(e.target.value)}
                  onKeyDown={(e) => handleEditLabelKeyDown(e, label.id)}
                  onBlur={() => handleEditLabelBlur(label.id)}
                  className="px-3 py-1 bg-accent/20 text-accent rounded text-sm font-medium focus:outline-none focus:ring-2 focus:ring-accent"
                  autoFocus
                />
              ) : (
                <span
                  key={label.id}
                  onDoubleClick={() => handleLabelDoubleClick(label)}
                  className="px-3 py-1 bg-accent/20 text-accent rounded text-sm font-medium cursor-pointer hover:bg-accent/30 transition-colors"
                  title="Double-click to edit"
                >
                  {label.text}
                </span>
              )
            ))}
            {isAddingLabel ? (
              <input
                type="text"
                value={newLabelText}
                onChange={(e) => handleLabelInputChange(e.target.value)}
                onBlur={() => {
                  if (!newLabelText.trim()) {
                    setIsAddingLabel(false);
                    setNewLabelText('');
                  }
                }}
                className="px-3 py-1 bg-accent/20 text-accent rounded text-sm font-medium focus:outline-none focus:ring-2 focus:ring-accent"
                placeholder="New label..."
                autoFocus
              />
            ) : (
              <button
                onClick={() => setIsAddingLabel(true)}
                className="p-1.5 rounded text-accent hover:bg-accent/20 transition-colors"
                title="Add label"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Title input */}
          <div className="flex items-center justify-between gap-4 mb-4">
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="text-3xl sm:text-4xl font-bold text-white-text w-full bg-transparent border-none focus:outline-none focus:bg-card/30 rounded-lg px-2 py-1 -ml-2 transition-colors"
              placeholder="Untitled Moment"
            />
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-2 rounded-lg text-light-text hover:text-white-text hover:bg-card transition-colors flex-shrink-0"
              title={isFullScreen ? "Show entity sidebar" : "Hide entity sidebar"}
            >
              {isFullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-light-text">
            <span className="px-3 py-1 rounded-md bg-card-on-card">
              Last Updated: {moment?.updated_at ? formatDate(moment.updated_at) : 'Never'}
            </span>
            {isSaving && (
              <span className="text-accent animate-pulse">Saving...</span>
            )}
            <span>{characterCount.toLocaleString()} Characters</span>
            <span>{wordCount} Words</span>
            <span>{calculateReadTime()}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className={`mx-auto transition-all ${
        isFullScreen ? 'max-w-4xl' : 'max-w-7xl'
      }`}>
        <div className={`grid ${
          isFullScreen ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'
        } gap-8`}>
          {/* Editor Column */}
          <div className={`${
            isFullScreen ? 'col-span-1' : 'lg:col-span-2'
          } px-4 sm:px-8 py-8`}>
            <Editor
              content={content}
              onUpdate={handleContentChange}
              onCharacterCountUpdate={setCharacterCount}
              onWordCountUpdate={setWordCount}
              onEntityClick={handleEntityClick}
            />
          </div>

          {/* Entity Quick Look Sidebar */}
          {!isFullScreen && selectedEntityId && selectedEntityType && (
            <div className="lg:col-span-1 px-4 sm:px-8 py-8">
              <EntityQuickLook
                entityId={selectedEntityId}
                entityType={selectedEntityType}
                onClose={handleCloseEntityQuickLook}
              />
            </div>
          )}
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
