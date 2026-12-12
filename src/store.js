import { createMemoryStore } from './store/memory.js';
import { createDynamoStore } from './store/dynamo.js';

// Default memoria en local. En Lambda las tablas vienen en el entorno aunque
// el PLAN (paso 5.4) no defina STORE, así que su presencia elige DynamoDB.
export function useDynamo(env = process.env) {
  if (env.STORE) return env.STORE === 'dynamo';
  return Boolean(env.USERS_TABLE && env.SCORES_TABLE);
}

export function createStore(env = process.env) {
  if (useDynamo(env)) {
    return createDynamoStore({
      usersTable: env.USERS_TABLE,
      scoresTable: env.SCORES_TABLE,
    });
  }
  return createMemoryStore();
}
