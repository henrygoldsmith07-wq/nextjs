import { getDb } from '../../../prisma/db'
import { createUsersHandler } from './handler.ts'

export const GET = createUsersHandler(async () =>
  getDb()
    .orm.public.User.include('posts')
    .orderBy((user) => user.createdAt.desc())
    .all(),
)
