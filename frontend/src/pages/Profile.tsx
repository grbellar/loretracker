import { useState, useEffect } from 'react';
import { User, Mail, Calendar, Save, Moon, Sun, FileText } from 'lucide-react';

interface UserData {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

type Theme = 'dark' | 'light';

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
  const [momentNaming, setMomentNaming] = useState<string>('Moment');

  useEffect(() => {
    fetchUserData();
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
              <h3 className="text-lg font-semibold text-white-text mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Preferences
              </h3>

              <div className="space-y-6">
                {/* Theme Preference */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-3">
                    Theme
                  </label>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setTheme('dark')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                        theme === 'dark'
                          ? 'bg-accent/10 border-accent text-white-text'
                          : 'bg-background border-card-on-card text-light-text hover:border-accent/50'
                      }`}
                    >
                      <Moon className="w-5 h-5" />
                      <span className="font-medium">Dark</span>
                    </button>
                    <button
                      onClick={() => setTheme('light')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                        theme === 'light'
                          ? 'bg-accent/10 border-accent text-white-text'
                          : 'bg-background border-card-on-card text-light-text hover:border-accent/50'
                      }`}
                    >
                      <Sun className="w-5 h-5" />
                      <span className="font-medium">Light</span>
                    </button>
                  </div>
                  <p className="text-xs text-light-text mt-2 italic">
                    Light mode coming soon!
                  </p>
                </div>

                {/* Moment Naming Preference */}
                <div>
                  <label className="block text-sm font-medium text-light-text mb-2">
                    Name your moments
                  </label>
                  <input
                    type="text"
                    value={momentNaming}
                    onChange={(e) => setMomentNaming(e.target.value)}
                    placeholder="Enter custom name..."
                    maxLength={20}
                    className="w-full px-4 py-3 bg-background border-2 border-card-on-card rounded-lg text-white-text placeholder:text-light-text focus:outline-none focus:border-accent transition-colors"
                  />
                  <p className="text-xs text-light-text mb-3 leading-relaxed">
                    Moments are just groupings of time in your universe. This could be "Chapter", "Scene", "Episode", etc...<br/>
                    Customize how you want to refer to them throughout the app!
                  </p>
                  {momentNaming && (
                    <div className="mt-3 p-3 bg-accent/5 rounded-lg border border-accent/30">
                      <p className="text-sm text-light-text">
                        Preview: <span className="text-white-text font-medium">
                          Create a new {momentNaming.toLowerCase()}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Save Preferences Button */}
            <div className="pt-4 border-t border-card-on-card">
              <button
                onClick={() => {
                  // Simulate save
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
