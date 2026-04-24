import type { Knex } from 'knex'

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('knowledgeCheckBlockUiState', table => {
    table.uuid('knowledgeCheckBlockId').primary()
    table.uuid('selectedAnswerId').nullable()
    table.boolean('submitted').notNullable().defaultTo(false)
    table.boolean('isCorrect').nullable()
    table
      .foreign('knowledgeCheckBlockId')
      .references('knowledgeCheckBlocks.id')
      .onDelete('CASCADE')
    table.foreign('selectedAnswerId').references('answers.id').onDelete('SET NULL')
  })
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable('knowledgeCheckBlockUiState')
}
