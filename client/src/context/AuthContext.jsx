import { useCallback, useEffect, useState } from 'react'
import {
  authApi,
  getBackupSuperAdminTokens,
  getStoredTokens,
  setBackupSuperAdminTokens,
  setStoredTokens,
  superAdminApi,
} from '../api/client.js'
import { AuthContext } from './useAuth.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [company, setCompany] = useState(null)
  const [permissions, setPermissions] = useState(null)
  const [impersonatingFrom, setImpersonatingFrom] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredTokens()?.accessToken))

  useEffect(() => {
    const tokens = getStoredTokens()
    if (!tokens?.accessToken) {
      return
    }

    let active = true
    authApi
      .me()
      .then((data) => {
        if (!active) return
        setUser(data.user)
        setCompany(data.company)
        setPermissions(data.permissions)
        if (data.impersonatedBy || getBackupSuperAdminTokens()) {
          setImpersonatingFrom({ id: data.impersonatedBy || 'super_admin' })
        }
      })
      .catch(() => {
        if (!active) return
        setStoredTokens(null)
        setBackupSuperAdminTokens(null)
        setUser(null)
        setCompany(null)
        setPermissions(null)
        setImpersonatingFrom(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const activateSession = useCallback((data) => {
    setStoredTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || null,
    })
    setUser(data.user)
    setCompany(data.company)
    setPermissions(data.permissions)
  }, [])

  const login = useCallback(
    async (email, password) => {
      setBackupSuperAdminTokens(null)
      setImpersonatingFrom(null)
      const data = await authApi.login({ email, password })
      activateSession(data)
      return data
    },
    [activateSession],
  )

  const enterCompanyWorkspace = useCallback(
    async (companyId) => {
      const currentTokens = getStoredTokens()
      if (currentTokens?.accessToken && !getBackupSuperAdminTokens()) {
        setBackupSuperAdminTokens(currentTokens)
      }
      const data = await superAdminApi.impersonateCompany(companyId)
      activateSession(data)
      setImpersonatingFrom(data.impersonatedBy || { name: 'Super Admin' })
      return data
    },
    [activateSession],
  )

  const exitCompanyWorkspace = useCallback(async () => {
    const backup = getBackupSuperAdminTokens()
    setBackupSuperAdminTokens(null)
    setImpersonatingFrom(null)

    if (!backup?.accessToken) {
      setStoredTokens(null)
      setUser(null)
      setCompany(null)
      setPermissions(null)
      return null
    }

    setStoredTokens(backup)
    const meData = await authApi.me()
    setUser(meData.user)
    setCompany(meData.company)
    setPermissions(meData.permissions)
    return meData
  }, [])

  const logout = useCallback(async () => {
    const tokens = getStoredTokens()
    try {
      if (tokens?.accessToken && !impersonatingFrom) {
        await authApi.logout(tokens.refreshToken)
      }
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      setStoredTokens(null)
      setBackupSuperAdminTokens(null)
      setImpersonatingFrom(null)
      setUser(null)
      setCompany(null)
      setPermissions(null)
    }
  }, [impersonatingFrom])

  const hasPermission = useCallback(
    (moduleName, action = 'view') => {
      if (!user) return false
      if (user.role === 'super_admin') return true
      return Boolean(permissions?.modules?.[moduleName]?.[action])
    },
    [user, permissions],
  )

  const refreshMe = useCallback(async () => {
    const meData = await authApi.me()
    setUser(meData.user)
    setCompany(meData.company)
    setPermissions(meData.permissions)
    return meData
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        permissions,
        loading,
        isAuthenticated: Boolean(user),
        isImpersonating: Boolean(impersonatingFrom),
        impersonatingFrom,
        login,
        activateSession,
        enterCompanyWorkspace,
        exitCompanyWorkspace,
        logout,
        hasPermission,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
