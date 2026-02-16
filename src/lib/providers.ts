import crypto from 'crypto'

export interface ProviderConfig {
  name: string
  enabled: boolean
  priority: number
  healthCheck?: () => Promise<boolean>
  quotaRemaining?: () => Promise<number>
  latency?: number
}

export interface ProviderRouterConfig<T> {
  providers: Array<{ adapter: T; config: ProviderConfig }>
  workspaceOverrides?: Record<string, string> // workspaceId -> provider name
}

export class ProviderRouter<T> {
  private providers: Array<{ adapter: T; config: ProviderConfig }>
  private workspaceOverrides: Record<string, string>
  private healthCache: Map<string, { healthy: boolean; timestamp: number }> = new Map()
  private latencyCache: Map<string, number> = new Map()
  private circuitBreakers: Map<string, { failures: number; lastFailure: number; open: boolean }> = new Map()
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5
  private readonly CIRCUIT_BREAKER_TIMEOUT = 60000 // 1 minute

  constructor(config: ProviderRouterConfig<T>) {
    this.providers = config.providers.sort((a, b) => a.config.priority - b.config.priority)
    this.workspaceOverrides = config.workspaceOverrides || {}
  }

  async selectProvider(workspaceId?: string): Promise<T> {
    // Check workspace override first
    if (workspaceId && this.workspaceOverrides[workspaceId]) {
      const overrideProvider = this.providers.find(
        (p) => p.config.name === this.workspaceOverrides[workspaceId]
      )
      if (overrideProvider && overrideProvider.config.enabled) {
        if (!this.isCircuitBreakerOpen(overrideProvider.config.name)) {
          return overrideProvider.adapter
        }
      }
    }

    // Select based on health, quota, latency, and circuit breaker
    for (const { adapter, config } of this.providers) {
      if (!config.enabled) continue

      // Check circuit breaker
      if (this.isCircuitBreakerOpen(config.name)) {
        continue
      }

      // Check health
      if (config.healthCheck) {
        const isHealthy = await this.checkHealth(config.name, config.healthCheck)
        if (!isHealthy) {
          this.recordFailure(config.name)
          continue
        }
      }

      // Check quota
      if (config.quotaRemaining) {
        const remaining = await config.quotaRemaining()
        if (remaining <= 0) continue
      }

      return adapter
    }

    // Fallback to first enabled provider (even if circuit breaker is open)
    const firstEnabled = this.providers.find((p) => p.config.enabled)
    if (firstEnabled) {
      return firstEnabled.adapter
    }

    throw new Error('No available providers')
  }

  private isCircuitBreakerOpen(providerName: string): boolean {
    const breaker = this.circuitBreakers.get(providerName)
    if (!breaker) return false

    if (breaker.open) {
      // Check if timeout has passed
      if (Date.now() - breaker.lastFailure > this.CIRCUIT_BREAKER_TIMEOUT) {
        // Reset circuit breaker
        this.circuitBreakers.set(providerName, {
          failures: 0,
          lastFailure: 0,
          open: false,
        })
        return false
      }
      return true
    }

    return false
  }

  private recordFailure(providerName: string): void {
    const breaker = this.circuitBreakers.get(providerName) || {
      failures: 0,
      lastFailure: 0,
      open: false,
    }

    breaker.failures++
    breaker.lastFailure = Date.now()

    if (breaker.failures >= this.CIRCUIT_BREAKER_THRESHOLD) {
      breaker.open = true
    }

    this.circuitBreakers.set(providerName, breaker)
  }

  recordSuccess(providerName: string): void {
    // Reset circuit breaker on success
    this.circuitBreakers.set(providerName, {
      failures: 0,
      lastFailure: 0,
      open: false,
    })
  }

  private async checkHealth(name: string, healthCheck: () => Promise<boolean>): Promise<boolean> {
    const cached = this.healthCache.get(name)
    if (cached && Date.now() - cached.timestamp < 60000) {
      // Cache for 1 minute
      return cached.healthy
    }

    try {
      const healthy = await healthCheck()
      this.healthCache.set(name, { healthy, timestamp: Date.now() })
      return healthy
    } catch {
      this.healthCache.set(name, { healthy: false, timestamp: Date.now() })
      return false
    }
  }

  async selectProviderWithFallback(
    workspaceId: string | undefined,
    operation: (adapter: T) => Promise<any>
  ): Promise<any> {
    const errors: Error[] = []
    let lastProviderName: string | null = null

    // Try primary provider
    try {
      const primary = await this.selectProvider(workspaceId)
      const providerName = this.providers.find((p) => p.adapter === primary)?.config.name || 'unknown'
      lastProviderName = providerName
      const result = await operation(primary)
      this.recordSuccess(providerName)
      return result
    } catch (error) {
      if (lastProviderName) {
        this.recordFailure(lastProviderName)
      }
      errors.push(error instanceof Error ? error : new Error(String(error)))
    }

    // Try fallback providers
    for (const { adapter, config } of this.providers) {
      if (!config.enabled) continue
      if (this.isCircuitBreakerOpen(config.name)) continue

      try {
        const result = await operation(adapter)
        this.recordSuccess(config.name)
        return result
      } catch (error) {
        this.recordFailure(config.name)
        errors.push(error instanceof Error ? error : new Error(String(error)))
      }
    }

    throw new Error(`All providers failed: ${errors.map((e) => e.message).join(', ')}`)
  }
}

// Helper to generate prompt hash for reproducibility
export function generatePromptHash(topic: string, provider: string, model: string): string {
  const data = `${topic}:${provider}:${model}`
  return crypto.createHash('sha256').update(data).digest('hex')
}
