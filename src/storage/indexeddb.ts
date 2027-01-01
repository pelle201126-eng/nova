import Dexie, { type Table } from 'dexie'
import { emptyData, TABLES, type Data, type Settings, type TableName, type Tables } from '../lib/types'
import type { StorageAdapter } from './adapter'

export class IndexedDbAdapter implements StorageAdapter {
  private db: Dexie
  private channel: BroadcastChannel | null

  constructor(name = 'nova') {
    this.db = new Dexie(name)
    this.db.version(1).stores({
      tasks: 'id, projectId, goalId, due, status', projects: 'id', goals: 'id', events: 'id, date', habits: 'id',
      notes: 'id, updatedAt', inbox: 'id', sessions: 'id, date', notices: 'id, createdAt', settings: 'id',
    })
    this.channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(name)
  }

  private announce() { this.channel?.postMessage('changed') }

  async load() {
    const data = emptyData()
    await Promise.all(TABLES.map(async (n) => { (data[n] as unknown[]) = await this.db.table(n).toArray() }))
    const settings = ((await this.db.table('settings').get('settings')) as Settings | undefined) ?? null
    return { data, settings }
  }
  async put<K extends TableName>(table: K, rows: Tables[K][]) {
    await (this.db.table(table) as Table<Tables[K]>).bulkPut(rows)
    this.announce()
  }
  async remove(table: TableName, ids: string[]) {
    await this.db.table(table).bulkDelete(ids)
    this.announce()
  }
  async saveSettings(s: Settings) {
    await this.db.table('settings').put(s)
    this.announce()
  }
  async replaceAll(data: Data, settings: Settings) {
    await this.db.transaction('rw', this.db.tables, async () => {
      for (const n of TABLES) {
        await this.db.table(n).clear()
        await this.db.table(n).bulkPut(data[n])
      }
      await this.db.table('settings').put(settings)
    })
    this.announce()
  }
  onExternalChange(cb: () => void) {
    const h = () => cb()
    this.channel?.addEventListener('message', h)
    return () => this.channel?.removeEventListener('message', h)
  }
  close() { this.channel?.close(); this.db.close() }
}
