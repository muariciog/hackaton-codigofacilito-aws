# Plan de Proyecto: AWS Snake Hackathon (Agentic Engineering)

## 1. Descripción General
Aplicación web interactiva del clásico juego **Snake** adaptado para hackathon con:
- **Mecánica educativa**: al comer, se pausa el juego y se plantea una pregunta con 4 opciones.
- **Categorías temáticas seleccionables (5 temas × 60 preguntas = 300 preguntas)**:
  1. `aws`: Servicios y Cloud AWS
  2. `history`: Historia Universal
  3. `science`: Ciencia y Tecnología
  4. `geography`: Geografía Mundial
  5. `general`: Cultura General
- **Dificultad progresiva por puntos**:
  - `0 - 10`: Fácil (+1 / -1 pt)
  - `11 - 20`: Mix 50% Fácil / 50% Media
  - `21 - 30`: Media (+3 / -3 pts)
  - `31 - 40`: Mix 50% Media / 50% Difícil
  - `≥ 41`: Difícil (+5 / -5 pts)
- **Expansión de arena**: 16×16 (0-9) → 24×24 (10-19) → 32×32 (20-29) → 40×40 (30-39) → 48×48 (40-49) → 64×64 (≥50 máx).
- **Control de reanudación**: 3 segundos de espera con contador visible tras responder.
- **Autenticación obligatoria con Google** (Amazon Cognito User Pool) + **ranking global por categoría** + **color de serpiente persistente**.
- **Despliegue en AWS (free tier, costo ~$0)**: una sola función **Lambda** (Node 22) que sirve frontend + API, **DynamoDB** on-demand como base de datos, **Cognito** para el login con Google y **S3** solo para los artefactos de CDK. Sin EC2, sin RDS, sin IP elástica, sin NAT Gateway.

---

## 2. Reglas y Mecánicas (Fuente de Verdad)

| Mecánica | Detalle |
|----------|---------|
| **Arena inicial** | 16×16 |
| **Umbrales expansión** | 10 pts → 24×24 · 20 pts → 32×32 · 30 pts → 40×40 · 40 pts → 48×48 · ≥50 pts → 64×64 (máx) |
| **Crecimiento** | +1 segmento al comer |
| **Preguntas y Puntos** | 0-10: Fácil (1 pt) · 11-20: Mix F/M · 21-30: Media (3 pts) · 31-40: Mix M/D · ≥41: Difícil (5 pts) |
| **Puntaje mínimo** | El puntaje no baja de 0 |
| **Anti-suicidio** | Ignora giros de 180° inmediatos (evita muerte instantánea) |
| **Reanudación** | Bloqueo de 3s con feedback (Verde/Rojo) y contador `Reanudando en Ns` |
| **Categorías** | 5 disponibles (`aws`, `history`, `science`, `geography`, `general`) seleccionables pre-partida |
| **Color serpiente** | Hex `#RRGGBB` persistido por usuario en DB |
| **Auth** | Solo Google vía Cognito (code + PKCE); sesión en cookie `HttpOnly`; sin passwords |
| **Leaderboard** | Top 10 global (general y filtrable por categoría) |

---

## 3. Arquitectura por Fases

| Capa | Fase 0: Core Local (✅) | Fase 1: Backend Local | Fase 2: AWS Free Tier | Fase 3: Opcional |
|------|-------------------------|------------------------|------------------------|-------------------|
| **Frontend** | `public/` (ESM, Canvas, CSS Fijo) | Express estático | Servido por la misma Lambda | Dominio propio |
| **Backend** | — | Node/Express (`server.js`) | Lambda Node 22 + `serverless-http` + Function URL | — |
| **Auth** | — | Google vía Cognito (callback `localhost`) | Cognito User Pool + Google IdP (Managed Login); API valida JWT | — |
| **DB** | — | Adaptador en memoria | DynamoDB on-demand | — |
| **Infra** | — | — | CDK TypeScript | — |
| **CI/CD** | `node --test` | GitHub Actions (test) | GH Actions + `cdk deploy` | — |

### Servicios elegidos (y descartados)

| Servicio | Uso en el proyecto | Motivo |
|----------|--------------------|--------|
| **AWS Lambda** | Frontend + API en una sola función | Escala a cero: 1M req + 400k GB-s/mes gratis; no hay servidor encendido ni IPv4 pública |
| **DynamoDB** | `users` y `scores` | 25 GB gratis, on-demand; no cobra en reposo |
| **S3** | Solo artefactos de `cdk bootstrap` | Obligatorio para `cdk deploy`; unos KB |
| **Cognito** | Login con Google (User Pool + Managed Login) | 10.000 MAU/mes gratis para siempre; elimina passwords y el `JWT_SECRET` propio |
| **Amplify** | ❌ descartado | Serviría el frontend en otro dominio → API cross-site y cookies de terceros; suma un servicio |
| **EC2** | ❌ descartado | Cobra 24/7 + IPv4 pública ($3.6/mes); el SCP del sandbox lo bloquea fuera de `us-east-2` |
| **RDS / Aurora** | ❌ descartado | RDS ~$12/mes encendido; Aurora Serverless v2 arranca en 0.5 ACU (~$43/mes) |
| **SageMaker / Bedrock** | ❌ descartado | Se cobran por hora / por token y no aportan a un CRUD de puntajes |

> **Sin VPC**: Lambda se conecta a DynamoDB por su endpoint público. Evita NAT Gateway (~$32/mes) y VPC Endpoints.
> **Sin API Gateway**: la Function URL de Lambda es gratis y evita otro servicio.

### Flujo de autenticación (solo Google)

```
Browser → /auth/login (Lambda)
        → 302 a Cognito /oauth2/authorize?identity_provider=Google
          &response_type=code&code_challenge=...&state=...
        → Google → /auth/callback?code=...&state=...
Lambda  → valida state, intercambia code + verifier en /oauth2/token
        → set-cookie HttpOnly (sesión) → 302 a /
API     → requireAuth valida el JWT con aws-jwt-verify (JWKS de Cognito)
```

- App client **público** (sin `client_secret`) con flujo **authorization code + PKCE**; `state` y `nonce` obligatorios.
- **Sin identity pool**: el navegador nunca recibe credenciales AWS, solo un JWT. La única identidad con permisos de DynamoDB es el rol de la Lambda.
- **La API nunca toma `sub`/`username` del body**: los saca del JWT ya verificado, así un usuario no puede escribir el perfil ni los scores de otro. El body solo aporta `score`, `category` y `snakeColor` (validados).
- **"Solo Google"**: `supported_identity_providers = ["Google"]` y todos los flujos de password deshabilitados en el app client.
- Cookie `HttpOnly; Secure; SameSite=Lax`; nunca tokens en `localStorage`. Refresh token rotation + revocación activadas.
- Validar `iss`, `aud`/`client_id`, `token_use` y `exp` en cada request (no confiar solo en que la URL sea la nuestra).
- Callbacks registrados exactos en Cognito y Google: `http://localhost:3000/auth/callback` y `https://<function-url>/auth/callback`.
- Managed Login requiere el tier **Essentials** (gratis hasta 10.000 MAU).

---

## 4. Estructura de Datos (Contrato DynamoDB)

Dos tablas **on-demand** (`PAY_PER_REQUEST`), sin GSI, PITR desactivado y `RemovalPolicy.DESTROY` (es un hackathon: `cdk destroy` debe dejar la cuenta en cero).

### Tabla `snake-users`

| Atributo | Tipo | Detalle |
|----------|------|---------|
| `pk` (PK) | S | `USER#<cognito sub>` — el `sub` es estable aunque cambie el email |
| `email` | S | claim `email` de Google (no se usa como clave) |
| `username` | S | claim `name` o prefijo del email; solo para mostrar |
| `snakeColor` | S | `#RRGGBB` validado |
| `createdAt` | S | ISO-8601 |

> Sin `passwordHash`: la autenticación la resuelve Cognito y el perfil se crea la primera vez que se llama a `/api/me` con un JWT válido (`sub` como clave).

### Tabla `snake-scores`

| Atributo | Tipo | Detalle |
|----------|------|---------|
| `pk` (PK) | S | `CATEGORY#<category>` |
| `sk` (SK) | S | `<score 6 dígitos>#<createdAt>#<username>` (score zero-padded) |
| `score` | N | puntos |
| `username` / `category` / `snakeColor` / `createdAt` | S | snapshot para el leaderboard, sin joins |

Accesos:

- **Top 10 por categoría**: `Query(pk = CATEGORY#<cat>, ScanIndexForward = false, Limit = 10)`.
- **`?category=all`**: 5 queries (una por categoría) y merge en memoria; el volumen es mínimo.
- **Color en el ranking**: se guarda como snapshot al escribir el score.
- `score` se serializa con `String(score).padStart(6, '0')` para que el orden lexicográfico del SK sea el orden numérico.

---

## 5. Hitos Detallados (Pasos Atómicos y Verificables)

> **Estado real verificado (2026-12)**: los Hitos 0–4 **ya tienen código** en `main` (Express + SQLite + JWT): `server.js`, `db.js`, `public/auth.js`, `public/leaderboard.js`, `test/api.test.js` y los E2E. `npm test` → **26/26 PASS**. Lo pendiente no es reescribir: es **portar** la capa de datos a DynamoDB y la auth a Cognito. Cada paso indica si se crea o se adapta lo existente.

### Hito 0: Core del Juego + Selector de Temática (✅ COMPLETADO)
- [x] **Paso 0.1**: Implementar `getGridSize(score)` en `snake-core.js` (16×16 a 64×64 cada 10 pts).
- [x] **Paso 0.2**: Implementar layout con Canvas fijo (`480×480`) y footer estático (`180px`) en `public/index.html`.
- [x] **Paso 0.3**: Crear banco de 300 preguntas distribuidas en 5 categorías × 3 dificultades en `public/questions.js`.
- [x] **Paso 0.4**: Agregar selector de temática (Dropdown) en la UI e integrar filtrado por categoría en `createGame()`.
- [x] **Paso 0.5**: Agregar delay de 3 segundos con contador regresivo e indicación visual (Verde/Rojo).
- [x] **Paso 0.6**: Prevenir muerte por giro accidental de 180° en `public/game.js`.
- [x] **Paso 0.7**: Verificación: `node --test test/snake-core.test.js test/public-questions.test.js` → 100% PASS.

---

### Hito 1: Backend Node.js + Express + Cognito + DynamoDB (portar lo existente)
- [ ] **Paso 1.1**: Actualizar `package.json` con `serverless-http`, `aws-jwt-verify`, `@aws-sdk/client-dynamodb` y `@aws-sdk/lib-dynamodb`; quitar `better-sqlite3`, `bcryptjs` y `jsonwebtoken` (los tests viejos de esos flujos se reescriben en 1.11).
- [ ] **Paso 1.2**: Crear `src/store.js` con la interfaz `getUserBySub`, `putUser`, `updateColor`, `addScore`, `topScores`.
- [ ] **Paso 1.3**: Implementar `src/store/memory.js` (tests + `npm run dev`) y `src/store/dynamo.js` (Lambda, tablas por `USERS_TABLE` / `SCORES_TABLE`); selección con `STORE=memory|dynamo` (default `memory` en local).
- [ ] **Paso 1.4**: Adaptar `server.js` (ya tiene todas las rutas y validaciones) para usar el store en lugar de `db.js`; agregar `lambda.js` con `serverless-http` y dejar `server.js` solo como arranque local (`app.listen`).
- [ ] **Paso 1.5**: Mantener `/api/health` (`{ status: "ok" }`) como única ruta pública.
- [ ] **Paso 1.6**: Crear `GET /auth/login` que genere `state` + PKCE, guarde ambos en cookies temporales y redirija a Cognito con `identity_provider=Google`.
- [ ] **Paso 1.7**: Crear `GET /auth/callback` que valide `state`, canjee el `code` en `/oauth2/token`, setee la cookie de sesión `HttpOnly` y redirija a `/`.
- [ ] **Paso 1.8**: Crear `POST /auth/logout` que limpie la cookie de sesión.
- [ ] **Paso 1.9**: Crear middleware `requireAuth` que valide el JWT con `aws-jwt-verify` (`iss`, `aud`/`client_id`, `token_use`, `exp`).
- [ ] **Paso 1.10**: Crear `GET /api/me` que cree el perfil en `snake-users` la primera vez (clave `sub`) y devuelva `{ username, email, snakeColor }`.
- [ ] **Paso 1.11**: Verificación: adaptar `test/api.test.js` (270 líneas ya escritas) al store en memoria y a un verificador de JWT inyectado (sin llamar a Cognito) + `npm run verify:hito1`.

---

### Hito 2: Autenticación Obligatoria en Frontend (Google, adaptar lo existente)
- [ ] **Paso 2.1**: Reemplazar el modal de usuario/contraseña de `public/index.html` por una pantalla previa con un único botón "Continuar con Google" (link a `/auth/login`).
- [ ] **Paso 2.2**: Adaptar `public/auth.js` (ya existe con login/registro) a `getMe()` y `logout()`; el login es un redirect, no lleva credenciales.
- [ ] **Paso 2.3**: Bloquear el inicio del juego si `GET /api/me` retorna 401, mostrando solo el botón de Google.
- [ ] **Paso 2.4**: Mostrar nombre, color y botón "Cerrar Sesión" en la barra superior.
- [ ] **Paso 2.5**: Verificación: Playwright (`npm run verify:hito2`) interceptando `/api/me` para probar el bloqueo sin sesión y el arranque con sesión simulada.

---

### Hito 3: Persistencia de Score y Leaderboard Global (adaptar lo existente)
- [ ] **Paso 3.1**: Adaptar el `POST /api/scores` existente (protegido con auth) para escribir `{ score, category }` en `snake-scores`.
- [ ] **Paso 3.2**: Adaptar el `GET /api/leaderboard?category=all` existente para leer de DynamoDB y devolver el Top 10 `{ username, score, category, snakeColor, date }` (5 queries + merge si `all`).
- [ ] **Paso 3.3**: Ajustar en `public/game.js` el envío del score al morir la serpiente (ya implementado) al nuevo contrato.
- [ ] **Paso 3.4**: Mantener el overlay de Leaderboard de `public/leaderboard.js`; solo cambia el origen de datos.
- [ ] **Paso 3.5**: Mantener el filtro por categoría de la tabla (ya implementado).
- [ ] **Paso 3.6**: Verificación: Test E2E (`npm run verify:hito3`) jugando una partida, provocando la muerte y verificando que aparezca en el leaderboard.

---

### Hito 4: Color de Serpiente Persistente por Usuario (adaptar lo existente)
- [ ] **Paso 4.1**: Adaptar el `PATCH /api/me/color` existente (auth + validación `#RRGGBB`) para escribir en `snake-users`.
- [ ] **Paso 4.2**: Mantener el color picker del perfil (ya implementado).
- [ ] **Paso 4.3**: Mantener el uso de `user.snakeColor` en `public/game.js`.
- [ ] **Paso 4.4**: Mantener el badge de color en el Leaderboard.
- [ ] **Paso 4.5**: Verificación: Test de API y render comprobando que el cambio de color se guarda y refleja correctamente.

---

### Hito 5: Infraestructura Serverless (AWS CDK)
- [ ] **Paso 5.1**: Inicializar CDK TypeScript en `infra/` (`npx cdk init app --language typescript`) y ejecutar `npx cdk bootstrap --profile hackaton` (crea solo el bucket S3 de assets).
- [ ] **Paso 5.2**: Crear `SnakeStack` con las tablas `snake-users` y `snake-scores` en modo `PAY_PER_REQUEST`, `pointInTimeRecovery: false` y `removalPolicy: DESTROY`.
- [ ] **Paso 5.3**: Crear el **User Pool** (tier Essentials, self sign-up deshabilitado), el **User Pool Domain** con Managed Login v2 + branding, y un **app client público** (sin secret) con `code` + PKCE, `supportedIdentityProviders: ["Google"]`, flujos de password deshabilitados y callbacks `http://localhost:3000/auth/callback` + el Function URL.
- [ ] **Paso 5.4**: Definir la Lambda con `NodejsFunction` (Node 22, `arm64`, 256 MB, timeout 10 s, `AWS_NODEJS_CONNECTION_REUSE_ENABLED=1`) y env `USER_POOL_ID`, `USER_POOL_CLIENT_ID`, `COGNITO_DOMAIN`, `USERS_TABLE`, `SCORES_TABLE` (sin `JWT_SECRET`).
- [ ] **Paso 5.5**: Exponer la Lambda con una **Function URL** (`authType: NONE`; la app valida el JWT). Mismo origen → sin CORS y la cookie `HttpOnly` funciona igual en local y en AWS.
- [ ] **Paso 5.6**: Rol de ejecución con permisos mínimos: `dynamodb:GetItem`, `PutItem`, `UpdateItem`, `Query` sobre las dos tablas (más el rol básico de logs de Lambda).
- [ ] **Paso 5.7**: Crear el **Google IdP fuera de CDK** (`aws cognito-idp create-identity-provider --provider-name Google --provider-type Google --provider-details file://...`), leyendo el secreto de SSM `SecureString` a un archivo `umask 077`; nunca en el template ni en el repo.
- [ ] **Paso 5.8**: Crear `LogGroup` con retención de 7 días (5 GB gratis/mes de CloudWatch Logs).
- [ ] **Paso 5.9**: Crear `infra/deploy.sh` → `cdk deploy --require-approval never --profile ${AWS_PROFILE:-hackaton}` y luego `infra/set-callback.sh` (describe → `jq` → `update-user-pool-client`, porque es full-replace) para agregar el Function URL al callback.
- [ ] **Paso 5.10**: Crear `infra/destroy.sh` → `cdk destroy --force --profile ${AWS_PROFILE:-hackaton}` (las tablas y el User Pool son `DESTROY`).
- [ ] **Paso 5.11**: Crear un **AWS Budget de $5** desde la consola (gratis) con alertas al 50/80/100 %.
- [ ] **Paso 5.12**: Verificación: `cdk synth` genera CloudFormation válido y `cdk deploy` imprime el `FunctionUrl` y los IDs de Cognito.

> **Callback en dos fases**: la Function URL se conoce recién al desplegar y Cognito no acepta wildcards. Por eso el app client nace con el callback de `localhost` y `set-callback.sh` agrega el de producción después. Si volvés a crear la función (URL nueva), corré el script de nuevo.
>
> `shortcut:` el secreto de Google vive en la config del IdP de Cognito y en SSM `SecureString` (gratis); no en el código. Si se filtra, se rota en Google Cloud Console y se recrea el IdP.

---

### Hito 6: Despliegue en AWS y Verificación Final
- [ ] **Paso 6.1**: Ejecutar `bash infra/deploy.sh` y copiar el `FunctionUrl` y los IDs de Cognito del output.
- [ ] **Paso 6.2**: En Google Cloud Console crear el OAuth Client (Web) con redirect URI `https://<cognito-domain>/oauth2/idpresponse`; guardar `client_id`/`client_secret` en SSM `SecureString` (nunca en el repo).
- [ ] **Paso 6.3**: Crear el IdP Google en Cognito con `--provider-details file://...` (archivo `umask 077`), mapear `email`/`name` y agregarlo a `supported_identity_providers` del app client.
- [ ] **Paso 6.4**: Ejecutar `infra/set-callback.sh` para registrar `https://<function-url>/auth/callback` y crear el branding style del Managed Login (`create-managed-login-branding --use-cognito-provided-values`).
- [ ] **Paso 6.5**: Verificar que el stack inyecta `USER_POOL_ID`, `USER_POOL_CLIENT_ID`, `COGNITO_DOMAIN`, `USERS_TABLE` y `SCORES_TABLE` (no hay instancia ni `DATABASE_URL`).
- [ ] **Paso 6.6**: Smoke test: `curl -fsS https://<id>.lambda-url.us-east-2.on.aws/api/health` → `{"status":"ok"}`.
- [ ] **Paso 6.7**: Verificación E2E remota: abrir la URL → "Continuar con Google" → login → jugar → responder por categoría → score → leaderboard; revisar ítems en DynamoDB y logs en CloudWatch.
- [ ] **Paso 6.8**: Al terminar: `bash infra/destroy.sh`, confirmar 0 tablas / 0 Lambdas / 0 User Pools y borrar el bucket de bootstrap si no se reutiliza. El OAuth Client de Google y el parámetro SSM se limpian aparte.

---

## 6. Scripts de Verificación Automatizada (`package.json`)

```json
{
  "name": "aws-snake-hackathon",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node server.js",
    "test": "node --test test/**/*.test.js",
    "test:core": "node --test test/snake-core.test.js test/public-questions.test.js",
    "test:api": "node --test test/api.test.js",
    "test:e2e": "playwright test",
    "lint": "eslint .",
    "deploy": "bash infra/deploy.sh",
    "auth:callback": "bash infra/set-callback.sh",
    "destroy": "bash infra/destroy.sh",
    "smoke": "curl -fsS \"$FUNCTION_URL/api/health\"",
    "verify:hito0": "npm run test:core",
    "verify:hito1": "npm run test:core && npm run test:api",
    "verify:hito2": "npm run test:e2e -- --grep=auth",
    "verify:hito3": "npm run test:e2e -- --grep=leaderboard",
    "verify:all": "npm run verify:hito0 && npm run verify:hito1 && npm run verify:hito2 && npm run verify:hito3"
  }
}
```

---

## 7. Checkpoints de Calidad (Definition of Done)

| Checkpoint | Herramienta | Umbral Requerido |
|------------|-------------|------------------|
| Tests unitarios core | `node --test` | 100% pass |
| Cobertura de código | `c8` / `node --test` | > 90% en lógica pura |
| Sintaxis y tipos | `node --check` | 0 errores en todos los JS |
| E2E | Playwright | Login → Selección Tema → Juego → Score → Leaderboard |
| Seguridad | `npm audit` | 0 vulnerabilidades altas/críticas |
| Auth | `aws-jwt-verify` | JWT de Cognito válido (`iss`/`aud`/`exp`); sin passwords ni secretos propios |
| Costo | AWS Budgets | ≤ $5/mes y 0 recursos en reposo (sin EC2/RDS/NAT) |

---

## 8. Estimación de Costos AWS (Free Tier)

| Recurso | Configuración | Free tier | Costo 48 h | Costo 30 días |
|---------|---------------|-----------|------------|---------------|
| Lambda | 1 función, 256 MB, arm64 | 1M req + 400k GB-s/mes | **$0** | **$0** |
| Function URL | HTTPS incluido | Sin cargo | **$0** | **$0** |
| DynamoDB | 2 tablas on-demand, < 1 MB | 25 GB; on-demand se cobra por request | **~$0** | **< $0.10** |
| S3 (assets CDK) | < 100 MB | 5 GB (12 meses) | **$0** | **~$0.01** |
| Cognito | 1 User Pool, Essentials | 10.000 MAU/mes (no expira) | **$0** | **$0** |
| CloudWatch Logs | retención 7 días | 5 GB/mes | **$0** | **$0** |
| **Total** | | | **~$0** | **< $0.50** |

**Lo que se descartó para llegar a $0:**

| Recurso | Costo real | Alternativa |
|---------|------------|-------------|
| EC2 `t3.micro` 24/7 + IPv4 | ~$11/mes | Lambda (escala a cero) |
| RDS `db.t4g.micro` 24/7 | ~$12/mes | DynamoDB on-demand |
| Aurora Serverless v2 | mínimo 0.5 ACU ≈ $43/mes | DynamoDB |
| NAT Gateway | ~$32/mes si Lambda va en VPC | Lambda sin VPC |
| AWS Budget | $0 (siempre gratis) | — |

> **Free tier nuevo**: es credit-based ($100 + hasta $100 extra por actividades, ~6 meses). Los servicios elegidos consumen centavos, así que el crédito rinde todo el hackathon. Budget de **$5** con alertas en 50/80/100 % para detectar cualquier recurso encendido por error.
>
> **Cognito**: gratis hasta 10.000 MAU/mes (los logins con Google cuentan). Arriba de eso, Essentials cobra ~$0.015/MAU: 100.000 usuarios ≈ $1.350/mes. Para el hackathon, $0.
>
> **Restricción del sandbox**: el SCP de la Organization deniega EC2/RDS/Lambda/CloudFormation fuera de `us-east-2`. Usa siempre `AWS_REGION=us-east-2` y evita regiones extra.

---

## 9. Próxima Acción Inmediata

> **Hito 1 (portar el backend)**: sobre el `server.js` actual, crear `src/store/` (memoria + DynamoDB), cambiar `requireAuth` a `aws-jwt-verify` y reemplazar `/api/register|login` por `/auth/login|callback`. Después Hito 5 (`infra/` con CDK: User Pool + Lambda + DynamoDB) para desplegar a `us-east-2`.

> **Repo**: `main` quedó sincronizado con `origin/main` (Hitos 0–4) + un commit que saca `node_modules`, la base local y los artefactos de test del índice, y agrega `.gitignore` + este plan. Falta `git push`.