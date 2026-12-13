// Arranque local: en AWS el handler es `lambda.js`.
import { createApp } from './src/app.js';
import { createStore } from './src/store.js';
import { cognitoConfig, createCognitoVerifier, exchangeCode } from './src/auth.js';
import { generateQuestions } from './src/bedrock.js';

const PORT = process.env.PORT || 3000;
const authConfig = cognitoConfig();
const verifyToken = await createCognitoVerifier(authConfig);

if (!verifyToken) {
  console.warn('WARN: Cognito no configurado (USER_POOL_ID/USER_POOL_CLIENT_ID); /api/* responderá 401.');
}

const app = createApp({
  store: createStore(),
  verifyToken: verifyToken ?? (() => { throw new Error('Cognito no configurado'); }),
  authConfig,
  exchangeCode,
  generateQuestions,
});

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default server;
