import * as cdk from 'aws-cdk-lib/core';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as path from 'path';
import { Construct } from 'constructs';

const REPO_ROOT = path.join(__dirname, '..', '..');
const LOCALHOST_CALLBACK = 'http://localhost:3000/auth/callback';

export class SnakeStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Hito 5.2: contrato del PLAN — on-demand, sin PITR y DESTROY para que
    // `cdk destroy` deje la cuenta en cero.
    const tableDefaults = {
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: false },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    };

    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      ...tableDefaults,
      tableName: 'snake-users',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
    });

    const scoresTable = new dynamodb.Table(this, 'ScoresTable', {
      ...tableDefaults,
      tableName: 'snake-scores',
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
    });

    // Hito 5.3: Managed Login v2 exige el plan Essentials; sin auto-registro.
    const userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: 'snake-hackathon',
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        fullname: { required: false, mutable: true },
      },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const domain = userPool.addDomain('Domain', {
      cognitoDomain: { domainPrefix: `snake-${this.account}` },
      managedLoginVersion: cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN,
    });

    // El provider Google se agrega en `set-callback.sh`: Cognito rechaza un
    // app client que nombre un IdP inexistente y el IdP se crea fuera de CDK.
    const client = userPool.addClient('WebClient', {
      generateSecret: false,
      authFlows: {
        userPassword: false,
        userSrp: false,
        custom: false,
        adminUserPassword: false,
      },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: [LOCALHOST_CALLBACK],
        logoutUrls: ['http://localhost:3000/'],
      },
      refreshTokenRotationGracePeriod: cdk.Duration.seconds(30),
      enableTokenRevocation: true,
    });

    // Hito 5.8: retención de 7 días para no salir del free tier de Logs.
    const logGroup = new logs.LogGroup(this, 'AppLogs', {
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Hito 5.4: una sola Lambda Node 22 arm64 sirve frontend + API.
    const app = new nodejs.NodejsFunction(this, 'App', {
      entry: path.join(REPO_ROOT, 'lambda.js'),
      projectRoot: REPO_ROOT,
      depsLockFilePath: path.join(REPO_ROOT, 'package-lock.json'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      logGroup,
      environment: {
        USER_POOL_ID: userPool.userPoolId,
        USER_POOL_CLIENT_ID: client.userPoolClientId,
        COGNITO_DOMAIN: `https://${domain.domainName}`,
        USERS_TABLE: usersTable.tableName,
        SCORES_TABLE: scoresTable.tableName,
        AWS_NODEJS_CONNECTION_REUSE_ENABLED: '1',
      },
      // lambda.js usa top-level await: ESM obligatorio. Todo se bundlea para
      // no depender de qué trae el runtime de Node 22.
      bundling: { format: nodejs.OutputFormat.ESM, externalModules: ['aws-sdk'], banner: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);' },
    });

    // Hito 5.6: permisos mínimos, solo las operaciones que usa src/store/dynamo.js.
    app.addToRolePolicy(new iam.PolicyStatement({
      actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:Query'],
      resources: [usersTable.tableArn, scoresTable.tableArn],
    }));

    // Hito 5.5: Function URL sin auth de IAM; la app valida el JWT de Cognito.
    const fnUrl = app.addFunctionUrl({ authType: lambda.FunctionUrlAuthType.NONE });

    new cdk.CfnOutput(this, 'FunctionUrl', { value: fnUrl.url });
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: client.userPoolClientId });
    new cdk.CfnOutput(this, 'CognitoDomain', { value: `https://${domain.domainName}` });
    new cdk.CfnOutput(this, 'UsersTableName', { value: usersTable.tableName });
    new cdk.CfnOutput(this, 'ScoresTableName', { value: scoresTable.tableName });
  }
}
