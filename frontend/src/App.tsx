import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Menu } from 'lucide-react'
import Sidebar from './components/Sidebar'
import NewEntityModal from './components/NewEntityModal'
import Toast from './components/Toast'
import Entity from './pages/Entity'
import EntityDetail from './pages/EntityDetail'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Profile from './pages/Profile'

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false) // Default to closed on mobile
  const [showNewEntityModal, setShowNewEntityModal] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const location = useLocation()
  const navigate = useNavigate()

  // Don't show sidebar on auth pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup'

  const handleEntityCreated = (entityType: string, entityName: string) => {
    // Show success toast
    setToast({
      message: `${entityType} "${entityName}" created successfully!`,
      type: 'success'
    })

    // Refresh the current page after a short delay
    setTimeout(() => {
      window.location.reload()
    }, 800)
  }

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })

      if (response.ok) {
        // Show success toast
        setToast({
          message: 'You have been logged out.',
          type: 'success'
        })

        // Redirect to login after a short delay
        setTimeout(() => {
          navigate('/login')
        }, 800)
      } else {
        setToast({
          message: 'Failed to logout. Please try again.',
          type: 'error'
        })
      }
    } catch (err) {
      console.error('Logout error:', err)
      setToast({
        message: 'An error occurred during logout.',
        type: 'error'
      })
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile Header - Only show on non-auth pages */}
      {!isAuthPage && (
        <header className="lg:hidden fixed top-0 left-0 right-0 bg-background border-b border-card-on-card z-40 px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-lg text-light-text hover:text-white-text hover:bg-card transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="text-lg font-semibold text-white-text">Lore Tracker</span>
          <div className="w-10"></div> {/* Spacer for centering */}
        </header>
      )}

      {!isAuthPage && (
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onAddEntity={() => {
            setShowNewEntityModal(true);
            setIsSidebarOpen(false); // Close sidebar when opening modal on mobile
          }}
          onLogout={handleLogout}
        />
      )}

      <Routes>
        <Route path="/" element={<Navigate to="/characters" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/dashboard" element={<div className="flex-1 p-4 sm:p-8 text-white-text pt-[73px] lg:pt-8">Dashboard - Coming Soon</div>} />
        <Route path="/timeline" element={<div className="flex-1 p-4 sm:p-8 text-white-text pt-[73px] lg:pt-8">Timeline - Coming Soon</div>} />
        <Route path="/characters" element={<Entity />} />
        <Route path="/characters/:id" element={<EntityDetail />} />
        <Route path="/locations" element={<Entity />} />
        <Route path="/locations/:id" element={<EntityDetail />} />
        <Route path="/items" element={<Entity />} />
        <Route path="/items/:id" element={<EntityDetail />} />
        <Route path="/organizations" element={<Entity />} />
        <Route path="/organizations/:id" element={<EntityDetail />} />
      </Routes>

      {/* New Entity Modal */}
      <NewEntityModal
        isOpen={showNewEntityModal}
        onClose={() => setShowNewEntityModal(false)}
        onSuccess={handleEntityCreated}
      />

      {/* Toast Notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  )
}

export default App
