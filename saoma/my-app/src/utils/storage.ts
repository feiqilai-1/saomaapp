import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getDb = async (retryCount = 0): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  if (initPromise) {
    await initPromise;
    if (db) return db;
  }
  initPromise = (async () => {
    try {
      db = await SQLite.openDatabaseAsync('scan_records.db');
    } catch (error) {
      db = null;
      if (retryCount < 3) {
        await delay(1000);
        return getDb(retryCount + 1);
      }
      throw error;
    }
  })();
  await initPromise;
  if (!db) throw new Error('数据库连接失败');
  return db;
};

export const initDatabase = async () => {
  const database = await getDb();
  
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id TEXT NOT NULL,
      content TEXT NOT NULL,
      format TEXT NOT NULL,
      created_at TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      note TEXT
    );
  `);
  
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS batches (
      batch_id TEXT PRIMARY KEY,
      batch_time TEXT NOT NULL,
      operation_type TEXT NOT NULL,
      warehouse_code TEXT DEFAULT 'zhenjiangsi'
    );
  `);
  
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS temp_batch (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      format TEXT NOT NULL,
      scanned_at TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      note TEXT
    );
  `);
  
  await database.execAsync(`CREATE INDEX IF NOT EXISTS idx_records_batch_id ON records(batch_id);`);
  await database.execAsync(`CREATE INDEX IF NOT EXISTS idx_records_created_at ON records(created_at);`);
  await database.execAsync(`CREATE INDEX IF NOT EXISTS idx_batches_batch_time ON batches(batch_time);`);
  
  // 添加 warehouse_code 列（兼容旧数据库）
  try {
    await database.execAsync(`ALTER TABLE batches ADD COLUMN warehouse_code TEXT DEFAULT 'zhenjiangsi';`);
  } catch (e) {}
};

// ========== 正式记录操作 ==========
export const getAllRecords = async () => {
  const database = await getDb();
  try {
    const result = await database.getAllAsync(`
      SELECT r.*, b.operation_type, b.warehouse_code 
      FROM records r
      LEFT JOIN batches b ON r.batch_id = b.batch_id
      ORDER BY r.created_at DESC
    `);
    return result || [];
  } catch (error) {
    return [];
  }
};

export const getRecordsGroupedByBatch = async () => {
  const database = await getDb();
  try {
    const result = await database.getAllAsync(`
      SELECT r.*, b.operation_type, b.warehouse_code, b.batch_time as batch_time
      FROM records r
      LEFT JOIN batches b ON r.batch_id = b.batch_id
      ORDER BY b.batch_time DESC, r.created_at ASC
    `);
    
    const groups: { [key: string]: any[] } = {};
    for (const record of result || []) {
      const batchId = record.batch_id;
      if (!groups[batchId]) {
        groups[batchId] = [];
      }
      groups[batchId].push(record);
    }
    
    return Object.entries(groups)
      .map(([batchId, records]) => ({
        batchId,
        batchTime: records[0]?.batch_time || records[0]?.created_at || '',
        operationType: records[0]?.operation_type || '出库',
        warehouseCode: records[0]?.warehouse_code || 'zhenjiangsi',
        count: records.length,
        records,
      }))
      .sort((a, b) => new Date(b.batchTime).getTime() - new Date(a.batchTime).getTime());
  } catch (error) {
    return [];
  }
};

// ========== 批次暂存操作 ==========
export const getBatchItems = async () => {
  const database = await getDb();
  try {
    const result = await database.getAllAsync('SELECT * FROM temp_batch ORDER BY scanned_at ASC');
    return result || [];
  } catch (error) {
    return [];
  }
};

export const insertBatchItem = async (item: any) => {
  const database = await getDb();
  const result = await database.runAsync(
    'INSERT INTO temp_batch (content, format, scanned_at, quantity, note) VALUES (?, ?, ?, ?, ?)',
    item.content, item.format, item.scannedAt, item.quantity, item.note || ''
  );
  return result.lastInsertRowId;
};

export const deleteBatchItem = async (id: number) => {
  const database = await getDb();
  await database.runAsync('DELETE FROM temp_batch WHERE id = ?', id);
};

export const clearBatchItems = async () => {
  const database = await getDb();
  await database.runAsync('DELETE FROM temp_batch');
};

export const commitBatch = async (operationType: string, warehouseCode: string) => {
  const database = await getDb();
  const batchId = Date.now().toString();
  
  try {
    await database.execAsync('BEGIN TRANSACTION;');
    
    await database.runAsync(
      'INSERT INTO batches (batch_id, batch_time, operation_type, warehouse_code) VALUES (?, ?, ?, ?)',
      batchId, new Date().toISOString(), operationType, warehouseCode
    );
    
    const items = await database.getAllAsync('SELECT * FROM temp_batch ORDER BY scanned_at ASC');
    
    for (const item of items || []) {
      await database.runAsync(
        'INSERT INTO records (batch_id, content, format, created_at, quantity, note) VALUES (?, ?, ?, ?, ?, ?)',
        batchId, item.content, item.format, new Date().toISOString(), item.quantity, item.note || ''
      );
    }
    
    await database.runAsync('DELETE FROM temp_batch');
    await database.execAsync('COMMIT;');
    
    return batchId;
  } catch (error) {
    await database.execAsync('ROLLBACK;');
    throw error;
  }
};

export const deleteRecord = async (id: number) => {
  const database = await getDb();
  await database.runAsync('DELETE FROM records WHERE id = ?', id);
};

export const updateRecordNote = async (id: number, note: string) => {
  const database = await getDb();
  await database.runAsync('UPDATE records SET note = ? WHERE id = ?', note, id);
};

export const clearAllRecords = async () => {
  const database = await getDb();
  await database.execAsync('DELETE FROM records');
  await database.execAsync('DELETE FROM batches');
};

export const hasRecords = async (): Promise<boolean> => {
  const database = await getDb();
  const result = await database.getAllAsync('SELECT COUNT(*) as count FROM records');
  return (result?.[0]?.count || 0) > 0;
};

export const getRecordsByBatch = async () => {
  const database = await getDb();
  try {
    const result = await database.getAllAsync(`
      SELECT r.*, b.operation_type, b.warehouse_code, b.batch_time
      FROM records r
      LEFT JOIN batches b ON r.batch_id = b.batch_id
      ORDER BY b.batch_time DESC, r.created_at ASC
    `);
    
    const batchMap: { [key: string]: any[] } = {};
    for (const record of result || []) {
      const batchId = record.batch_id;
      if (!batchMap[batchId]) {
        batchMap[batchId] = [];
      }
      batchMap[batchId].push(record);
    }
    
    return Object.entries(batchMap)
      .map(([batchId, records]) => ({
        batchId,
        batchTime: records[0]?.batch_time || '',
        operationType: records[0]?.operation_type || '出库',
        warehouseCode: records[0]?.warehouse_code || 'zhenjiangsi',
        recordCount: records.length,
        totalQuantity: records.reduce((sum, r) => sum + (r.quantity || 1), 0),
        records,
      }))
      .sort((a, b) => new Date(b.batchTime).getTime() - new Date(a.batchTime).getTime());
  } catch (error) {
    return [];
  }
};

