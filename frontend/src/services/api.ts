
import axios from 'axios'

import type {
  Challenge,
  ChallengeCreate,
} from '../types/challenge'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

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
