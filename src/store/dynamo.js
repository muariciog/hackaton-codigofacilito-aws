import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { CATEGORIES } from '../../public/questions.js';

const CATEGORY_IDS = CATEGORIES.map(c => c.id);

export function scoreKey(score, createdAt, username) {
  return `${String(score).padStart(6, '0')}#${createdAt}#${username}`;
}

function scoreRow({ username, score, category, snakeColor, createdAt }) {
  return { username, score, category, snakeColor, date: createdAt };
}

// Tablas del contrato del PLAN: snake-users (pk USER#<sub>) y snake-scores
// (pk CATEGORY#<cat>, sk score zero-padded + createdAt + username).
export function createDynamoStore({
  usersTable = process.env.USERS_TABLE,
  scoresTable = process.env.SCORES_TABLE,
  client,
} = {}) {
  if (!usersTable || !scoresTable) {
    throw new Error('Faltan USERS_TABLE y SCORES_TABLE');
  }
  const doc = DynamoDBDocumentClient.from(client ?? new DynamoDBClient({}));
  const userPk = sub => `USER#${sub}`;

  return {
    async getUserBySub(sub) {
      const { Item } = await doc.send(new GetCommand({
        TableName: usersTable,
        Key: { pk: userPk(sub) },
      }));
      if (!Item) return null;
      return {
        email: Item.email,
        username: Item.username,
        snakeColor: Item.snakeColor,
        theme: Item.theme ?? 'default',
        unlockedThemes: Item.unlockedThemes ?? [],
        createdAt: Item.createdAt,
      };
    },

    async putUser({ sub, email, username, snakeColor, createdAt }) {
      await doc.send(new PutCommand({
        TableName: usersTable,
        Item: { pk: userPk(sub), email, username, snakeColor, createdAt },
      }));
    },

    async updateColor(sub, snakeColor) {
      try {
        await doc.send(new UpdateCommand({
          TableName: usersTable,
          Key: { pk: userPk(sub) },
          UpdateExpression: 'SET snakeColor = :c',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeValues: { ':c': snakeColor },
        }));
        return true;
      } catch (e) {
        if (e.name === 'ConditionalCheckFailedException') return false;
        throw e;
      }
    },

    async setUnlockedThemes(sub, themes) {
      try {
        await doc.send(new UpdateCommand({
          TableName: usersTable,
          Key: { pk: userPk(sub) },
          UpdateExpression: 'SET unlockedThemes = :t',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeValues: { ':t': themes },
        }));
        return true;
      } catch (e) {
        if (e.name === 'ConditionalCheckFailedException') return false;
        throw e;
      }
    },

    async updateTheme(sub, theme) {
      try {
        await doc.send(new UpdateCommand({
          TableName: usersTable,
          Key: { pk: userPk(sub) },
          UpdateExpression: 'SET #theme = :t',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeNames: { '#theme': 'theme' },
          ExpressionAttributeValues: { ':t': theme },
        }));
        return true;
      } catch (e) {
        if (e.name === 'ConditionalCheckFailedException') return false;
        throw e;
      }
    },

    // Solo cambia el perfil: los scores ya escritos guardan el username como
    // snapshot en el atributo y en el sk (contrato del PLAN).
    async updateUsername(sub, username) {
      try {
        await doc.send(new UpdateCommand({
          TableName: usersTable,
          Key: { pk: userPk(sub) },
          UpdateExpression: 'SET username = :u',
          ConditionExpression: 'attribute_exists(pk)',
          ExpressionAttributeValues: { ':u': username },
        }));
        return true;
      } catch (e) {
        if (e.name === 'ConditionalCheckFailedException') return false;
        throw e;
      }
    },

    async addScore({ score, category, username, snakeColor, createdAt = new Date().toISOString() }) {
      // Sufijo aleatorio al final del SK: dos scores idénticos en el mismo
      // milisegundo ya no se pisan entre sí y el orden lexicográfico se
      // mantiene (score → createdAt → username → uuid).
      await doc.send(new PutCommand({
        TableName: scoresTable,
        Item: {
          pk: `CATEGORY#${category}`,
          sk: `${scoreKey(score, createdAt, username)}#${randomUUID().slice(0, 8)}`,
          score,
          category,
          username,
          snakeColor,
          createdAt,
        },
      }));
      return { score, category };
    },

    async topScores(category, limit = 10) {
      const categories = category === 'all' ? CATEGORY_IDS : [category];
      const pages = await Promise.all(categories.map(async cat => {
        const { Items = [] } = await doc.send(new QueryCommand({
          TableName: scoresTable,
          KeyConditionExpression: 'pk = :pk',
          ExpressionAttributeValues: { ':pk': `CATEGORY#${cat}` },
          ScanIndexForward: false,
          Limit: limit,
        }));
        return Items;
      }));
      return pages
        .flat()
        .sort((a, b) => b.score - a.score || a.createdAt.localeCompare(b.createdAt))
        .slice(0, limit)
        .map(scoreRow);
    },
  };
}
