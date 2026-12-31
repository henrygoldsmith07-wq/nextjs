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
  const panel = useRef<HTMLElement>(null)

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

  const count = state.status === 'ready' ? state.rows.length : state.status === 'error' ? '—' : null
  const status =
    state.status === 'error'
      ? `${statusText.error}. ${state.message}`
      : statusText[state.status]

  return (
    <section ref={panel} tabIndex={-1} className={styles.panel} aria-labelledby="users-heading">
      <header className={styles.hero}>
        <h1 className={styles.heading} id="users-heading">
          {count === null ? (
            <span className={[styles.skeleton, styles.countSkeleton].join(' ')} aria-hidden="true" />
          ) : (
            <span className={styles.count}>{count}</span>
          )}
          <span className={styles.countLabel}>{count === 1 ? 'user' : 'users'}</span>
        </h1>
        <p className={styles.caption}>in PostgreSQL</p>
      </header>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>

      {state.status === 'loading' && (
        <ul className={styles.rows} aria-hidden="true">
          {[0, 1].map((n) => (
            <li key={n} className={styles.row}>
              <span className={[styles.skeleton, styles.skeletonAvatar].join(' ')} />
              <div className={styles.identity}>
                <span className={[styles.skeleton, styles.skeletonName].join(' ')} />
                <span className={[styles.skeleton, styles.skeletonEmail].join(' ')} />
              </div>
              <div className={styles.meta}>
                <span className={[styles.skeleton, styles.skeletonMeta].join(' ')} />
                <span className={[styles.skeleton, styles.skeletonMeta].join(' ')} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {state.status === 'error' && (
        <div className={styles.notice}>
          <p className={styles.noticeTitle}>Couldn&apos;t load users</p>
          <p className={styles.noticeText}>{state.message}</p>
          {state.hint !== false && (
            <p className={styles.hint}>
              Check <code>DATABASE_URL</code> in <code>.env</code>, or connect this app to Prisma
              Compute.
            </p>
          )}
          <button
            type="button"
            className={styles.retry}
            onClick={() => {
              panel.current?.focus({ preventScroll: true })
              void load()
            }}
          >
            Retry
          </button>
        </div>
      )}

      {state.status === 'ready' && state.rows.length === 0 && (
        <div className={styles.notice}>
          <p className={styles.noticeTitle}>No users yet</p>
          <p className={styles.noticeText}>
            Run <code>bun run db:seed</code> to add the sample records.
          </p>
        </div>
      )}

      {state.status === 'ready' && state.rows.length > 0 && (
        <ul className={styles.rows}>
          {state.rows.map((row) => (
            <li key={row.key} className={styles.row}>
              <span className={styles.monogram} aria-hidden="true">
                {row.name.trim().charAt(0).toUpperCase()}
              </span>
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
    </section>
  )
}
