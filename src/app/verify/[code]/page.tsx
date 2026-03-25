'use client'

import { useState, useEffect, Suspense } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

// Icons
const Icons = {
  Verify: () => <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  Warning: () => <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  Spinner: () => <svg className="w-8 h-8 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>,
  User: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  Lock: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
  Check: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
  X: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  Building: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
  Calendar: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  AcademicCap: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /></svg>,
  Hash: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h16M6 13h16" /></svg>,
}

// Login Form Component
function LoginForm({ returnUrl, onSuccess }: { returnUrl: string; onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      if (res.ok) {
        onSuccess()
      } else {
        const data = await res.json()
        setError(data.error || 'Erreur de connexion')
      }
    } catch {
      setError('Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Icons.Lock />
            </div>
            <div>
              <h1 className="text-xl font-bold">Authentification Requise</h1>
              <p className="text-blue-100 text-sm">DiplomaSecure Pro</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800 text-sm">
              <strong>Connexion requise</strong> - Pour des raisons de securite, vous devez etre authentifie pour verifier ce diplome.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Adresse email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="votre@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Icons.Spinner />
                Connexion en cours...
              </>
            ) : (
              <>
                <Icons.Lock />
                Se connecter pour verifier
              </>
            )}
          </button>

          <div className="text-center">
            <Link href="/" className="text-blue-600 hover:text-blue-800 text-sm">
              Retour a l&apos;accueil
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

// Verification Result Component
function VerificationResult({ diploma, verified, message }: {
  diploma: any;
  verified: boolean;
  message: string;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/10 mb-4">
            {verified ? (
              <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center text-white">
                <Icons.Check />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white">
                <Icons.X />
              </div>
            )}
          </div>
          <h1 className={`text-3xl font-bold ${verified ? 'text-green-400' : 'text-red-400'}`}>
            {verified ? 'Diplome Authentifie' : 'Diplome Non Valide'}
          </h1>
          <p className="text-blue-200 mt-2">{message}</p>
        </div>

        {/* Diploma Details Card */}
        {diploma && (
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Status Banner */}
            <div className={`${verified ? 'bg-green-500' : 'bg-red-500'} text-white px-6 py-4`}>
              <div className="flex items-center gap-3">
                {verified ? <Icons.Check /> : <Icons.Warning />}
                <div>
                  <p className="font-semibold">Statut: {verified ? 'VERIFIE ET AUTHENTIQUE' : 'NON VALIDE'}</p>
                  <p className="text-sm opacity-90">Verification effectuee le {new Date().toLocaleDateString('fr-FR')} a {new Date().toLocaleTimeString('fr-FR')}</p>
                </div>
              </div>
            </div>

            {/* Student Info */}
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Icons.User />
                Informations de l&apos;etudiant
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Matricule</p>
                  <p className="font-mono font-semibold text-gray-900">{diploma.studentMatricule}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Nom complet</p>
                  <p className="font-semibold text-gray-900">{diploma.studentName}</p>
                </div>
                {diploma.dateOfBirth && (
                  <div>
                    <p className="text-sm text-gray-500">Date de naissance</p>
                    <p className="text-gray-900">{new Date(diploma.dateOfBirth).toLocaleDateString('fr-FR')}</p>
                  </div>
                )}
                {diploma.placeOfBirth && (
                  <div>
                    <p className="text-sm text-gray-500">Lieu de naissance</p>
                    <p className="text-gray-900">{diploma.placeOfBirth}</p>
                  </div>
                )}
                {diploma.nationality && (
                  <div>
                    <p className="text-sm text-gray-500">Nationalite</p>
                    <p className="text-gray-900">{diploma.nationality}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Diploma Info */}
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Icons.AcademicCap />
                Informations du diplome
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Type de diplome</p>
                  <p className="font-semibold text-gray-900">{diploma.degreeType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Filiere</p>
                  <p className="text-gray-900">{diploma.fieldOfStudy}</p>
                </div>
                {diploma.specialization && (
                  <div>
                    <p className="text-sm text-gray-500">Specialisation</p>
                    <p className="text-gray-900">{diploma.specialization}</p>
                  </div>
                )}
                {diploma.mention && (
                  <div>
                    <p className="text-sm text-gray-500">Mention</p>
                    <p className="font-semibold text-green-700">{diploma.mention}</p>
                  </div>
                )}
                {diploma.graduationDate && (
                  <div>
                    <p className="text-sm text-gray-500">Date de graduation</p>
                    <p className="text-gray-900">{new Date(diploma.graduationDate).toLocaleDateString('fr-FR')}</p>
                  </div>
                )}
                {diploma.average && (
                  <div>
                    <p className="text-sm text-gray-500">Moyenne</p>
                    <p className="text-gray-900">{diploma.average}/20</p>
                  </div>
                )}
              </div>
            </div>

            {/* Institution Info */}
            {diploma.institution && (
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Icons.Building />
                  Etablissement
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Nom</p>
                    <p className="font-semibold text-gray-900">{diploma.institution.name}</p>
                  </div>
                  {diploma.institution.city && (
                    <div>
                      <p className="text-sm text-gray-500">Ville</p>
                      <p className="text-gray-900">{diploma.institution.city}</p>
                    </div>
                  )}
                  {diploma.institution.legalStatus && (
                    <div>
                      <p className="text-sm text-gray-500">Statut</p>
                      <p className="text-gray-900">{diploma.institution.legalStatus === 'PUBLIC' ? 'Public' : 'Prive'}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Security Info */}
            <div className="p-6 bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Icons.Hash />
                Informations de securite
              </h2>
              <div className="space-y-3">
                {diploma.verificationCode && (
                  <div className="flex items-center justify-between bg-white p-3 rounded-lg border">
                    <span className="text-sm text-gray-500">Code de verification</span>
                    <span className="font-mono font-medium text-blue-800">{diploma.verificationCode}</span>
                  </div>
                )}
                {diploma.sealHash && (
                  <div className="flex items-center justify-between bg-white p-3 rounded-lg border">
                    <span className="text-sm text-gray-500">Hash de securite</span>
                    <span className="font-mono text-xs text-gray-600">{diploma.sealHash.substring(0, 32)}...</span>
                  </div>
                )}
                {diploma.sealedAt && (
                  <div className="flex items-center justify-between bg-white p-3 rounded-lg border">
                    <span className="text-sm text-gray-500">Date de scellement</span>
                    <span className="text-gray-900">{new Date(diploma.sealedAt).toLocaleString('fr-FR')}</span>
                  </div>
                )}
                <div className="flex items-center justify-between bg-white p-3 rounded-lg border">
                  <span className="text-sm text-gray-500">Signatures</span>
                  <span className="text-gray-900">{diploma.signatureCount || 0} / {diploma.requiredSignatures || 2}</span>
                </div>
              </div>
            </div>

            {/* Signatures */}
            {diploma.signatures && diploma.signatures.length > 0 && (
              <div className="p-6 border-t">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Signataires</h2>
                <div className="space-y-2">
                  {diploma.signatures.map((sig: any, index: number) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{sig.signatoryName}</p>
                        <p className="text-sm text-gray-500">{sig.signatoryTitle}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1 text-green-600">
                          <Icons.Check />
                          <span className="text-sm">Signe</span>
                        </div>
                        <p className="text-xs text-gray-400">{new Date(sig.signedAt).toLocaleDateString('fr-FR')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-8">
          <Link href="/" className="inline-flex items-center gap-2 bg-white/10 text-white px-6 py-3 rounded-lg hover:bg-white/20 transition-colors">
            <Icons.Building />
            Retour au tableau de bord
          </Link>
        </div>
      </div>
    </div>
  )
}

// Main Verify Page Component
function VerifyPageContent() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [result, setResult] = useState<{
    verified: boolean
    diploma?: any
    message?: string
    error?: string
  } | null>(null)

  // Get code from URL
  const code = params.code as string || ''

  // Check authentication and verify diploma
  useEffect(() => {
    const checkAuthAndVerify = async () => {
      try {
        // Check if user is authenticated
        const authRes = await fetch('/api/auth/me')
        
        if (!authRes.ok) {
          // Not authenticated - show login form
          setIsAuthenticated(false)
          setLoading(false)
          return
        }

        // User is authenticated
        setIsAuthenticated(true)

        // Now verify the diploma
        if (code && code.length >= 4) {
          setVerifying(true)
          try {
            const verifyRes = await fetch(`/api/verify/${code}`)
            const data = await verifyRes.json()
            setResult(data)
          } catch (err) {
            setResult({
              verified: false,
              error: 'Erreur lors de la verification',
              message: 'Impossible de verifier ce diplome. Veuillez reessayer.'
            })
          } finally {
            setVerifying(false)
          }
        }
      } catch {
        setIsAuthenticated(false)
      } finally {
        setLoading(false)
      }
    }

    checkAuthAndVerify()
  }, [code])

  // Handle successful login
  const handleLoginSuccess = () => {
    setIsAuthenticated(true)
    setLoading(true)
    // Refresh to verify diploma
    window.location.reload()
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center">
        <div className="text-center text-white">
          <Icons.Spinner />
          <p className="mt-4">Chargement...</p>
        </div>
      </div>
    )
  }

  // Not authenticated - show login form
  if (!isAuthenticated) {
    return (
      <LoginForm 
        returnUrl={`/verify/${code}`}
        onSuccess={handleLoginSuccess}
      />
    )
  }

  // Verifying diploma
  if (verifying) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center">
        <div className="text-center text-white">
          <Icons.Spinner />
          <p className="mt-4">Verification du diplome en cours...</p>
        </div>
      </div>
    )
  }

  // Show result
  if (result) {
    return (
      <VerificationResult
        diploma={result.diploma}
        verified={result.verified}
        message={result.message || result.error || ''}
      />
    )
  }

  // No code provided
  if (!code || code.length < 4) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Icons.Warning />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Code Invalide</h1>
          <p className="text-gray-600 mb-6">Le code de verification fourni est invalide ou incomplet.</p>
          <Link href="/" className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
            Retour a l&apos;accueil
          </Link>
        </div>
      </div>
    )
  }

  // Default: redirect to main app
  router.push('/')
  return null
}

// Main export with Suspense boundary
export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center">
        <div className="text-center text-white">
          <Icons.Spinner />
          <p className="mt-4">Chargement...</p>
        </div>
      </div>
    }>
      <VerifyPageContent />
    </Suspense>
  )
}
