import { SSTConfig } from 'sst'
import { DatabaseStack } from './stacks/DatabaseStack'
import { ApiStack } from './stacks/ApiStack'

export default {
  config(_input) {
    return {
      name: 'careai',
      region: 'us-east-1',
    }
  },
  stacks(app) {
    app.stack(DatabaseStack).stack(ApiStack)
  },
} satisfies SSTConfig
