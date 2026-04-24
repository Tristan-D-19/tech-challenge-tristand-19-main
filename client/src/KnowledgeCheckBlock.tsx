import { useCallback, useEffect, useState } from 'react'

import {
  fetchKnowledgeCheckBlocks,
  fetchUiState,
  resetKnowledgeCheckAttempt,
  saveUiState,
  type UiStatePayload,
} from './api'
import type { KnowledgeCheckBlock, UiState } from './types'
import './KnowledgeCheckBlock.css'

const defaultUi: UiState = {
  selectedAnswerId: null,
  submitted: false,
  isCorrect: null,
  correctAnswerId: null,
}

function ChoiceGlyph({
  answerId,
  ui,
}: {
  answerId: string
  ui: UiState
}) {
  const submitted = ui.submitted && ui.correctAnswerId != null
  if (!submitted) {
    const selected = ui.selectedAnswerId === answerId
    return (
      <span
        className={
          'kc__glyph kc__glyph--pending' +
          (selected ? ' kc__glyph--pending-selected' : '')
        }
        aria-hidden
      />
    )
  }
  const isCorrect = answerId === ui.correctAnswerId
  return (
    <span
      className={'kc__glyph' + (isCorrect ? ' kc__glyph--check' : ' kc__glyph--x')}
      aria-hidden
    >
      {isCorrect ? '✓' : '×'}
    </span>
  )
}

export function KnowledgeCheckBlock() {
  const [block, setBlock] = useState<KnowledgeCheckBlock | null>(null)
  const [ui, setUi] = useState<UiState>(defaultUi)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const blocks = await fetchKnowledgeCheckBlocks()
        const first = blocks[0]
        if (!first) {
          if (!cancelled) setError('No knowledge check block returned from the API.')
          return
        }
        const state = await fetchUiState(first.id)
        if (cancelled) return
        setBlock(first)
        setUi({
          ...state,
          correctAnswerId: state.correctAnswerId ?? null,
        })
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load the block.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback(
    async (next: UiStatePayload) => {
      if (!block) return
      setSaving(true)
      setError(null)
      try {
        const saved = await saveUiState(block.id, next)
        setUi({
          ...saved,
          correctAnswerId: saved.correctAnswerId ?? null,
        })
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save your progress.')
      } finally {
        setSaving(false)
      }
    },
    [block],
  )

  const onSelect = (answerId: string) => {
    if (ui.submitted) return
    void persist({ selectedAnswerId: answerId, submitted: false })
  }

  const onSubmit = () => {
    if (!ui.selectedAnswerId || ui.submitted) return
    void persist({ selectedAnswerId: ui.selectedAnswerId, submitted: true })
  }

  const onTryAgain = useCallback(async () => {
    if (!block || !ui.submitted) return
    setSaving(true)
    setError(null)
    try {
      const state = await resetKnowledgeCheckAttempt(block.id)
      setUi({
        ...state,
        correctAnswerId: state.correctAnswerId ?? null,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reset the question.')
    } finally {
      setSaving(false)
    }
  }, [block, ui.submitted])

  if (loading) {
    return (
      <div className="kc">
        <p className="kc__status" role="status">
          Loading knowledge check…
        </p>
      </div>
    )
  }

  if (error && !block) {
    return (
      <div className="kc">
        <p className="kc__status kc__status--error" role="alert">
          {error}
        </p>
      </div>
    )
  }

  if (!block) return null

  const question = block.questions[0]
  const media = question?.media ?? null
  const sortedAnswers = [...block.answers].sort((a, b) => a.pos - b.pos)

  const reveal =
    ui.submitted && ui.isCorrect !== null && ui.correctAnswerId != null

  return (
    <div className="kc">
      <h2 className="kc__title">Knowledge Check Block</h2>

      <div className="kc__card">
        <div className="kc__inner">
          {media?.url ? (
            <figure className="kc__media">
              <img
                src={media.url}
                alt={question?.text ? `Illustration for: ${question.text}` : ''}
              />
            </figure>
          ) : null}

          <div className="kc__body">
            <p className="kc__question">
              {question?.text ?? 'Question'}
            </p>

            <fieldset className="kc__choices">
              <legend className="visually-hidden">Answer choices</legend>
              {sortedAnswers.map(answer => {
                const selected = ui.selectedAnswerId === answer.id
                const isCorrectAnswer = reveal && answer.id === ui.correctAnswerId
                const isWrongPick =
                  reveal &&
                  selected &&
                  ui.correctAnswerId != null &&
                  answer.id !== ui.correctAnswerId

                return (
                  <label
                    key={answer.id}
                    className={
                      'kc__choice' +
                      (reveal ? ' kc__choice--locked' : '') +
                      (!reveal && selected ? ' kc__choice--selected' : '') +
                      (isCorrectAnswer ? ' kc__choice--reveal-correct' : '') +
                      (isWrongPick ? ' kc__choice--reveal-wrong' : '')
                    }
                  >
                    <ChoiceGlyph answerId={answer.id} ui={ui} />
                    <input
                      className="kc__choice-input"
                      type="radio"
                      name="kc-answer"
                      value={answer.id}
                      checked={selected}
                      disabled={ui.submitted || saving}
                      onChange={() => onSelect(answer.id)}
                    />
                    <span className="kc__choice-label">{answer.text}</span>
                  </label>
                )
              })}
            </fieldset>

            <div className="kc__actions">
              <button
                type="button"
                className="kc__submit"
                disabled={saving || ui.submitted || !ui.selectedAnswerId}
                onClick={onSubmit}
              >
                Submit
              </button>
              {saving ? (
                <p className="kc__hint" aria-live="polite">
                  Saving…
                </p>
              ) : null}
            </div>
          </div>

          {reveal ? (
            <div
              className={
                'kc__feedback' +
                (ui.isCorrect ? '' : ' kc__feedback--incorrect')
              }
              role="status"
            >
              <div className="kc__feedback-head">
                <span className="kc__feedback-icon" aria-hidden>
                  {ui.isCorrect ? '✓' : '×'}
                </span>
                <p className="kc__feedback-title">
                  {ui.isCorrect ? 'Correct' : 'Incorrect'}
                </p>
              </div>
              {block.feedback ? (
                <p className="kc__feedback-body">{block.feedback}</p>
              ) : null}
              <div className="kc__feedback-footer">
                <button
                  type="button"
                  className="kc__try-again"
                  disabled={saving}
                  onClick={() => void onTryAgain()}
                >
                  <span className="kc__try-again-icon" aria-hidden>
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M23 4v6h-6" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                  </span>
                  Try again
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="kc__status kc__status--error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
