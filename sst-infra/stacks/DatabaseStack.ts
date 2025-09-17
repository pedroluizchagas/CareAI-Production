import { StackContext, RDS } from 'sst/constructs'

export function DatabaseStack({ stack, app }: StackContext) {
  // RDS Aurora Serverless Database
  const database = new RDS(stack, 'Database', {
    engine: 'postgresql13.12',
    defaultDatabaseName: 'careai',
    scaling: {
      autoPause: 10, // minutes
      minCapacity: 'ACU_1',
      maxCapacity: app.stage === 'prod' ? 'ACU_16' : 'ACU_4',
    },
  })

  // Output important values
  stack.addOutputs({
    DatabaseHost: database.clusterEndpoint.hostname,
    DatabasePort: '5432',
    DatabaseName: 'careai',
    DatabaseSecretArn: database.secretArn,
  })

  return {
    database,
  }
}
