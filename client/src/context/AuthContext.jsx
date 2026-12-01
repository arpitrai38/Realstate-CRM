import { useCallback, useEffect, useState } from 'react'
import { authApi, getStoredTokens, setStoredTokens } from '../api/client.js'
import { AuthContext } from './useAuth.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [company, setCompany] = useState(null)
  const [permissions, setPermissions] = useState(null)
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
      })
      .catch(() => {
        if (!active) return
        setStoredTokens(null)
        setUser(null)
        setCompany(null)
        setPermissions(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password })
    setStoredTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    })
    setUser(data.user)
    setCompany(data.company)
    setPermissions(data.permissions)
    return data
  }, [])

  const logout = useCallback(async () => {
    const tokens = getStoredTokens()
    try {
      if (tokens?.accessToken) {
        await authApi.logout(tokens.refreshToken)
      }
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      setStoredTokens(null)
      setUser(null)
      setCompany(null)
      setPermissions(null)
    }
  }, [])

  const hasPermission = useCallback(
    (moduleName, action = 'view') => {
      if (!user) return false
      if (user.role === 'super_admin') return true
      return Boolean(permissions?.modules?.[moduleName]?.[action])
    },
    [user, permissions],
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        permissions,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
