#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { SnakeStack } from '../lib/snake-stack';

const app = new cdk.App();

// El SCP del sandbox solo permite desplegar en us-east-2.
new SnakeStack(app, 'SnakeStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-2' },
  description: 'AWS Snake Hackathon: Lambda + DynamoDB + Cognito (free tier)',
});
