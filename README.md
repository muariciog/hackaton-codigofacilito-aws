# 🐍 Snake Educativo — AWS Hackathon

Juego clásico **Snake** convertido en una **plataforma de micro-aprendizaje gamificado**: cada vez que la serpiente come, el juego se pausa y hay que responder una pregunta en 5 segundos. Acertar suma puntos, hace crecer la serpiente y la acelera; fallar resta. Incluye dificultad progresiva, powerups y trampas aleatorias, ranking global, y **preguntas generadas al instante por IA (Amazon Bedrock)** sobre cualquier tema que escriba el usuario.

**Demo en línea:** https://ikdsv7s2biufptsjfdpr6sncfu0onrco.lambda-url.us-east-2.on.aws/

## 📸 Capturas

| | |
|---|---|
| ![Inicio](docs/screenshots/start.png) | ![Pregunta con temporizador](docs/screenshots/question.png) |
| ![Ayuda](docs/screenshots/help.png) | ![Ranking](docs/screenshots/leaderboard.png) |

| Móvil | Login |
|---|---|
| ![Móvil](docs/screenshots/mobile.png) | ![Login](docs/screenshots/login.png) |

---

## ✨ Características

- **Mecánica educativa**: 600 preguntas en 5 categorías (AWS, Historia, Ciencia, Geografía, Cultura General) sin repetición por partida y con opciones barajadas en cada generación.
- **Dificultad adaptativa**: el nivel de pregunta y los puntos suben con el marcador (Fácil ±1 → Difícil ±5); cada acierto acelera levemente la serpiente.
- **Temporizador**: 5 segundos por pregunta — agotarse cuenta como fallo.
- **Arena expansible**: 16×16 → 64×64 cada 10 puntos, con animación.
- **Powerups y trampas** con spawn aleatorio ponderado: ⚡ turbo · 🛡 invencible · 🙃 controles invertidos · ✌️ doble toque · 🍏 manzana trampa (−5 pts).
- **✨ Temas con IA**: el usuario escribe cualquier tema y Amazon Bedrock (Nova Pro) genera 15 preguntas al instante.
- **Auth passwordless**: email OTP vía Cognito Managed Login (sin contraseñas, JWT + PKCE).
- **Username editable** y **color de serpiente** persistente en DynamoDB.
- **Ranking global** top-10 por categoría.
- **Responsive**: layout idéntico en cualquier portátil (escalado de stage) y modo móvil con D-pad, swipe y bottom-sheet de preguntas.

## 🏗 Arquitectura

Todo el sistema vive en **una sola función Lambda** que sirve el frontend estático y la API REST — costo en reposo: **~$0**.

```
                        ┌──────────────────────────────────────────────────────┐
                        │                  AWS (us-east-2)                     │
                        │                                                      │
  ┌──────────┐  HTTPS   │   ┌─────────────────────────────────────────────┐    │
  │          │──────────┼──►│  Lambda Function URL (sin API Gateway)      │    │
  │ Browser  │          │   │                                             │    │
  │ Canvas + │◄─────────┼───│  Lambda Node 22 (Express + serverless-http) │    │
  │ ESM/SPA  │  cookie  │   │                                             │    │
  └──────────┘  HttpOnly│   │   ├── sirve public/ (frontend estático)     │    │
                        │   │   ├── /api/scores · /api/me · /api/leaderboard   │
                        │   │   ├── /api/questions/generate ──┐           │    │
                        │   │   └── /auth/login · /auth/callback ─┐       │    │
                        │   └───────────────────────┬───────────┼──┘    │    │
                        │                           │           │       │    │
                        │        ┌──────────────────┼───┐   ┌───▼──────────────┐
                        │        │  DynamoDB (×2)   │   │   │ Amazon Cognito    │
                        │        │  on-demand       │   │   │ User Pool         │
                        │        │  · snake-users   │   │   │ Managed Login     │
                        │        │  · snake-scores  │   │   │ Email OTP + PKCE  │
                        │        └──────────────────┘   │   └──────────────────┘
                        │                               │
                        │                    ┌──────────▼──────────┐
                        │                    │  Amazon Bedrock      │
                        │                    │  Nova Pro            │
                        │                    │  (Converse API)      │
                        │                    └─────────────────────┘
                        │                                                      │
                        │   CloudWatch Logs · CloudFormation/CDK · S3 (assets) │
                        └──────────────────────────────────────────────────────┘
```

**Flujo de autenticación (passwordless):**
`Browser → /auth/login → Cognito Managed Login (email OTP) → /auth/callback → cookie HttpOnly con JWT` — el navegador **nunca recibe credenciales AWS**: toda llamada a DynamoDB/Bedrock la hace la Lambda con su rol IAM.

## ☁️ Servicios AWS utilizados

| Servicio | Uso |
|----------|-----|
| **AWS Lambda** + Function URL | Frontend estático + API REST en una sola función (Node 22, arm64, 256 MB) |
| **Amazon DynamoDB** | 2 tablas on-demand: `snake-users` (perfil/color/username) y `snake-scores` (ranking por categoría) |
| **Amazon Cognito** | User Pool + Managed Login con **email OTP** (passwordless), PKCE, refresh token rotation y branding |
| **Amazon Bedrock** | **Nova Pro** vía Converse API: genera preguntas de opción múltiple sobre cualquier tema del usuario |
| **Amazon CloudWatch** | Logs de la Lambda |
| **AWS CDK / CloudFormation** | Infraestructura como código (TypeScript), despliegue y destrucción con un comando |
| **Amazon S3** | Assets del bootstrap de CDK |

**Por qué esta arquitectura**: escala a cero (sin requests → $0), sin servidores que mantener, sin VPC/NAT/API Gateway — eficiencia de recursos y mantenimiento mínimo por diseño.

## 🔒 Seguridad

- Sin passwords: código de un solo uso por email (Cognito Essentials).
- JWT verificado en cada request (`iss`, `aud`, `exp`); cookie `HttpOnly; Secure; SameSite=Lax`; `sub` nunca viene del body.
- IAM con privilegio mínimo: la Lambda solo tiene las 4 operaciones DynamoDB que usa y `bedrock:InvokeModel` acotado.
- Anti prompt-injection: el tema se sanitiza (sin comillas/delimitadores), **rate limit 5 generaciones/min por usuario**, y el output del modelo se valida (4 opciones únicas, `a` ∈ opciones, JSON estricto) antes de servirse.
- Los scores/usernames no contienen HTML (render con `textContent`).

## 🚀 Desarrollo local

```bash
npm install
npm run dev          # http://localhost:3000 (necesita env vars de Cognito para login)
```

Variables de entorno para auth en local: `USER_POOL_ID`, `USER_POOL_CLIENT_ID`, `COGNITO_DOMAIN` (ver outputs de `cdk deploy`). Sin `USERS_TABLE`/`SCORES_TABLE` el store es en memoria.

## 🧪 Tests

```bash
npm test             # unitarios: core del juego, API, stores, parseo Bedrock (70 tests)
npm run test:e2e     # Playwright: auth, ranking, color de serpiente (6 tests)
```

## 📦 Despliegue

```bash
npm run deploy       # cdk deploy + registra callback de producción en Cognito
npm run destroy      # destruye el stack completo (costo $0 garantizado)
```

## 📁 Estructura

```
├── public/               # Frontend (ES modules, sin build)
│   ├── index.html        # UI completa (responsive + modal de ayuda)
│   ├── game.js           # Loop del juego, canvas, efectos, UI
│   ├── snake-core.js     # Lógica pura del Snake (testeable)
│   ├── questions.js      # Banco de 300 preguntas base
│   ├── questions-extra.js# +300 preguntas
│   ├── auth.js           # Sesión, username editable
│   └── leaderboard.js    # Ranking
├── src/
│   ├── app.js            # API Express (scores, me, generate)
│   ├── auth.js           # Rutas OAuth/PKCE + verificación JWT
│   ├── bedrock.js        # Converse API + parseo/validación de preguntas IA
│   └── store/            # Adaptadores DynamoDB y memoria
├── lambda.js             # Handler serverless-http
├── server.js             # Dev server local
├── infra/                # CDK TypeScript (stack completo)
└── test/                 # Unitarios (node:test) + E2E (Playwright)
```

## 💰 Costo estimado

En reposo: **$0** (todo escala a cero / on-demand). Con uso de hackathon: centavos (Bedrock ~$0.01 por generación de 15 preguntas; el resto cubierto por free tier).

---

*Proyecto para AWS Hackathon — aprendizaje gamificado con arquitectura 100% serverless.*
