'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface LineageNode {
  id: string
  type: string
  label: string
  metadata?: any
}

interface LineageEdge {
  from: string
  to: string
  reason: string
}

export default function WorkflowGraphPage() {
  const params = useParams()
  const jobId = params.jobId as string
  const [nodes, setNodes] = useState<LineageNode[]>([])
  const [edges, setEdges] = useState<LineageEdge[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchGraph()
  }, [jobId])

  const fetchGraph = async () => {
    try {
      const response = await fetch(`/api/workflows/${jobId}`)
      if (response.ok) {
        const data = await response.json()
        
        // Build graph from workflow data
        const graphNodes: LineageNode[] = []
        const graphEdges: LineageEdge[] = []

        // Add story node
        graphNodes.push({
          id: `story-${data.story.id}`,
          type: 'story',
          label: data.story.title || data.story.topic,
        })

        // Add scene nodes
        const scenesResponse = await fetch(`/api/stories/${data.story.id}`)
        if (scenesResponse.ok) {
          const storyData = await scenesResponse.json()
          
          storyData.scenes?.forEach((scene: any) => {
            graphNodes.push({
              id: `scene-${scene.id}`,
              type: 'scene',
              label: `Scene ${scene.order}`,
            })

            // Connect story to scene
            graphEdges.push({
              from: `story-${data.story.id}`,
              to: `scene-${scene.id}`,
              reason: 'contains',
            })

            // Add asset nodes
            scene.assets?.forEach((asset: any) => {
              graphNodes.push({
                id: `asset-${asset.id}`,
                type: asset.type.toLowerCase(),
                label: asset.type,
              })

              graphEdges.push({
                from: `scene-${scene.id}`,
                to: `asset-${asset.id}`,
                reason: 'generates',
              })
            })
          })
        }

        // Fetch lineage for assets
        for (const node of graphNodes.filter((n) => n.id.startsWith('asset-'))) {
          const assetId = node.id.replace('asset-', '')
          try {
            const lineageResponse = await fetch(`/api/assets/${assetId}/lineage`)
            if (lineageResponse.ok) {
              const lineage = await lineageResponse.json()
              
              lineage.parents?.forEach((parent: any) => {
                graphEdges.push({
                  from: `asset-${parent.parentAsset.id}`,
                  to: node.id,
                  reason: parent.reason,
                })
              })
            }
          } catch (error) {
            // Ignore errors for individual assets
          }
        }

        setNodes(graphNodes)
        setEdges(graphEdges)
      }
    } catch (error) {
      console.error('Error fetching graph:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading graph...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Workflow Graph</h1>
          <Link
            href={`/workflows/${jobId}`}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Back to Workflow
          </Link>
        </div>

        {/* Simple graph visualization */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded">
                <div className="text-sm text-gray-600 dark:text-gray-400">Nodes</div>
                <div className="text-2xl font-bold">{nodes.length}</div>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded">
                <div className="text-sm text-gray-600 dark:text-gray-400">Edges</div>
                <div className="text-2xl font-bold">{edges.length}</div>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded">
                <div className="text-sm text-gray-600 dark:text-gray-400">Types</div>
                <div className="text-2xl font-bold">
                  {new Set(nodes.map((n) => n.type)).size}
                </div>
              </div>
            </div>

            {/* Node list */}
            <div>
              <h2 className="text-xl font-bold mb-4">Nodes</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {nodes.map((node) => (
                  <div
                    key={node.id}
                    className={`p-3 rounded border ${
                      node.type === 'story'
                        ? 'bg-blue-100 dark:bg-blue-900/30 border-blue-300'
                        : node.type === 'scene'
                        ? 'bg-green-100 dark:bg-green-900/30 border-green-300'
                        : 'bg-gray-100 dark:bg-gray-700 border-gray-300'
                    }`}
                  >
                    <div className="text-sm font-semibold">{node.label}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">{node.type}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Edge list */}
            <div>
              <h2 className="text-xl font-bold mb-4">Relationships</h2>
              <div className="space-y-2">
                {edges.map((edge, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-gray-50 dark:bg-gray-900 rounded border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono">{edge.from}</span>
                      <span className="text-gray-400">→</span>
                      <span className="text-sm font-mono">{edge.to}</span>
                      <span className="ml-auto px-2 py-1 bg-blue-100 dark:bg-blue-900/30 rounded text-xs">
                        {edge.reason}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-sm text-gray-600 dark:text-gray-400">
          <p>
            Note: This is a simplified graph view. For a full interactive visualization,
            integrate a graph library like D3.js, Cytoscape, or vis.js.
          </p>
        </div>
      </div>
    </div>
  )
}
