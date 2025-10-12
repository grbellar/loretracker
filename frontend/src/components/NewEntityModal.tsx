'use client';

import { X, Save } from 'lucide-react';
import { useState, useEffect } from 'react';

interface NewEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (entityType: string, entityName: string) => void;
}

const entityTypes = [
  'Character',
  'Location',
  'Item',
  'Organization',
];

// Map entity types to their API endpoints
const entityTypeToEndpoint: Record<string, string> = {
  'Character': '/api/characters/create',
  'Location': '/api/locations/create',
  'Item': '/api/items/create',
  'Organization': '/api/organizations/create',
};

export default function NewEntityModal({ isOpen, onClose, onSuccess }: NewEntityModalProps) {
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      // Reset after animation completes
      setTimeout(() => {
        setName('');
        setEntityType('');
        setNotes('');
        setError('');
        setIsClosing(false);
      }, 200);
    }
  }, [isOpen]);

  if (!isOpen && !isClosing) return null;

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 150);
  };

  const handleSave = async () => {
    // Clear previous errors
    setError('');

    // Validate input
    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (!entityType) {
      setError('Please select an entity type');
      return;
    }

    // Get the appropriate endpoint
    const endpoint = entityTypeToEndpoint[entityType];
    if (!endpoint) {
      setError('Invalid entity type selected');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify({
          name: name.trim(),
          description: notes.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle backend validation errors
        setError(data.error || `Failed to create ${entityType.toLowerCase()}`);
        return;
      }

      // Success! Call success callback and close modal
      if (onSuccess) {
        onSuccess(entityType, name.trim());
      }

      // Close modal with animation
      handleClose();
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
      console.error('Error creating entity:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${
          isClosing ? 'opacity-0' : 'opacity-100 animate-fade-in'
        }`}
        onClick={handleClose}
      >
        {/* Modal */}
        <div
          className={`bg-card rounded-2xl w-full max-w-md p-6 relative transition-all duration-200 ${
            isClosing ? 'scale-95 opacity-0' : 'scale-100 opacity-100 animate-scale-in'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white-text">Add New Entity</h2>
            <button
              onClick={handleClose}
              className="p-1 rounded-lg text-light-text hover:text-white-text hover:bg-card-on-card transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <div className="space-y-4">
            {/* Error Message */}
            {error && (
              <div className="px-4 py-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Name Input */}
            <div>
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* Entity Type Dropdown */}
            <div className="relative">
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text appearance-none focus:outline-none focus:border-accent transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="" disabled className="text-light-text">
                  Entity Type
                </option>
                {entityTypes.map((type) => (
                  <option key={type} value={type} className="bg-background text-white-text">
                    {type}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-light-text">
                <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                  <path d="M1 1L6 6L11 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
            </div>

            {/* Notes Textarea */}
            <div>
              <textarea
                placeholder="Jot down thoughts on this entity..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isLoading}
                rows={6}
                className="w-full px-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors resize-none disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* Save Button */}
            <div className="flex justify-center pt-2">
              <button
                onClick={handleSave}
                disabled={isLoading}
                className="px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
              >
                <Save className="w-4 h-4" />
                {isLoading ? 'Saving...' : 'Save Entity'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
