export type Media = {
  id: string
  type: string
  url: string
}

export type Question = {
  id: string
  text: string | null
  mediaId: string | null
  media: Media | null
}

export type Answer = {
  id: string
  text: string | null
  pos: number
}

export type KnowledgeCheckBlock = {
  id: string
  questionId: string | null
  feedback: string | null
  questions: Question[]
  answers: Answer[]
}

export type UiState = {
  selectedAnswerId: string | null
  submitted: boolean
  isCorrect: boolean | null
  correctAnswerId: string | null
}
