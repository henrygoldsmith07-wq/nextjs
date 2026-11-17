import styles from './page.module.css'
import UsersPanel from './users-panel.tsx'

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <span className={styles.wordmark}>Prisma Compute</span>
          <span className={styles.env}>Next.js + PostgreSQL example</span>
        </header>

        <main className={styles.hero}>
          <div>
            <h1 className={styles.title}>Next.js on Prisma Compute</h1>
            <p className={styles.lede}>
              This example reads seeded users from PostgreSQL with Prisma ORM. The panel reads
              the same route handler that powers the JSON endpoint.
            </p>
            <a className={styles.primary} href="/api/users">
              View raw JSON <code>/api/users</code>
            </a>
          </div>

          <UsersPanel />
        </main>

        <footer className={styles.footnote}>
          <span>
            Connect with <code>bun run compute:connect</code>
          </span>
          <span>Push to deploy with Prisma Composer</span>
        </footer>
      </div>
    </div>
  )
}
