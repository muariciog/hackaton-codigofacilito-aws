import serverless from 'serverless-http';
import { createApp } from './src/app.js';
import { createStore } from './src/store.js';
import { cognitoConfig, createCognitoVerifier, exchangeCode } from './src/auth.js';
import { generateQuestions } from './src/bedrock.js';

let app = null;

async function getApp() {
  if (app) return app;
  const authConfig = cognitoConfig();
  const verifyToken = await createCognitoVerifier(authConfig);
  app = createApp({
    store: createStore(),
    verifyToken: verifyToken ?? (() => { throw new Error('Cognito no configurado'); }),
    authConfig,
    exchangeCode,
    generateQuestions,
  });
  return app;
}

export const handler = async (event, context) => {
  return serverless(await getApp())(event, context);
};
