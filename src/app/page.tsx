import styles from './page.module.css'
import UsersPanel from './users-panel.tsx'

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.topbar}>
          <span className={styles.wordmark}>Prisma Compute</span>
          <a className={styles.endpoint} href="/api/users">
            GET /api/users <span aria-hidden="true">→</span>
          </a>
        </header>

        <main>
          <UsersPanel />
        </main>
      </div>
    </div>
  )
}
