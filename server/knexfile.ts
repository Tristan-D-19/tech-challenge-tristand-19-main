import 'dotenv/config'

const defaultLocalUrl = 'postgres://postgres@127.0.0.1:7482/postgres'

export default {
  client: 'pg',
  connection: process.env.DATABASE_URL ?? defaultLocalUrl,
  useNullAsDefault: true,
  migrations: {
    tableName: 'knex_migrations',
  },
}
