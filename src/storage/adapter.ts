import type { Data, Settings, TableName, Tables } from '../lib/types'

/**
 * Hela appen pratar med lagringen genom det här gränssnittet. En molnlösning (t.ex. Supabase)
 * läggs till genom att skriva en ny klass och byta ut raden i storage/index.ts.
 */
export interface StorageAdapter {
  load(): Promise<{ data: Data; settings: Settings | null }>
  put<K extends TableName>(table: K, rows: Tables[K][]): Promise<void>
  remove(table: TableName, ids: string[]): Promise<void>
  saveSettings(s: Settings): Promise<void>
  /** Byter ut allt i en enda transaktion (import, återställning). */
  replaceAll(data: Data, settings: Settings): Promise<void>
  /** Anropas när data har ändrats någon annanstans, till exempel i en annan flik. */
  onExternalChange(cb: () => void): () => void
}
