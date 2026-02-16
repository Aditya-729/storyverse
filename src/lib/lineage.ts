import { prisma } from './prisma'

export type LineageReason = 'REGENERATED' | 'EDITED' | 'MERGED' | 'RERUN'

export async function createAssetLineage(
  parentAssetId: string,
  derivedAssetId: string,
  reason: LineageReason
): Promise<void> {
  try {
    await prisma.assetLineage.create({
      data: {
        parentAssetId,
        derivedAssetId,
        reason,
      },
    })
  } catch (error) {
    // Ignore duplicate lineage entries
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return
    }
    console.error('Failed to create asset lineage:', error)
  }
}

export async function getAssetLineage(assetId: string) {
  // Get all parent assets (what this asset was derived from)
  const parents = await prisma.assetLineage.findMany({
    where: { derivedAssetId: assetId },
    include: {
      parentAsset: {
        include: {
          story: {
            select: {
              id: true,
              title: true,
              topic: true,
            },
          },
          scene: {
            select: {
              id: true,
              order: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  // Get all child assets (what was derived from this asset)
  const children = await prisma.assetLineage.findMany({
    where: { parentAssetId: assetId },
    include: {
      derivedAsset: {
        include: {
          story: {
            select: {
              id: true,
              title: true,
              topic: true,
            },
          },
          scene: {
            select: {
              id: true,
              order: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return {
    parents,
    children,
    fullChain: await buildLineageChain(assetId),
  }
}

async function buildLineageChain(assetId: string, visited: Set<string> = new Set()): Promise<any[]> {
  if (visited.has(assetId)) {
    return [] // Prevent cycles
  }
  visited.add(assetId)

  const asset = await prisma.asset.findUnique({
    where: { id: assetId },
    include: {
      story: {
        select: {
          id: true,
          title: true,
        },
      },
      scene: {
        select: {
          id: true,
          order: true,
        },
      },
    },
  })

  if (!asset) return []

  const parents = await prisma.assetLineage.findMany({
    where: { derivedAssetId: assetId },
  })

  const chain: any[] = [asset]

  for (const lineage of parents) {
    const parentChain = await buildLineageChain(lineage.parentAssetId, visited)
    chain.unshift(...parentChain)
  }

  return chain
}
