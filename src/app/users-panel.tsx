'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import styles from './page.module.css'
import { isTimeoutReason, readUsersResponse, toUserRow, type UserRow } from './users.ts'

type State =
  | { status: 'loading' }
  | { status: 'ready'; rows: UserRow[] }
  | { status: 'error'; message: string; hint?: boolean }

const statusText: Record<State['status'], string> = {
  loading: 'Loading users',
  ready: 'Users loaded',
  error: 'Users could not be loaded',
}

export default function UsersPanel() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const request = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(
      () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
      10000,
    )
    setState({ status: 'loading' })

    try {
      const response = await fetch('/api/users', { signal: controller.signal, cache: 'no-store' })
      const users = await readUsersResponse(response)
      if (!controller.signal.aborted) setState({ status: 'ready', rows: users.map(toUserRow) })
    } catch (error) {
      if (controller.signal.aborted) {
        if (isTimeoutReason(controller.signal.reason)) {
          setState({ status: 'error', message: 'The request timed out. Try again.', hint: false })
        }
        return
      }
      const message = error instanceof Error ? error.message : 'The request failed.'
      setState({ status: 'error', message })
    } finally {
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    void load()
    return () => request.current?.abort()
  }, [load])

  const descriptor =
    state.status === 'ready'
      ? `${state.rows.length} ${state.rows.length === 1 ? 'row' : 'rows'}`
      : state.status === 'loading'
        ? 'querying'
        : 'error'

  return (
    <section className={styles.console} aria-labelledby="users-heading">
      <div className={styles.consoleBar}>
        <span className={styles.consoleTitle} id="users-heading">
          users
        </span>
        <span className={styles.status}>
          <span
            className={[
              styles.dot,
              state.status === 'ready' ? styles.dotLive : '',
              state.status === 'error' ? styles.dotError : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
          />
          {descriptor}
        </span>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {statusText[state.status]}
      </p>

      <div className={styles.consoleBody}>
        {state.status === 'loading' && (
          <ul className={styles.rows} aria-hidden="true">
            <li className={styles.skeleton} />
            <li className={styles.skeleton} />
          </ul>
        )}

        {state.status === 'error' && (
          <div className={styles.message}>
            <p className={styles.messageTitle}>Couldn&apos;t load users</p>
            <p className={styles.messageText}>{state.message}</p>
            {state.hint !== false && (
              <p className={styles.hint}>
                Check <code>DATABASE_URL</code> in <code>.env</code>, or connect this app to Prisma
                Compute.
              </p>
            )}
            <button type="button" className={styles.secondary} onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}

        {state.status === 'ready' && state.rows.length === 0 && (
          <div className={styles.message}>
            <p className={styles.messageTitle}>No users yet</p>
            <p className={styles.messageText}>
              Run <code>bun run db:seed</code> to add the sample records.
            </p>
          </div>
        )}

        {state.status === 'ready' && state.rows.length > 0 && (
          <ul className={styles.rows}>
            {state.rows.map((row) => (
              <li key={row.key} className={styles.row}>
                <div className={styles.identity}>
                  <span className={styles.name}>{row.name}</span>
                  <span className={styles.email}>{row.email}</span>
                </div>
                <div className={styles.meta}>
                  <span>
                    {row.postCount} {row.postCount === 1 ? 'post' : 'posts'}
                  </span>
                  <span>
                    joined <time dateTime={row.joinedIso}>{row.joined}</time>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
