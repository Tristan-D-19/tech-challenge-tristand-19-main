import express, { type Request, type Response } from 'express'
import morgan from 'morgan'

import knex from './knex.ts'
import {
  listDecoratedKnowledgeCheckBlocks,
  toUiStatePublic,
  withCorrectAnswerId,
} from './knowledgeCheckService.ts'

const app = express()
const port = 5001

const uuidRe =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

app.use(morgan('dev'))
app.use(express.json())

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') {
    res.sendStatus(204)
    return
  }
  next()
})

const getKnowledgeCheckBlocks = async (_req: Request, res: Response) => {
  const blocks = await listDecoratedKnowledgeCheckBlocks(knex)
  res.json(blocks)
}

const getUiState = async (req: Request, res: Response) => {
  const { blockId } = req.params
  if (!uuidRe.test(blockId)) {
    res.status(400).json({ error: 'Invalid block id' })
    return
  }
  const block = await knex('knowledgeCheckBlocks').where({ id: blockId }).first()
  if (!block) {
    res.status(404).json({ error: 'Block not found' })
    return
  }
  const row = await knex('knowledgeCheckBlockUiState')
    .where({ knowledgeCheckBlockId: blockId })
    .first()
  res.json(await withCorrectAnswerId(knex, blockId, toUiStatePublic(row)))
}

type PutUiBody = {
  selectedAnswerId?: string | null
  submitted?: boolean
}

const putUiState = async (req: Request, res: Response) => {
  const { blockId } = req.params
  if (!uuidRe.test(blockId)) {
    res.status(400).json({ error: 'Invalid block id' })
    return
  }
  const block = await knex('knowledgeCheckBlocks').where({ id: blockId }).first()
  if (!block) {
    res.status(404).json({ error: 'Block not found' })
    return
  }

  const body = req.body as PutUiBody
  const selectedAnswerId =
    body.selectedAnswerId === undefined ? null : body.selectedAnswerId
  const submitted = Boolean(body.submitted)

  if (selectedAnswerId !== null && !uuidRe.test(selectedAnswerId)) {
    res.status(400).json({ error: 'Invalid answer id' })
    return
  }

  const existing = await knex('knowledgeCheckBlockUiState')
    .where({ knowledgeCheckBlockId: blockId })
    .first()

  if (existing?.submitted) {
    res.json(await withCorrectAnswerId(knex, blockId, toUiStatePublic(existing)))
    return
  }

  if (submitted && !selectedAnswerId) {
    res.status(400).json({ error: 'selectedAnswerId is required when submitting' })
    return
  }

  if (selectedAnswerId) {
    const answer = await knex('answers')
      .where({ id: selectedAnswerId, knowledgeCheckBlockId: blockId })
      .first()
    if (!answer) {
      res.status(400).json({ error: 'Answer does not belong to this block' })
      return
    }
  }

  let isCorrect: boolean | null = null
  if (submitted && selectedAnswerId) {
    const answer = await knex('answers')
      .where({ id: selectedAnswerId, knowledgeCheckBlockId: blockId })
      .first()
    isCorrect = Boolean(answer?.isCorrect)
  }

  const row = {
    knowledgeCheckBlockId: blockId,
    selectedAnswerId,
    submitted,
    isCorrect: submitted ? isCorrect : null,
  }

  await knex('knowledgeCheckBlockUiState')
    .insert(row)
    .onConflict('knowledgeCheckBlockId')
    .merge({
      selectedAnswerId: row.selectedAnswerId,
      submitted: row.submitted,
      isCorrect: row.isCorrect,
    })

  const saved = await knex('knowledgeCheckBlockUiState')
    .where({ knowledgeCheckBlockId: blockId })
    .first()

  res.json(await withCorrectAnswerId(knex, blockId, toUiStatePublic(saved)))
}

const postResetUiState = async (req: Request, res: Response) => {
  const { blockId } = req.params
  if (!uuidRe.test(blockId)) {
    res.status(400).json({ error: 'Invalid block id' })
    return
  }
  const block = await knex('knowledgeCheckBlocks').where({ id: blockId }).first()
  if (!block) {
    res.status(404).json({ error: 'Block not found' })
    return
  }
  await knex('knowledgeCheckBlockUiState')
    .where({ knowledgeCheckBlockId: blockId })
    .del()
  res.json(await withCorrectAnswerId(knex, blockId, toUiStatePublic(undefined)))
}

app.get('/knowledge-check-blocks', getKnowledgeCheckBlocks)
app.get('/knowledge-check-blocks/:blockId/ui-state', getUiState)
app.put('/knowledge-check-blocks/:blockId/ui-state', putUiState)
app.post('/knowledge-check-blocks/:blockId/reset', postResetUiState)

app.listen(port, () => console.log(`Listening on port ${port}`))
