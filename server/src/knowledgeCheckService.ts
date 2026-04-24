import type { Knex } from 'knex'

export type MediaRow = {
  id: string
  type: string
  url: string
}

export type QuestionRow = {
  id: string
  text: string | null
  mediaId: string | null
}

export type AnswerPublic = {
  id: string
  text: string | null
  pos: number
}

export type QuestionPublic = QuestionRow & { media: MediaRow | null }

export type KnowledgeCheckBlockPublic = {
  id: string
  questionId: string | null
  feedback: string | null
  questions: QuestionPublic[]
  answers: AnswerPublic[]
}

export async function listDecoratedKnowledgeCheckBlocks(
  knex: Knex,
): Promise<KnowledgeCheckBlockPublic[]> {
  const blocks = await knex('knowledgeCheckBlocks').select('*')
  if (blocks.length === 0) return []

  const questionIds = [
    ...new Set(
      blocks
        .map(b => b.questionId as string | null)
        .filter((id): id is string => Boolean(id)),
    ),
  ]
  const questions = questionIds.length
    ? await knex('questions').whereIn('id', questionIds)
    : []
  const mediaIds = [
    ...new Set(
      questions
        .map(q => q.mediaId as string | null)
        .filter((id): id is string => Boolean(id)),
    ),
  ]
  const mediaRows = mediaIds.length
    ? await knex('media').whereIn('id', mediaIds)
    : []
  const mediaById = new Map(mediaRows.map((m: MediaRow) => [m.id, m]))

  const blockIds = blocks.map(b => b.id as string)
  const answers = await knex('answers')
    .whereIn('knowledgeCheckBlockId', blockIds)
    .orderBy('pos', 'asc')

  const answersByBlock = new Map<string, AnswerPublic[]>()
  for (const a of answers) {
    const bid = a.knowledgeCheckBlockId as string
    const list = answersByBlock.get(bid) ?? []
    list.push({
      id: a.id as string,
      text: a.text as string | null,
      pos: a.pos as number,
    })
    answersByBlock.set(bid, list)
  }

  const questionById = new Map(
    questions.map((q: QuestionRow) => [
      q.id,
      {
        ...q,
        media: q.mediaId ? (mediaById.get(q.mediaId) ?? null) : null,
      } satisfies QuestionPublic,
    ]),
  )

  return blocks.map(block => {
    const q =
      block.questionId != null
        ? questionById.get(block.questionId as string)
        : undefined
    return {
      id: block.id as string,
      questionId: block.questionId as string | null,
      feedback: block.feedback as string | null,
      questions: q ? [q] : [],
      answers: answersByBlock.get(block.id as string) ?? [],
    }
  })
}

export type UiStateRow = {
  knowledgeCheckBlockId: string
  selectedAnswerId: string | null
  submitted: boolean
  isCorrect: boolean | null
}

export type UiStatePublic = {
  selectedAnswerId: string | null
  submitted: boolean
  isCorrect: boolean | null
  /** Present only after submit so the client can show Rise-style check/X marks without exposing correctness before. */
  correctAnswerId: string | null
}

export function toUiStatePublic(row: UiStateRow | undefined): UiStatePublic {
  if (!row) {
    return {
      selectedAnswerId: null,
      submitted: false,
      isCorrect: null,
      correctAnswerId: null,
    }
  }
  return {
    selectedAnswerId: row.selectedAnswerId,
    submitted: row.submitted,
    isCorrect: row.isCorrect,
    correctAnswerId: null,
  }
}

export async function withCorrectAnswerId(
  knex: Knex,
  blockId: string,
  base: UiStatePublic,
): Promise<UiStatePublic> {
  if (!base.submitted) {
    return { ...base, correctAnswerId: null }
  }
  const correct = await knex('answers')
    .where({ knowledgeCheckBlockId: blockId, isCorrect: true })
    .first()
  return {
    ...base,
    correctAnswerId: correct?.id != null ? String(correct.id) : null,
  }
}
