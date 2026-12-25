
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import {
  getCurrentUser,
  loginUser,
  logoutUser,
  updateCurrentUser,
} from '../services/auth'

import type {
  User,
  LoginData,
  UpdateProfileData,
} from '../services/auth'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (data: LoginData) => Promise<void>
  updateProfile: (data: UpdateProfileData) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('access_token')

      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()

        setUser(currentUser)
        localStorage.setItem('tinyquest-name', currentUser.name)
        localStorage.setItem('tinyquest-email', currentUser.email)
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('tinyquest-name')
        localStorage.removeItem('tinyquest-email')
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    void initializeAuth()
  }, [])

  const login = async (data: LoginData) => {
    try {
      await loginUser(data)

      const currentUser = await getCurrentUser()

      setUser(currentUser)
      localStorage.setItem('tinyquest-name', currentUser.name)
      localStorage.setItem('tinyquest-email', currentUser.email)
    } catch (error) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('tinyquest-name')
      localStorage.removeItem('tinyquest-email')
      setUser(null)

      throw error
    }
  }

  const updateProfile = async (
    data: UpdateProfileData,
  ): Promise<User> => {
    const updatedUser = await updateCurrentUser(data)

    setUser(updatedUser)
    localStorage.setItem('tinyquest-name', updatedUser.name)
    localStorage.setItem('tinyquest-email', updatedUser.email)

    return updatedUser
  }

  const logout = async (): Promise<void> => {
    try {
      await logoutUser()
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('tinyquest-name')
      localStorage.removeItem('tinyquest-email')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
