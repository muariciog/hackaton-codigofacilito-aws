import { createMemoryStore } from './store/memory.js';
import { createDynamoStore } from './store/dynamo.js';

// STORE=dynamo en Lambda (Hito 5); memoria por defecto en local y tests.
export function createStore(env = process.env) {
  if (env.STORE === 'dynamo') {
    return createDynamoStore({
      usersTable: env.USERS_TABLE,
      scoresTable: env.SCORES_TABLE,
    });
  }
  return createMemoryStore();
}
