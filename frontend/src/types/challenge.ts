
export interface Challenge {
  id: string
  title: string
  description: string | null
  duration: number
  progress: number
}

export interface ChallengeCreate {
  title: string
  description: string | null
  duration: number
  progress: number
}
