
import api from './api'

export interface LoginData {
  email: string
  password: string
}

export interface RegisterData {
  name: string
  email: string
  password: string
}

export interface UpdateProfileData {
  name: string
  email: string
}

export interface PasswordChangeData {
  current_password: string
  new_password: string
}

export interface User {
  id: string
  name: string
  email: string
  created_at: string
}

interface TokenResponse {
  access_token: string
  token_type: string
}

// Register user
export const registerUser = async (
  data: RegisterData,
): Promise<User> => {
  const response = await api.post<User>('/auth/register', data)
  return response.data
}

// Login user
export const loginUser = async (
  data: LoginData,
): Promise<TokenResponse> => {
  const response = await api.post<TokenResponse>('/auth/login', data)

  localStorage.setItem('access_token', response.data.access_token)

  return response.data
}

// Get current logged-in user
export const getCurrentUser = async (): Promise<User> => {
  const response = await api.get<User>('/auth/me')
  return response.data
}

// Update current user profile
export const updateCurrentUser = async (
  data: UpdateProfileData,
): Promise<User> => {
  const response = await api.patch<User>('/auth/me', data)
  return response.data
}

// Change current user password
export const changePassword = async (
  data: PasswordChangeData,
): Promise<{ message: string }> => {
  const response = await api.patch<{ message: string }>(
    '/auth/change-password',
    data,
  )

  return response.data
}

// Logout user
export const logoutUser = async (): Promise<void> => {
  try {
    await api.post('/auth/logout')
  } finally {
    localStorage.removeItem('access_token')
  }
}
