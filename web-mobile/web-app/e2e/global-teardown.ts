import { FullConfig } from '@playwright/test'

async function globalTeardown(config: FullConfig) {
  try {
    // You can add any global teardown here, like:
    // - Cleanup test data
    // - Close database connections
    // - Remove temporary files

    console.log('🧹 Global teardown completed successfully')
  } catch (error) {
    console.error('❌ Global teardown failed:', error)
    throw error
  }
}

export default globalTeardown
