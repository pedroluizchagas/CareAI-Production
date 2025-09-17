import { StackContext, Api, use } from 'sst/constructs'
import { DatabaseStack } from './DatabaseStack'

export function ApiStack({ stack, app }: StackContext) {
  // Get database from DatabaseStack
  const { database } = use(DatabaseStack)

  // API Gateway for REST endpoints
  const api = new Api(stack, 'Api', {
    routes: {
      'GET /health': 'functions/health.handler',
      'POST /api/chat': 'functions/chat.handler',
      'GET /api/tasks': 'functions/tasks.handler',
      'POST /api/tasks': 'functions/tasks.handler',
    },
  })

  // Output important values
  stack.addOutputs({
    ApiEndpoint: api.url,
    DatabaseHost: database.clusterEndpoint.hostname,
    DatabaseSecretArn: database.secretArn,
  })

  return {
    api,
    database,
  }
}
