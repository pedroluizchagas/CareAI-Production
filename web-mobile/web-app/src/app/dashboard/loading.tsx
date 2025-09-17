import { motion } from 'framer-motion'

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-dark-50 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="text-center space-y-6"
      >
        <div className="relative">
          <div className="w-16 h-16 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-purple-500/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 animate-spin"></div>
            <div
              className="absolute inset-0 rounded-full border-4 border-transparent border-r-emerald-500/50 animate-spin"
              style={{ animationDelay: '0.3s', animationDuration: '1.5s' }}
            ></div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl font-bold text-dark-600">
            Carregando Dashboard
          </h2>
          <p className="text-dark-500">Preparando seus dados...</p>
        </div>

        {/* Skeleton placeholders */}
        <div className="max-w-4xl mx-auto space-y-4 mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="glass-effect rounded-xl p-4 animate-pulse"
              >
                <div className="h-4 bg-dark-300/50 rounded mb-2"></div>
                <div className="h-8 bg-dark-300/30 rounded mb-2"></div>
                <div className="h-2 bg-dark-300/20 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
