import { prisma } from './prisma'
import crypto from 'crypto'

export async function fireWebhook(
  userId: string,
  event: string,
  payload: Record<string, any>
): Promise<void> {
  const webhooks = await prisma.webhook.findMany({
    where: {
      userId,
      event,
      isActive: true,
    },
  })

  const promises = webhooks.map(async (webhook) => {
    try {
      const signature = webhook.secret
        ? crypto
            .createHmac('sha256', webhook.secret)
            .update(JSON.stringify(payload))
            .digest('hex')
        : null

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(signature && { 'X-Webhook-Signature': signature }),
        },
        body: JSON.stringify({
          event,
          data: payload,
          timestamp: new Date().toISOString(),
        }),
      })

      if (!response.ok) {
        console.error(`Webhook delivery failed for ${webhook.url}: ${response.status}`)
      }
    } catch (error) {
      console.error(`Webhook delivery error for ${webhook.url}:`, error)
    }
  })

  await Promise.allSettled(promises)
}
