import { useState, useEffect } from 'react';
import { User, Mail, Calendar, Save, Moon, Sun, FileText, Book, Trash2, Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

interface UserData {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

type Theme = 'dark' | 'light';

interface DemoDataInfo {
  exists: boolean;
  total: number;
  breakdown: {
    Character: number;
    Location: number;
    Item: number;
    Organization: number;
    Moment: number;
  };
}

interface CollectionInfo {
  id: string;
  name: string;
  description: string;
  entity_counts: {
    characters: number;
    locations: number;
    items: number;
    organizations: number;
    moments: number;
  };
}

export default function Profile() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');

  // Preferences state
  const [theme, setTheme] = useState<Theme>('dark');
  const [universeName, setUniverseName] = useState<string>('Story');
  const [momentNaming, setMomentNaming] = useState<string>('Moment');

  // Demo data state
  const [demoData, setDemoData] = useState<DemoDataInfo | null>(null);
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // AI Generation state
  const [storyDescription, setStoryDescription] = useState('');
  const [generatedLore, setGeneratedLore] = useState<any | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Collapsible state for pre-made collections
  const [isCollectionsExpanded, setIsCollectionsExpanded] = useState(false);

  useEffect(() => {
    fetchUserData();
    fetchDemoDataInfo();
    fetchCollections();

    // Load preferences from localStorage
    const savedPreferences = localStorage.getItem('loretracker_preferences');
    if (savedPreferences) {
      try {
        const prefs = JSON.parse(savedPreferences);
        if (prefs.theme) setTheme(prefs.theme);
        if (prefs.universeName) setUniverseName(prefs.universeName);
        if (prefs.momentNaming) setMomentNaming(prefs.momentNaming);
      } catch (err) {
        console.error('Failed to load preferences:', err);
      }
    }
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }

      const data = await response.json();
      setUserData(data.user);
      setUsername(data.user.username);
      setEmail(data.user.email);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
      console.error('Error fetching user data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // TODO: Add update endpoint when backend supports it
      // For now, just show success message
      await new Promise(resolve => setTimeout(resolve, 500));

      setSaveSuccess(true);
      setIsEditing(false);

      // Hide success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset form to original values
    if (userData) {
      setUsername(userData.username);
      setEmail(userData.email);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const fetchDemoDataInfo = async () => {
    try {
      const response = await fetch('/api/demo/check', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setDemoData(data);
      }
    } catch (err) {
      console.error('Error fetching demo data info:', err);
    }
  };

  const fetchCollections = async () => {
    try {
      const response = await fetch('/api/demo/collections');

      if (response.ok) {
        const data = await response.json();
        setCollections(data.collections || []);
        // Set first collection as default selection
        if (data.collections && data.collections.length > 0) {
          setSelectedCollection(data.collections[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching collections:', err);
    }
  };

  const handleLoadDemoData = async (collectionId: string) => {
    setLoadingDemo(true);
    setError(null);

    try {
      const response = await fetch('/api/demo/populate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ collection_id: collectionId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load demo data');
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

      // Refresh demo data info
      await fetchDemoDataInfo();

      // Reload the page after a short delay to show all new data
      setTimeout(() => {
        window.location.href = '/characters';
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load demo data');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleCleanupDemoData = async () => {
    setLoadingDemo(true);
    setError(null);
    setShowDeleteConfirm(false);

    try {
      const response = await fetch('/api/demo/cleanup', {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to cleanup demo data');
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

      // Refresh demo data info
      await fetchDemoDataInfo();

      // Reload the page after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cleanup demo data');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleGenerateLore = async () => {
    if (!storyDescription.trim() || storyDescription.trim().length < 10) {
      setGenerateError('Please provide at least 10 characters describing your story');
      return;
    }

    setIsGenerating(true);
    setGenerateError(null);
    setGeneratedLore(null);

    try {
      const response = await fetch('/api/demo/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ story_description: storyDescription }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to generate lore');
      }

      setGeneratedLore(data);
      setGenerateError(null);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Failed to generate lore');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadGeneratedLore = async () => {
    if (!generatedLore?.lore_data) return;

    setLoadingDemo(true);
    setError(null);

    try {
      const response = await fetch('/api/demo/populate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ demo_data: generatedLore.lore_data }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load generated lore');
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

      // Clear generated lore
      setGeneratedLore(null);
      setStoryDescription('');

      // Refresh demo data info
      await fetchDemoDataInfo();

      // Reload the page after a short delay to show all new data
      setTimeout(() => {
        window.location.href = '/characters';
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load generated lore');
    } finally {
      setLoadingDemo(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0 flex items-center justify-center">
        <div className="text-light-text">Loading profile...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0 p-4 sm:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
      {/* Header */}
      <div className="border-b border-card-on-card bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white-text mb-2">Profile Settings</h1>
          <p className="text-light-text text-sm sm:text-base">Manage your account information and preferences</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8">
        {/* Success Message */}
        {saveSuccess && (
          <div className="mb-6 bg-green-500/10 border border-green-500/50 rounded-lg p-4 text-green-400 flex items-center gap-2">
            <Save className="w-5 h-5" />
            <span>Profile updated successfully!</span>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-card rounded-2xl border border-card-on-card overflow-hidden">
          {/* Header Section */}
          <div className="bg-gradient-to-br from-accent/20 to-accent/5 p-6 sm:p-8 border-b border-card-on-card">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-accent/20 border-2 border-accent flex items-center justify-center">
                <User className="w-8 h-8 sm:w-10 sm:h-10 text-accent" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white-text">{userData?.username}</h2>
                <p className="text-light-text text-sm sm:text-base">{userData?.email}</p>
              </div>
            </div>
          </div>

          {/* Form Section */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Account Information */}
            <div>
              <h3 className="text-lg font-semibold text-white-text mb-4 flex items-center gap-2">
                <User className="w-5 h-5" />
                Account Information
              </h3>

              <div className="space-y-4">
                {/* Username */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={!isEditing}
                    className="w-full px-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-light-text" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!isEditing}
                      className="w-full pl-10 pr-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Member Since */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Member Since
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-light-text" />
                    <input
                      type="text"
                      value={userData ? formatDate(userData.created_at) : ''}
                      disabled
                      className="w-full pl-10 pr-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-card-on-card">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-3 bg-accent text-white-text rounded-lg font-medium hover:brightness-110 transition-all"
                >
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 sm:flex-initial px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
                  >
                    <Save className="w-4 h-4" />
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="flex-1 sm:flex-initial px-6 py-3 bg-card border border-card-on-card text-white-text rounded-lg font-medium hover:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Preferences Card */}
        <div className="mt-6 bg-card rounded-2xl border border-card-on-card overflow-hidden">
          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white-text flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Preferences
                </h3>

                {/* Theme Toggle */}
                <div className="flex items-center gap-3">
                  <Moon className={`w-4 h-4 ${theme === 'dark' ? 'text-accent' : 'text-light-text'}`} />
                  <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      theme === 'dark' ? 'bg-accent' : 'bg-card-on-card'
                    }`}
                    aria-label="Toggle theme"
                  >
                    <div
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        theme === 'light' ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <Sun className={`w-4 h-4 ${theme === 'light' ? 'text-accent' : 'text-light-text'}`} />
                </div>
              </div>

              <div className="space-y-6">
                {/* Universe Name */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Universe Name
                  </label>
                  <p className="text-xs text-light-text mb-3 leading-relaxed">
                    Give your story universe a name! This will appear throughout the app.
                  </p>
                  <input
                    type="text"
                    value={universeName}
                    onChange={(e) => setUniverseName(e.target.value)}
                    placeholder="My"
                    maxLength={30}
                    className="w-full px-4 py-3 bg-background border-2 border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                {/* Moment Naming Preference */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Name your moments
                  </label>
                  <p className="text-xs text-light-text mb-3 leading-relaxed">
                    Name your groupings of moments. Moments are just points in time in your universe. A group of moments might be a "Chapter", "Scene", "Episode", etc...<br/>
                  </p>
                  <input
                    type="text"
                    value={momentNaming}
                    onChange={(e) => setMomentNaming(e.target.value)}
                    placeholder="Enter custom name..."
                    maxLength={20}
                    className="w-full px-4 py-3 bg-background border-2 border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors"
                  />
                  
                </div>
              </div>
            </div>

            {/* Save Preferences Button */}
            <div className="pt-4 border-t border-card-on-card">
              <button
                onClick={() => {
                  // Save preferences to localStorage
                  localStorage.setItem('loretracker_preferences', JSON.stringify({
                    theme,
                    universeName,
                    momentNaming
                  }));

                  // Trigger a custom event so other components can react
                  window.dispatchEvent(new CustomEvent('preferencesUpdated', {
                    detail: { universeName, momentNaming, theme }
                  }));

                  setSaveSuccess(true);
                  setTimeout(() => setSaveSuccess(false), 3000);
                }}
                className="px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center gap-2 hover:brightness-110 transition-all"
              >
                <Save className="w-4 h-4" />
                Save Preferences
              </button>
            </div>
          </div>
        </div>

        {/* Demo Data Section */}
        <>
          {/* Get Started with Story Data */}
          {!demoData?.exists && (
            <div className="mt-6 bg-card rounded-2xl border border-card-on-card overflow-hidden">
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-white-text mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-accent" />
                    Get Started with Story Data
                  </h3>

                  <div className="space-y-6">
                  {/* Description */}
                  <p className="text-sm text-light-text leading-relaxed">
                    The best way to learn Loretracker is to explore it with a story you love! Generate lore from your favorite universe using our generative AI. All demo data is tagged and can be easily removed when you're ready to create your own content.
                  </p>

                  {/* AI Generation Section */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-white-text flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-accent" />
                      Generate with AI
                    </h4>

                      <div>
                        <label className="block text-sm font-medium text-light-text mb-2">
                          Describe your favorite story
                        </label>
                        <textarea
                          value={storyDescription}
                          onChange={(e) => setStoryDescription(e.target.value)}
                          placeholder="Example: Harry Potter, Game of Thrones, Star Trek, your favorite story..."
                          disabled={isGenerating}
                          className="w-full px-4 py-3 bg-background border border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors disabled:opacity-50 resize-none"
                          rows={3}
                        />
                        <p className="text-xs text-light-text mt-1">
                          Minimum 10 characters
                        </p>
                      </div>

                      {/* Error Message */}
                      {generateError && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
                          {generateError}
                        </div>
                      )}

                      {/* Generated Lore Preview */}
                      {generatedLore && (
                        <div className="bg-accent/10 border border-accent/30 rounded-lg p-4 space-y-3">
                          <div className="flex items-center gap-2 text-accent font-semibold">
                            <Sparkles className="w-4 h-4" />
                            <span>Generated: {generatedLore.lore_data.story_name}</span>
                          </div>
                          <p className="text-sm text-light-text">
                            {generatedLore.lore_data.story_description}
                          </p>
                          <div className="flex flex-wrap gap-2 text-xs">
                            <span className="bg-card px-2 py-1 rounded text-light-text">
                              {generatedLore.summary.characters} Characters
                            </span>
                            <span className="bg-card px-2 py-1 rounded text-light-text">
                              {generatedLore.summary.locations} Locations
                            </span>
                            <span className="bg-card px-2 py-1 rounded text-light-text">
                              {generatedLore.summary.items} Items
                            </span>
                            <span className="bg-card px-2 py-1 rounded text-light-text">
                              {generatedLore.summary.organizations} Organizations
                            </span>
                            <span className="bg-card px-2 py-1 rounded text-light-text">
                              {generatedLore.summary.moments} Moments
                            </span>
                          </div>
                        </div>
                      )}

                      {/* AI Action Buttons */}
                      <div className="flex flex-col sm:flex-row gap-3">
                        {!generatedLore ? (
                          <button
                            onClick={handleGenerateLore}
                            disabled={isGenerating || storyDescription.trim().length < 10}
                            className="flex-1 sm:flex-initial px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
                          >
                            {isGenerating ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Generating Lore...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4" />
                                Generate Lore
                              </>
                            )}
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={handleLoadGeneratedLore}
                              disabled={loadingDemo}
                              className="flex-1 px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
                            >
                              {loadingDemo ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Loading Data...
                                </>
                              ) : (
                                <>
                                  <Book className="w-4 h-4" />
                                  Load This Data
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setGeneratedLore(null);
                                setGenerateError(null);
                              }}
                              disabled={loadingDemo}
                              className="px-6 py-3 bg-card border border-card-on-card text-white-text rounded-lg font-medium hover:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Try Different Story
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                  {/* Divider */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-card-on-card"></div>
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-card px-3 py-1 text-light-text">Or choose a pre-made collection</span>
                    </div>
                  </div>

                  {/* Pre-made Collections Section - Collapsible */}
                  {collections.length > 0 && (
                    <div className="space-y-4">
                      {/* Collapsible Header */}
                      <button
                        onClick={() => setIsCollectionsExpanded(!isCollectionsExpanded)}
                        className="w-full flex items-center justify-between p-3 bg-background border border-card-on-card rounded-lg hover:border-accent/50 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Book className="w-4 h-4 text-accent" />
                          <h4 className="text-sm font-semibold text-white-text">
                            Pre-made Collections
                          </h4>
                          <span className="text-xs text-light-text">(our founder&apos;s favorites)</span>
                        </div>
                        {isCollectionsExpanded ? (
                          <ChevronUp className="w-5 h-5 text-light-text" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-light-text" />
                        )}
                      </button>

                      {/* Collapsible Content */}
                      {isCollectionsExpanded && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                          <div className="space-y-3">
                            {collections.map((collection) => (
                              <button
                                key={collection.id}
                                onClick={() => setSelectedCollection(collection.id)}
                                className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                                  selectedCollection === collection.id
                                    ? 'bg-accent/10 border-accent'
                                    : 'bg-background border-card-on-card hover:border-accent/50'
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  {/* Radio Button Indicator */}
                                  <div className="flex-shrink-0 mt-0.5">
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                      selectedCollection === collection.id
                                        ? 'border-accent'
                                        : 'border-light-text'
                                    }`}>
                                      {selectedCollection === collection.id && (
                                        <div className="w-3 h-3 rounded-full bg-accent"></div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Collection Info */}
                                  <div className="flex-1">
                                    <h4 className="text-sm font-semibold text-white-text mb-1">
                                      {collection.name}
                                    </h4>
                                    <p className="text-xs text-light-text mb-2">
                                      {collection.description}
                                    </p>
                                    <div className="flex flex-wrap gap-2 text-xs">
                                      <span className="bg-card px-2 py-1 rounded text-light-text">
                                        {collection.entity_counts.characters} Characters
                                      </span>
                                      <span className="bg-card px-2 py-1 rounded text-light-text">
                                        {collection.entity_counts.locations} Locations
                                      </span>
                                      <span className="bg-card px-2 py-1 rounded text-light-text">
                                        {collection.entity_counts.items} Items
                                      </span>
                                      <span className="bg-card px-2 py-1 rounded text-light-text">
                                        {collection.entity_counts.organizations} Organizations
                                      </span>
                                      <span className="bg-card px-2 py-1 rounded text-light-text">
                                        {collection.entity_counts.moments} Moments
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>

                          {/* Load Collection Button */}
                          <button
                            onClick={() => selectedCollection && handleLoadDemoData(selectedCollection)}
                            disabled={loadingDemo || !selectedCollection}
                            className="w-full px-6 py-3 bg-accent text-white-text rounded-lg font-medium flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
                          >
                            {loadingDemo ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Loading Data...
                              </>
                            ) : (
                              <>
                                <Book className="w-4 h-4" />
                                Load Selected Collection
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Current Demo Data Status (Only show when data exists) */}
        {demoData?.exists && (
          <div className="mt-6 bg-card rounded-2xl border border-card-on-card overflow-hidden">
            <div className="p-6 sm:p-8 space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-white-text mb-4 flex items-center gap-2">
                  <Book className="w-5 h-5" />
                  Demo Data Loaded
                </h3>

                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-4">
                  <p className="text-sm text-green-400 font-medium mb-2">
                    {demoData.total} entities loaded
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {demoData.breakdown.Character > 0 && (
                      <span className="text-light-text">
                        {demoData.breakdown.Character} Characters
                      </span>
                    )}
                    {demoData.breakdown.Location > 0 && (
                      <span className="text-light-text">
                        {demoData.breakdown.Location} Locations
                      </span>
                    )}
                    {demoData.breakdown.Item > 0 && (
                      <span className="text-light-text">
                        {demoData.breakdown.Item} Items
                      </span>
                    )}
                    {demoData.breakdown.Organization > 0 && (
                      <span className="text-light-text">
                        {demoData.breakdown.Organization} Organizations
                      </span>
                    )}
                    {demoData.breakdown.Moment > 0 && (
                      <span className="text-light-text">
                        {demoData.breakdown.Moment} Moments
                      </span>
                    )}
                  </div>
                </div>

                {/* Clear Button */}
                {!showDeleteConfirm ? (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    disabled={loadingDemo}
                    className="w-full px-6 py-3 bg-red-500/20 border border-red-500/50 text-red-400 rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-red-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear Demo Data
                  </button>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      onClick={handleCleanupDemoData}
                      disabled={loadingDemo}
                      className="flex-1 px-6 py-3 bg-red-500 text-white-text rounded-lg font-medium flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:brightness-100"
                    >
                      {loadingDemo ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4" />
                          Confirm Delete
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      disabled={loadingDemo}
                      className="px-6 py-3 bg-card border border-card-on-card text-white-text rounded-lg font-medium hover:border-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}
        </>

        {/* Additional Info Card */}
        <div className="mt-6 bg-card rounded-xl border border-card-on-card p-6">
          <h3 className="text-lg font-semibold text-white-text mb-2">About Your Account</h3>
          <p className="text-light-text text-sm leading-relaxed">
            Your account information is used to personalize your experience and keep your data secure.
            All entities, characters, locations, and moments you create are private and only visible to you.
          </p>
        </div>
      </div>
    </div>
  );
}
