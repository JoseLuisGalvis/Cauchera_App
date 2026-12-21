import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import { getPool } from '../config/db.js';
import { env } from '../config/env.js';
import { SECURITY } from '../config/constants.js';

const MySQLStore = MySQLStoreFactory(session);

export function createSessionMiddleware({ pool = getPool() } = {}) {
  const idleMs = SECURITY.SESSION_IDLE_MINUTES * 60 * 1000;

  const store = new MySQLStore(
    {
      createDatabaseTable: false,
      clearExpired: true,
      checkExpirationInterval: 15 * 60 * 1000,
      expiration: idleMs,
      schema: {
        tableName: 'sessions',
        columnNames: {
          session_id: 'session_id',
          expires: 'expires',
          data: 'data',
        },
      },
    },
    pool
  );

  return session({
    name: 'cauchera.sid',
    secret: env.SESSION_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: idleMs,
    },
  });
}
