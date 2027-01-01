import type { StorageAdapter } from './adapter'
import { IndexedDbAdapter } from './indexeddb'

export const storage: StorageAdapter = new IndexedDbAdapter()
