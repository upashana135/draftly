"use client"

import { createContext, useContext, useState, useEffect } from "react"
import { getStoredAuth, storeAuth, clearAuth, signInWithGoogle, signOut } from "@/lib/auth"

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for stored authentication on mount
    const storedAuth = getStoredAuth()
    if (storedAuth) {
      setUser(storedAuth.user)
    }
    setLoading(false)
  }, [])

  const login = async () => {
    try {
      setLoading(true)
      const authData = await signInWithGoogle()
      setUser(authData.user)
      storeAuth(authData)
      return authData
    } catch (error) {
      console.error("Login failed:", error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      await signOut()
      setUser(null)
      clearAuth()
    } catch (error) {
      console.error("Logout failed:", error)
    }
  }

  const value = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
