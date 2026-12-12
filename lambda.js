import serverless from 'serverless-http';
import { createApp } from './src/app.js';
import { createStore } from './src/store.js';
import { cognitoConfig, createCognitoVerifier, exchangeCode } from './src/auth.js';

const authConfig = cognitoConfig();
const verifyToken = await createCognitoVerifier(authConfig);

const app = createApp({
  store: createStore(),
  verifyToken: verifyToken ?? (() => { throw new Error('Cognito no configurado'); }),
  authConfig,
  exchangeCode,
});

export const handler = serverless(app);
