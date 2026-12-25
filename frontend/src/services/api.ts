
import axios, {
  type InternalAxiosRequestConfig,
} from 'axios'

import type {
  Challenge,
  ChallengeCreate,
} from '../types/challenge'

const API_URL = 'http://127.0.0.1:8000'
const CSRF_COOKIE_NAME = 'tinyquest_csrf_token'

interface TokenResponse {
  access_token: string
  token_type: string
}

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Read the CSRF token from the browser cookie
const getCsrfToken = (): string | null => {
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(`${CSRF_COOKIE_NAME}=`))

  if (!cookie) {
    return null
  }

  return decodeURIComponent(
    cookie.substring(CSRF_COOKIE_NAME.length + 1),
  )
}

// Attach access token and CSRF token where required
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  const requestUrl = config.url || ''

  const requiresCsrfToken =
    requestUrl.includes('/auth/refresh') ||
    requestUrl.includes('/auth/logout')

  if (requiresCsrfToken) {
    const csrfToken = getCsrfToken()

    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken
    }
  }

  return config
})

// Prevent multiple refresh requests at the same time
let refreshPromise: Promise<string> | null = null

// Automatically refresh expired access tokens
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest =
      error.config as RetriableRequestConfig | undefined

    if (
      error.response?.status !== 401 ||
      !originalRequest
    ) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url || ''

    // Never attempt refresh for authentication endpoints
    const isAuthRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/logout') ||
      requestUrl.includes('/auth/forgot-password') ||
      requestUrl.includes('/auth/reset-password')

    if (isAuthRequest || originalRequest._retry) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      if (!refreshPromise) {
        refreshPromise = api
          .post<TokenResponse>('/auth/refresh')
          .then((response) => {
            const newToken = response.data.access_token

            localStorage.setItem('access_token', newToken)

            return newToken
          })
          .finally(() => {
            refreshPromise = null
          })
      }

      const newToken = await refreshPromise

      originalRequest.headers.Authorization =
        `Bearer ${newToken}`

      return api(originalRequest)

    } catch (refreshError) {
      localStorage.removeItem('access_token')

      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }

      return Promise.reject(refreshError)
    }
  },
)

// GET all challenges
export const getChallenges = async (): Promise<Challenge[]> => {
  const response = await api.get<Challenge[]>('/challenges')
  return response.data
}

// GET one challenge by ID
export const getChallenge = async (id: string): Promise<Challenge> => {
  const response = await api.get<Challenge>(`/challenges/${id}`)
  return response.data
}

// CREATE challenge
export const createChallenge = async (
  challenge: ChallengeCreate,
): Promise<Challenge> => {
  const response = await api.post('/challenges', challenge)
  return response.data.challenge
}

// UPDATE challenge
export const updateChallenge = async (
  id: string,
  challenge: ChallengeCreate,
): Promise<Challenge> => {
  const response = await api.put(`/challenges/${id}`, challenge)
  return response.data.challenge
}

// DELETE challenge
export const deleteChallenge = async (
  id: string,
): Promise<void> => {
  await api.delete(`/challenges/${id}`)
}

export default api
