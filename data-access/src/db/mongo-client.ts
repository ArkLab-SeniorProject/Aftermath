import { Db, MongoClient, ServerApiVersion } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

function getMongoClient() {
  if (client) {
    return client;
  }

  const { DB_USERNAME, DB_PASSWORD, DB_HOST, DB_APP_NAME } = process.env;

  if (!DB_USERNAME || !DB_PASSWORD || !DB_HOST || !DB_APP_NAME) {
    throw new Error('DB_USERNAME, DB_PASSWORD, DB_HOST, and DB_APP_NAME must be set.');
  }

  const uri = `mongodb+srv://${encodeURIComponent(DB_USERNAME)}:${encodeURIComponent(DB_PASSWORD)}@${DB_HOST}/?appName=${encodeURIComponent(DB_APP_NAME)}`;

  client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 10000,
    family: 4,
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  return client;
}

export async function getDb(): Promise<Db> {
  if (db) {
    return db;
  }

  const mongoClient = getMongoClient();
  await mongoClient.connect();
  await mongoClient.db('admin').command({ ping: 1 });

  const dbName = process.env.DB_NAME ?? 'senior-project';
  db = mongoClient.db(dbName);

  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('situation').createIndex({ user_id: 1 }, { unique: true });
  await db.collection('resources').createIndex({ slug: 1 }, { unique: true, sparse: true });

  // guest situations are looked up by the hash of their guest token
  await db
    .collection('situation')
    .createIndex({ guest_token_hash: 1 }, { unique: true, sparse: true });

  // Drop rogue unique index on username that blocks signups (every new user
  // has username null, and the unique constraint treats all nulls as duplicates).
  try {
    await db.collection('users').dropIndex('username_1');
    console.log('[mongo] Dropped stale username_1 unique index');
  } catch {
    // Index already gone — nothing to do.
  }

  return db;
}

export { getMongoClient };
