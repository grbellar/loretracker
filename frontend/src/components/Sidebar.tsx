import { Home, Workflow, Users, MapPin, Package, Building2, Plus, Network, User, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  onAddEntity?: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onLogout?: () => void;
}

const navigationItems = [
  { icon: Home, label: 'Dashboard', href: '/dashboard' },
  { icon: Workflow, label: 'Timeline', href: '/timeline' },
];

const entityItems = [
  { icon: Users, label: 'Characters', href: '/characters' },
  { icon: MapPin, label: 'Locations', href: '/locations' },
  { icon: Package, label: 'Items', href: '/items' },
  { icon: Building2, label: 'Organizations', href: '/organizations' },
];

export default function Sidebar({ isOpen = true, onClose, onAddEntity, isExpanded: controlledIsExpanded, onToggleExpand, onLogout }: SidebarProps) {
  const location = useLocation();
  const pathname = location.pathname;
  const [internalIsExpanded, setInternalIsExpanded] = useState(true);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [universeName, setUniverseName] = useState<string>('My');

  // Use controlled state if provided, otherwise use internal state
  const isExpanded = controlledIsExpanded !== undefined ? controlledIsExpanded : internalIsExpanded;
  const handleToggleExpand = onToggleExpand || (() => setInternalIsExpanded(!internalIsExpanded));

  const handleGraphViewClick = () => {
    setShowComingSoon(true);
    setTimeout(() => setShowComingSoon(false), 2000);
  };

  // Load universe name from localStorage
  useEffect(() => {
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

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 left-0 h-screen
        bg-background
        flex flex-col py-6 px-4 gap-6
        transition-all duration-300 z-50
        ${isExpanded ? 'w-64' : 'w-24'}
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo and Collapse Toggle */}
        <div className="flex items-center justify-between w-full">
          {isExpanded && (
            <span className="text-2xl font-semibold text-white-text">Lore Tracker</span>
          )}

          <button
            onClick={handleToggleExpand}
            className={`p-2 rounded-lg text-light-text hover:text-white-text hover:bg-card transition-colors flex-shrink-0 ${!isExpanded ? 'mx-auto' : ''}`}
            title={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>

        {/* Project Info */}
        <div className={`px-1 overflow-hidden transition-all duration-300 ${isExpanded ? 'opacity-100 max-h-24' : 'opacity-0 max-h-0'}`}>
          <h2 className="text-sm font-semibold text-white-text mb-1">{universeName} Universe</h2>
          <p className="text-xs text-light-text leading-relaxed">
            Your creative story universe
          </p>
        </div>

        {/* Top Navigation */}
        <div className="flex flex-col gap-2">
          {navigationItems.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              onClick={() => onClose && onClose()}
              className={`
                flex items-center rounded-xl transition-colors
                ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
                ${pathname === item.href
                  ? 'bg-card text-white-text border-2 border-accent'
                  : 'text-light-text hover:text-white-text hover:bg-card/50'
                }
              `}
              title={item.label}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {isExpanded && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          ))}
        </div>

        {/* Entities Section */}
        <nav className="flex flex-col gap-2 flex-1">
          {isExpanded && (
            <div className="text-xs text-light-text uppercase tracking-wider px-3 mb-1">
              Entities
            </div>
          )}

          {entityItems.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              onClick={() => onClose && onClose()}
              className={`
                flex items-center rounded-xl transition-colors
                ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
                ${pathname === item.href
                  ? 'bg-card text-white-text border-2 border-accent'
                  : 'text-light-text hover:text-white-text hover:bg-card/50'
                }
              `}
              title={item.label}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {isExpanded && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          ))}

          {/* Add button */}
          <button
            onClick={onAddEntity}
            className={`
              flex items-center rounded-xl text-light-text hover:text-white-text hover:bg-card/50 transition-colors border border-dashed border-foreground hover:border-light-text
              ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
            `}
            title="Create New"
          >
            <Plus className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="text-sm font-medium">Create New</span>}
          </button>
        </nav>

        {/* Bottom icons */}
        <div className="flex flex-col gap-2 relative">
          <button
            onClick={handleGraphViewClick}
            className={`
              flex items-center rounded-xl text-light-text hover:text-white-text hover:bg-card/50 transition-colors
              ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
            `}
            title="Graph View"
          >
            <Network className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="text-sm font-medium">Graph View</span>}
          </button>

          {/* Coming Soon Popup */}
          {showComingSoon && (
            <div className="absolute left-full ml-2 top-0 bg-card rounded-lg px-3 py-2 shadow-lg z-50 whitespace-nowrap animate-fade-in">
              <p className="text-sm text-white-text font-medium">Coming soon!</p>
            </div>
          )}
          <Link
            to="/profile"
            onClick={() => onClose && onClose()}
            className={`
              flex items-center rounded-xl transition-colors
              ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
              ${pathname === '/profile'
                ? 'bg-card text-white-text border-2 border-accent'
                : 'text-light-text hover:text-white-text hover:bg-card/50'
              }
            `}
            title="Profile"
          >
            <User className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="text-sm font-medium">Profile</span>}
          </Link>
          <button
            onClick={() => {
              onLogout && onLogout();
              onClose && onClose();
            }}
            className={`
              flex items-center rounded-xl text-light-text hover:text-white-text hover:bg-red-500/10 hover:border-red-500/50 border border-transparent transition-colors
              ${isExpanded ? 'gap-3 p-3' : 'p-3 justify-center'}
            `}
            title="Logout"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {isExpanded && <span className="text-sm font-medium">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
