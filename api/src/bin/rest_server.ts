import { AppError, ErrorCode } from '@artisancode/types'
import { AppEnv } from '@artisancode/types'
import { Hono } from 'hono'

import { createSetupRepo } from '@/adapter/secondary/repository/setup/setup.repo'
import { corsMiddleware } from '@/common/middlewares/cors'
import { errorHandler } from '@/common/middlewares/error_handler'
import { httpSpan } from '@/common/middlewares/http_span'
import { rawBody } from '@/common/middlewares/raw_body'
import { requestLogger } from '@/common/middlewares/request_logger'
import { traceContext } from '@/common/middlewares/trace_context'
import { env } from '@/config/env'
import logger from '@/config/logger'
import { createSetupUsecase } from '@/modules/setup/setup.usecase'
import restRouter from '@/routes/rest'

class RESTServer {
  server: ReturnType<typeof Bun.serve>
  constructor() {
    const app = new Hono<AppEnv>()

    // CORS middleware
    app.use('*', corsMiddleware)

    // Body parser with rawBody capture for webhooks
    app.use('*', rawBody)

    // Extract trace context from incoming requests
    app.use('*', traceContext)

    // OpenTelemetry span per request
    app.use('*', httpSpan())

    // Request logger
    app.use('*', requestLogger)

    // Mount routes
    app.route('/api', restRouter)

    // Not found handler
    app.notFound((c) => {
      throw new AppError(ErrorCode.NOT_FOUND, `Route not found: ${c.req.method} ${c.req.url}`)
    })

    // Error handler
    app.onError(errorHandler)

    this.server = Bun.serve({
      fetch: app.fetch,
      port: env.REST.PORT,
      // Bun's default is 10s, which cuts long requests such as Excel imports
      // (one DB round trip per row); 255s is the maximum Bun allows.
      idleTimeout: 255,
    })
  }

  public async listen() {
    logger.info(`Server running on port ${env.REST.PORT} using ${env.APP_LOGGER} logger`)
    try {
      const setupUsecase = createSetupUsecase(createSetupRepo())
      await setupUsecase.initSetupTokenIfNeeded()
    } catch (error) {
      logger.error('Failed to initialize setup token', { error })
    }
  }
}

export default RESTServer
