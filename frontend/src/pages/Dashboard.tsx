import { useState, useEffect } from 'react';
import { Search, BookOpen, Users, MapPin, Swords, User, Building2, Package } from 'lucide-react';
import { Link } from 'react-router-dom';

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  change?: string;
  changeLabel?: string;
  isLoading?: boolean;
}

function StatCard({ icon: Icon, label, value, change, changeLabel, isLoading }: StatCardProps) {
  return (
    <div className="bg-card border border-card-on-card rounded-lg p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-card-on-card rounded-lg">
          <Icon className="w-5 h-5 text-accent" />
        </div>
        <h3 className="text-sm text-light-text font-medium">{label}</h3>
      </div>
      <div className="mb-2">
        {isLoading ? (
          <div className="h-9 w-20 bg-card-on-card animate-pulse rounded"></div>
        ) : (
          <p className="text-3xl font-bold text-white-text">{value.toLocaleString()}</p>
        )}
      </div>
      {change && changeLabel && (
        <p className="text-sm text-light-text">{change} {changeLabel}</p>
      )}
    </div>
  );
}

interface QuickAccessItemProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  type: string;
  href: string;
}

function QuickAccessItem({ icon: Icon, label, type, href }: QuickAccessItemProps) {
  return (
    <Link
      to={href}
      className="flex items-center gap-3 p-4 bg-card-on-card hover:bg-foreground rounded-lg transition-colors group"
    >
      <div className="p-2 bg-background rounded-lg group-hover:bg-card transition-colors">
        <Icon className="w-5 h-5 text-accent" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-white-text">{label}</p>
        <p className="text-xs text-light-text">{type}</p>
      </div>
    </Link>
  );
}

interface ActivityItem {
  id: string;
  name: string;
  type: 'character' | 'location' | 'item' | 'organization' | 'moment';
  updated_at: string;
  created_at: string;
}

interface ActivityItemProps {
  item: ActivityItem;
}

function getEntityIcon(type: string) {
  switch (type) {
    case 'character':
      return Users;
    case 'location':
      return MapPin;
    case 'item':
      return Package;
    case 'organization':
      return Building2;
    case 'moment':
      return BookOpen;
    default:
      return Package;
  }
}

function getEntityLabel(type: string): string {
  switch (type) {
    case 'character':
      return 'Character';
    case 'location':
      return 'Location';
    case 'item':
      return 'Item';
    case 'organization':
      return 'Organization';
    case 'moment':
      return 'Moment';
    default:
      return 'Entity';
  }
}

function getEntityPath(type: string): string {
  switch (type) {
    case 'character':
      return '/characters';
    case 'location':
      return '/locations';
    case 'item':
      return '/items';
    case 'organization':
      return '/organizations';
    case 'moment':
      return '/moments';
    default:
      return '/';
  }
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'just now';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} ${diffInYears === 1 ? 'year' : 'years'} ago`;
}

function ActivityItemComponent({ item }: ActivityItemProps) {
  const Icon = getEntityIcon(item.type);
  const label = getEntityLabel(item.type);
  const path = getEntityPath(item.type);
  const isNew = item.created_at === item.updated_at;
  const action = isNew ? 'Created' : 'Updated';
  const timeAgo = formatTimeAgo(item.updated_at);

  return (
    <Link
      to={`${path}/${item.id}`}
      className="flex items-start gap-3 p-3 hover:bg-card-on-card rounded-lg transition-colors group"
    >
      <div className="p-1.5 bg-accent/10 rounded-lg mt-0.5 group-hover:bg-accent/20 transition-colors">
        <Icon className="w-3.5 h-3.5 text-accent" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white-text">
          {action} {label.toLowerCase()} <span className="text-accent">&quot;{item.name || 'Untitled'}&quot;</span>
        </p>
        <p className="text-xs text-light-text mt-1 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <circle cx="12" cy="12" r="10" strokeWidth="2" />
            <path strokeWidth="2" d="M12 6v6l4 2" />
          </svg>
          {timeAgo}
        </p>
      </div>
    </Link>
  );
}

interface DashboardStats {
  totalWords: number;
  charactersCount: number;
  locationsCount: number;
  itemsCount: number;
  organizationsCount: number;
}

interface QuickAccessEntity {
  id: string;
  name: string;
  type: 'character' | 'location' | 'item' | 'organization';
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalWords: 0,
    charactersCount: 0,
    locationsCount: 0,
    itemsCount: 0,
    organizationsCount: 0,
  });
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [quickAccessItems, setQuickAccessItems] = useState<QuickAccessEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [universeName, setUniverseName] = useState<string>('My');

  useEffect(() => {
    fetchDashboardData();

    // Load universe name from localStorage
    const savedPreferences = localStorage.getItem('loretracker_preferences');
    if (savedPreferences) {
      try {
        const prefs = JSON.parse(savedPreferences);
        if (prefs.universeName) setUniverseName(prefs.universeName);
      } catch (err) {
        console.error('Failed to load preferences:', err);
      }
    }

    // Listen for preferences updates
    const handlePreferencesUpdate = (event: CustomEvent) => {
      if (event.detail.universeName) {
        setUniverseName(event.detail.universeName);
      }
    };

    window.addEventListener('preferencesUpdated', handlePreferencesUpdate as EventListener);
    return () => {
      window.removeEventListener('preferencesUpdated', handlePreferencesUpdate as EventListener);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all data in parallel
      const [charactersRes, locationsRes, itemsRes, organizationsRes, momentsRes] = await Promise.all([
        fetch('/api/characters/all', { credentials: 'include' }),
        fetch('/api/locations/all', { credentials: 'include' }),
        fetch('/api/items/all', { credentials: 'include' }),
        fetch('/api/organizations/all', { credentials: 'include' }),
        fetch('/api/moments/all', { credentials: 'include' }),
      ]);

      // Check if all requests succeeded
      if (!charactersRes.ok || !locationsRes.ok || !itemsRes.ok || !organizationsRes.ok || !momentsRes.ok) {
        throw new Error('Failed to fetch dashboard data');
      }

      // Parse all responses
      const [charactersData, locationsData, itemsData, organizationsData, momentsData] = await Promise.all([
        charactersRes.json(),
        locationsRes.json(),
        itemsRes.json(),
        organizationsRes.json(),
        momentsRes.json(),
      ]);

      // Calculate total word count from moments
      const totalWords = momentsData.moments?.reduce((sum: number, moment: any) => {
        return sum + (moment.word_count || 0);
      }, 0) || 0;

      setStats({
        totalWords,
        charactersCount: charactersData.characters?.length || 0,
        locationsCount: locationsData.locations?.length || 0,
        itemsCount: itemsData.items?.length || 0,
        organizationsCount: organizationsData.organizations?.length || 0,
      });

      // Combine all entities for recent activity
      const allActivity: ActivityItem[] = [
        ...(charactersData.characters || []).map((item: any) => ({
          ...item,
          type: 'character' as const,
        })),
        ...(locationsData.locations || []).map((item: any) => ({
          ...item,
          type: 'location' as const,
        })),
        ...(itemsData.items || []).map((item: any) => ({
          ...item,
          type: 'item' as const,
        })),
        ...(organizationsData.organizations || []).map((item: any) => ({
          ...item,
          type: 'organization' as const,
        })),
        ...(momentsData.moments || []).map((item: any) => ({
          ...item,
          name: item.title, // Moments use 'title' instead of 'name'
          type: 'moment' as const,
        })),
      ];

      // Sort by updated_at (most recent first) and take top 5
      const sortedActivity = allActivity
        .sort((a, b) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })
        .slice(0, 5);

      setRecentActivity(sortedActivity);

      // Build Quick Access items - get one entity from each type (most recent)
      const quickAccess: QuickAccessEntity[] = [];

      // Get most recent character
      const recentCharacter = (charactersData.characters || [])
        .sort((a: any, b: any) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })[0];
      if (recentCharacter) {
        quickAccess.push({
          id: recentCharacter.id,
          name: recentCharacter.name,
          type: 'character'
        });
      }

      // Get most recent location
      const recentLocation = (locationsData.locations || [])
        .sort((a: any, b: any) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })[0];
      if (recentLocation) {
        quickAccess.push({
          id: recentLocation.id,
          name: recentLocation.name,
          type: 'location'
        });
      }

      // Get most recent organization
      const recentOrganization = (organizationsData.organizations || [])
        .sort((a: any, b: any) => {
          const dateA = new Date(a.updated_at || a.created_at).getTime();
          const dateB = new Date(b.updated_at || b.created_at).getTime();
          return dateB - dateA;
        })[0];
      if (recentOrganization) {
        quickAccess.push({
          id: recentOrganization.id,
          name: recentOrganization.name,
          type: 'organization'
        });
      }

      setQuickAccessItems(quickAccess);
      setError(null);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-background min-h-screen pt-[57px] lg:pt-0">
      {/* Header */}
      <div className="border-b border-card-on-card bg-background sticky top-[57px] lg:top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white-text mb-2">Universe Dashboard</h1>
              <p className="text-light-text text-sm sm:text-base">
                Welcome back to the {universeName} Universe. Here&apos;s what&apos;s happening in your universe.
              </p>
            </div>

            {/* Right side controls */}
            <div className="flex items-center gap-3">
              {/* Search bar */}
              <div className="relative w-full lg:w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-light-text" />
                <input
                  type="text"
                  placeholder="Search"
                  className="w-full bg-card border border-card-on-card rounded-lg pl-10 pr-4 py-2.5 text-white-text placeholder-light-text focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              {/* Continue Writing button */}
              <button className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-accent text-white rounded-lg font-medium hover:brightness-110 transition-all whitespace-nowrap">
                <BookOpen className="w-4 h-4" />
                Continue Writing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Error message */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={BookOpen}
            label="Total Words"
            value={stats.totalWords}
            isLoading={loading}
          />
          <StatCard
            icon={Users}
            label="Characters"
            value={stats.charactersCount}
            isLoading={loading}
          />
          <StatCard
            icon={MapPin}
            label="Locations"
            value={stats.locationsCount}
            isLoading={loading}
          />
          <div className="bg-card border border-card-on-card rounded-lg p-6 opacity-60 relative group">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-card-on-card rounded-lg">
                <Swords className="w-5 h-5 text-light-text" />
              </div>
              <h3 className="text-sm text-light-text font-medium">Active Conflicts</h3>
            </div>
            <div className="mb-2">
              <p className="text-sm text-light-text">--</p>
            </div>
            {/* Tooltip */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="bg-card-on-card rounded-lg px-3 py-2 shadow-lg">
                <p className="text-sm text-white-text font-medium">Conflict Detection Coming Soon!</p>
              </div>
            </div>
          </div>
        </div>

        {/* Writing Progress */}
        <div className="bg-card border border-card-on-card rounded-lg p-6 opacity-60 relative group">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-light-text mb-2">Writing Progress</h2>
            <p className="text-sm text-light-text">Current book: The Beginning</p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-light-text">Words written</span>
                <span className="text-sm font-medium text-light-text">45000 / 50,000</span>
              </div>
              <div className="h-3 bg-card-on-card rounded-full overflow-hidden">
                <div
                  className="h-full bg-light-text/30 rounded-full transition-all duration-500"
                  style={{ width: '90%' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-2">
              <div className="text-center">
                <p className="text-2xl font-bold text-light-text mb-1">2</p>
                <p className="text-sm text-light-text">Chapters</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-light-text mb-1">90%</p>
                <p className="text-sm text-light-text">Complete</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-light-text mb-1">10</p>
                <p className="text-sm text-light-text">Days left</p>
              </div>
            </div>
          </div>

          {/* Tooltip */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <div className="bg-card-on-card rounded-lg px-3 py-2 shadow-lg">
              <p className="text-sm text-white-text font-medium">Writing Goals Coming Soon!</p>
            </div>
          </div>
        </div>

        {/* Quick Access and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Access */}
          <div className="bg-card border border-card-on-card rounded-lg p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-white-text mb-2">Quick Access</h2>
              <p className="text-sm text-light-text">Jump to your most important entities and locations</p>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-4 bg-card-on-card rounded-lg">
                    <div className="w-10 h-10 bg-foreground animate-pulse rounded-lg"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-foreground animate-pulse rounded w-3/4"></div>
                      <div className="h-3 bg-foreground animate-pulse rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : quickAccessItems.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-light-text">No entities yet.</p>
                <p className="text-xs text-light-text mt-1">Create your first character, location, or organization to see them here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {quickAccessItems.map((item) => (
                  <QuickAccessItem
                    key={item.id}
                    icon={getEntityIcon(item.type)}
                    label={item.name}
                    type={getEntityLabel(item.type)}
                    href={`${getEntityPath(item.type)}/${item.id}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-card border border-card-on-card rounded-lg p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-white-text">Recent Activity</h2>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-start gap-3 p-3">
                    <div className="w-8 h-8 bg-card-on-card animate-pulse rounded-lg"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-card-on-card animate-pulse rounded w-3/4"></div>
                      <div className="h-3 bg-card-on-card animate-pulse rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-light-text">No recent activity yet.</p>
                <p className="text-xs text-light-text mt-1">Start creating entities and moments to see activity here.</p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentActivity.map((item) => (
                  <ActivityItemComponent key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
