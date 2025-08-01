import React, { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthForm from './components/AuthForm'
import Dashboard from './components/Dashboard'
import { Toaster } from 'react-hot-toast'

const AppContent: React.FC = () => {
  const { user, loading } = useAuth()
  const [showAuth, setShowAuth] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      setShowAuth(true)
    } else if (user) {
      setShowAuth(false)
    }
  }, [user, loading])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    )
  }

  if (showAuth) {
    return <AuthForm onAuthSuccess={() => setShowAuth(false)} />
  }

  return <Dashboard />
}

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <Toaster position="top-center" />
        <AppContent />
      </div>
    </AuthProvider>
  )
}

export default App