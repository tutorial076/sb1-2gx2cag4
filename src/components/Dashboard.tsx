import React, { useState, useEffect } from 'react'
import { Users, Download, CheckCircle, TrendingUp, Phone, Mail, FileText, LogOut, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase, Contact, ContactAnalytics } from '../lib/supabase'
import { toast } from 'react-hot-toast'

const Dashboard: React.FC = () => {
  const { user, profile, signOut } = useAuth()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [analytics, setAnalytics] = useState<ContactAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [showVcfLogin, setShowVcfLogin] = useState(false)
  const [showVerifiedContacts, setShowVerifiedContacts] = useState(false)
  const [vcfCredentials, setVcfCredentials] = useState({ email: '', password: '' })

  useEffect(() => {
    if (user) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    try {
      // Load contacts
      const { data: contactsData, error: contactsError } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

      if (contactsError) throw contactsError
      setContacts(contactsData || [])

      // Load analytics
      const { data: analyticsData, error: analyticsError } = await supabase
        .from('contact_analytics')
        .select('*')
        .eq('user_id', user?.id)
        .single()

      if (analyticsError && analyticsError.code !== 'PGRST116') throw analyticsError
      setAnalytics(analyticsData)

    } catch (error) {
      console.error('Error loading dashboard data:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const generateVCF = (contacts: Contact[]) => {
    let vcfContent = ''
    contacts.forEach(contact => {
      vcfContent += 'BEGIN:VCARD\n'
      vcfContent += 'VERSION:3.0\n'
      vcfContent += `FN:${contact.name}\n`
      vcfContent += `TEL:${contact.phone}\n`
      if (contact.email) vcfContent += `EMAIL:${contact.email}\n`
      if (contact.organization) vcfContent += `ORG:${contact.organization}\n`
      vcfContent += 'END:VCARD\n'
    })
    return vcfContent
  }

  const downloadVCF = () => {
    const vcfContent = generateVCF(contacts)
    const blob = new Blob([vcfContent], { type: 'text/vcard' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'mr-smile-contacts.vcf'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    // Update analytics
    updateAnalytics('vcf_downloads')
    toast.success('VCF file downloaded successfully!')
  }

  const handleVcfLogin = () => {
    if (vcfCredentials.email === 'vcf@gmail.com' && vcfCredentials.password === 'PASSWORD') {
      setShowVcfLogin(false)
      downloadVCF()
    } else {
      toast.error('Invalid credentials. Please use the correct VCF admin credentials.')
    }
  }

  const updateAnalytics = async (field: string) => {
    if (!analytics) return
    
    const updates = { ...analytics }
    updates[field as keyof ContactAnalytics] = (updates[field as keyof ContactAnalytics] as number) + 1
    updates.last_activity = new Date().toISOString()

    const { error } = await supabase
      .from('contact_analytics')
      .update(updates)
      .eq('user_id', user?.id)

    if (!error) {
      setAnalytics(updates)
    }
  }

  const verifiedContacts = contacts.filter(contact => contact.verified)

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading your dashboard...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <header className="bg-white/10 backdrop-blur-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mr-3">
                <span className="text-white font-bold text-lg">😊</span>
              </div>
              <div>
                <h1 className="text-white text-xl font-bold">MR SMILE VCF</h1>
                <p className="text-white/70 text-sm">Welcome, {profile?.full_name || 'User'}!</p>
              </div>
            </div>
            <button
              onClick={signOut}
              className="bg-red-500/20 text-white px-4 py-2 rounded-lg hover:bg-red-500/30 transition-colors flex items-center"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Message */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            Hello there {profile?.username}! 👋
          </h2>
          <p className="text-white/80">
            Welcome to MR SMILE MODDERS VCF Manager. Your account is growing nicely with {contacts.length} contacts and {verifiedContacts.length} verified!
          </p>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex items-center">
              <Users className="w-8 h-8 text-blue-400 mr-3" />
              <div>
                <p className="text-white/70 text-sm">Total Contacts</p>
                <p className="text-white text-2xl font-bold">{contacts.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex items-center">
              <CheckCircle className="w-8 h-8 text-green-400 mr-3" />
              <div>
                <p className="text-white/70 text-sm">Verified Contacts</p>
                <p className="text-white text-2xl font-bold">{verifiedContacts.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex items-center">
              <Download className="w-8 h-8 text-purple-400 mr-3" />
              <div>
                <p className="text-white/70 text-sm">VCF Downloads</p>
                <p className="text-white text-2xl font-bold">{analytics?.vcf_downloads || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
            <div className="flex items-center">
              <TrendingUp className="w-8 h-8 text-yellow-400 mr-3" />
              <div>
                <p className="text-white/70 text-sm">Account Growth</p>
                <p className="text-white text-2xl font-bold">+{Math.floor(contacts.length / 7 * 100)}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* VCF Information */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 mb-8">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <FileText className="w-6 h-6 mr-2" />
            What is VCF?
          </h3>
          <p className="text-white/80 leading-relaxed">
            VCF (Virtual Contact File) is a standard file format for electronic business cards. 
            It allows you to easily share contact information across different devices and platforms. 
            Our VCF manager helps you organize, verify, and export your contacts in this universal format, 
            making it simple to backup and share your contact database.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => setShowVcfLogin(true)}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold py-4 px-6 rounded-2xl hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105 flex items-center justify-center"
          >
            <Download className="w-5 h-5 mr-2" />
            Download VCF
          </button>

          <button
            onClick={() => setShowVerifiedContacts(true)}
            className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-semibold py-4 px-6 rounded-2xl hover:from-blue-600 hover:to-cyan-700 transition-all transform hover:scale-105 flex items-center justify-center"
          >
            <CheckCircle className="w-5 h-5 mr-2" />
            Check Verified Contacts
          </button>
        </div>

        {/* Recent Contacts */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Recent Contacts</h3>
            <button className="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 transition-colors flex items-center">
              <Plus className="w-4 h-4 mr-2" />
              Add Contact
            </button>
          </div>

          {contacts.length === 0 ? (
            <p className="text-white/70 text-center py-8">No contacts yet. Add your first contact to get started!</p>
          ) : (
            <div className="space-y-4">
              {contacts.slice(0, 5).map((contact) => (
                <div key={contact.id} className="bg-white/5 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center mr-3">
                      <span className="text-white font-semibold">{contact.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{contact.name}</p>
                      <p className="text-white/60 text-sm flex items-center">
                        <Phone className="w-3 h-3 mr-1" />
                        {contact.phone}
                        {contact.email && (
                          <>
                            <Mail className="w-3 h-3 ml-3 mr-1" />
                            {contact.email}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  {contact.verified && (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* VCF Login Modal */}
      {showVcfLogin && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-white mb-4">VCF Admin Access</h3>
            <p className="text-white/70 mb-6">Enter admin credentials to download VCF file</p>
            
            <div className="space-y-4">
              <input
                type="email"
                placeholder="Admin Email"
                value={vcfCredentials.email}
                onChange={(e) => setVcfCredentials({...vcfCredentials, email: e.target.value})}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
              <input
                type="password"
                placeholder="Admin Password"
                value={vcfCredentials.password}
                onChange={(e) => setVcfCredentials({...vcfCredentials, password: e.target.value})}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
            </div>

            <div className="flex space-x-4 mt-6">
              <button
                onClick={() => setShowVcfLogin(false)}
                className="flex-1 bg-gray-500/20 text-white py-3 rounded-xl hover:bg-gray-500/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleVcfLogin}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all"
              >
                Access VCF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verified Contacts Modal */}
      {showVerifiedContacts && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Verified Contacts ({verifiedContacts.length})</h3>
            
            {verifiedContacts.length === 0 ? (
              <p className="text-white/70 text-center py-8">No verified contacts yet.</p>
            ) : (
              <div className="space-y-4">
                {verifiedContacts.map((contact) => (
                  <div key={contact.id} className="bg-white/5 rounded-xl p-4 flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full flex items-center justify-center mr-3">
                      <CheckCircle className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-medium">{contact.name}</p>
                      <p className="text-white/60 text-sm">{contact.phone}</p>
                      {contact.email && <p className="text-white/60 text-sm">{contact.email}</p>}
                      {contact.organization && <p className="text-white/60 text-sm">{contact.organization}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowVerifiedContacts(false)}
              className="w-full mt-6 bg-gray-500/20 text-white py-3 rounded-xl hover:bg-gray-500/30 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white/5 backdrop-blur-lg border-t border-white/10 py-4 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-white/70">© Mr Smile modders</p>
          <p className="text-white/50 text-sm mt-1">Developed by Mr smile</p>
        </div>
      </footer>
    </div>
  )
}

export default Dashboard