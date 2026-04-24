import type { KnowledgeCheckBlock, UiState } from './types'

const baseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001'

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText)
  }
  return res.json() as Promise<T>
}

export async function fetchKnowledgeCheckBlocks(): Promise<
  KnowledgeCheckBlock[]
> {
  const res = await fetch(`${baseUrl}/knowledge-check-blocks`)
  return parseJson(res)
}

export async function fetchUiState(blockId: string): Promise<UiState> {
  const res = await fetch(`${baseUrl}/knowledge-check-blocks/${blockId}/ui-state`)
  return parseJson(res)
}

export type UiStatePayload = Pick<UiState, 'selectedAnswerId' | 'submitted'>

export async function saveUiState(
  blockId: string,
  body: UiStatePayload,
): Promise<UiState> {
  const res = await fetch(
    `${baseUrl}/knowledge-check-blocks/${blockId}/ui-state`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  return parseJson(res)
}

/** Clears persisted attempt so the learner can answer again (REST-only). */
export async function resetKnowledgeCheckAttempt(
  blockId: string,
): Promise<UiState> {
  const res = await fetch(
    `${baseUrl}/knowledge-check-blocks/${blockId}/reset`,
    { method: 'POST' },
  )
  return parseJson(res)
}
