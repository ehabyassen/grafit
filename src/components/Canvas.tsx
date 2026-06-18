import { useCallback, useMemo, useRef } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  useReactFlow,
  type NodeMouseHandler,
} from '@xyflow/react'
import { useDiagramStore } from '../store'
import { type ComponentKind, type ComponentNode } from '../types'
import { DND_KIND } from './Toolbox'
import UserNode from './nodes/UserNode'
import SoftwareSystemNode from './nodes/SoftwareSystemNode'
import DeletableEdge from './edges/DeletableEdge'

/** The central drawing surface: React Flow plus drag-and-drop from the toolbox. */
export default function Canvas() {
  const wrapper = useRef<HTMLDivElement>(null)
  const { screenToFlowPosition } = useReactFlow()

  const nodes = useDiagramStore((s) => s.nodes)
  const edges = useDiagramStore((s) => s.edges)
  const onNodesChange = useDiagramStore((s) => s.onNodesChange)
  const onEdgesChange = useDiagramStore((s) => s.onEdgesChange)
  const onConnect = useDiagramStore((s) => s.onConnect)
  const addComponent = useDiagramStore((s) => s.addComponent)
  const setSelectedNode = useDiagramStore((s) => s.setSelectedNode)
  const takeSnapshot = useDiagramStore((s) => s.takeSnapshot)

  const nodeTypes = useMemo(
    () => ({ user: UserNode, 'software-system': SoftwareSystemNode }),
    [],
  )
  const edgeTypes = useMemo(() => ({ deletable: DeletableEdge }), [])

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const kind = event.dataTransfer.getData(DND_KIND) as ComponentKind
      if (kind !== 'user' && kind !== 'software-system') return

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      addComponent(kind, position)
    },
    [screenToFlowPosition, addComponent],
  )

  const onNodeClick: NodeMouseHandler<ComponentNode> = useCallback(
    (_event, node) => setSelectedNode(node.id),
    [setSelectedNode],
  )

  const onPaneClick = useCallback(
    () => setSelectedNode(null),
    [setSelectedNode],
  )

  // Checkpoint once at the start of a drag so the whole move is one undo step.
  const onNodeDragStart = useCallback(() => takeSnapshot(), [takeSnapshot])

  return (
    <div className="canvas" ref={wrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDragStart={onNodeDragStart}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        fitView
        minZoom={0.2}
        maxZoom={3}
        deleteKeyCode={null}
        defaultEdgeOptions={{ type: 'deletable', animated: true }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
      </ReactFlow>
    </div>
  )
}
