export interface WordEvaluation {
  wordIndex: number
  word: string
  transcribedWord: string
  accuracy: number
  status: 'green' | 'yellow' | 'red'
  color: string
  feedback: string
  tajweedRule: string
  makhrajDetail: string
}
