import type { Node, Edge } from '@xyflow/react'

/** The two kinds of components a diagram can contain. */
export type ComponentKind = 'user' | 'software-system'

export type PortSide = 'input' | 'output'

/** A single connection point on a component. Edges reference a port by `id`. */
export interface Port {
  id: string
  label: string
}

export const makePort = (label: string): Port => ({
  id: crypto.randomUUID(),
  label,
})

/** The starting ports a freshly-dropped component of a given kind gets. */
export function defaultPorts(kind: ComponentKind): {
  inputs: Port[]
  outputs: Port[]
} {
  if (kind === 'user') {
    return { inputs: [], outputs: [makePort('out 1')] }
  }
  return { inputs: [makePort('in 1')], outputs: [makePort('out 1')] }
}

/** Metadata carried by every node, edited via the Inspector and persisted to JSON. */
export interface ComponentData extends Record<string, unknown> {
  kind: ComponentKind
  name: string
  description: string
  tooltip: string
  inputs: Port[]
  outputs: Port[]
}

/** React Flow node specialised to our component data. */
export type ComponentNode = Node<ComponentData>

/** Catalogue entry shown in the toolbox. */
export interface ToolboxItem {
  kind: ComponentKind
  label: string
  description: string
  /** Whether this component exposes an input (target) port. */
  hasInput: boolean
  /** Whether this component exposes an output (source) port. */
  hasOutput: boolean
}

export const TOOLBOX_ITEMS: ToolboxItem[] = [
  {
    kind: 'user',
    label: 'User',
    description: 'An actor that initiates interactions. Output only.',
    hasInput: false,
    hasOutput: true,
  },
  {
    kind: 'software-system',
    label: 'Software System',
    description: 'A system that receives and sends data. Input and output.',
    hasInput: true,
    hasOutput: true,
  },
]

export function toolboxItem(kind: ComponentKind): ToolboxItem {
  const item = TOOLBOX_ITEMS.find((i) => i.kind === kind)
  if (!item) throw new Error(`Unknown component kind: ${kind}`)
  return item
}

/* ---- Serialised on-disk format (.json) ---- */

export interface SavedNode {
  id: string
  kind: ComponentKind
  name: string
  description: string
  tooltip: string
  x: number
  y: number
  inputs: Port[]
  outputs: Port[]
}

export interface SavedEdge {
  id: string
  source: string
  target: string
  sourceHandle: string | null
  targetHandle: string | null
}

export interface SavedDiagram {
  version: 1
  nodes: SavedNode[]
  edges: SavedEdge[]
}

export function serializeDiagram(nodes: ComponentNode[], edges: Edge[]): SavedDiagram {
  return {
    version: 1,
    nodes: nodes.map((n) => ({
      id: n.id,
      kind: n.data.kind,
      name: n.data.name,
      description: n.data.description,
      tooltip: n.data.tooltip,
      x: n.position.x,
      y: n.position.y,
      inputs: n.data.inputs,
      outputs: n.data.outputs,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
    })),
  }
}

export function deserializeDiagram(saved: SavedDiagram): {
  nodes: ComponentNode[]
  edges: Edge[]
} {
  const nodes: ComponentNode[] = saved.nodes.map((n) => {
    const fallback = defaultPorts(n.kind)
    return {
      id: n.id,
      type: n.kind,
      position: { x: n.x, y: n.y },
      data: {
        kind: n.kind,
        name: n.name,
        description: n.description,
        tooltip: n.tooltip,
        inputs: n.inputs ?? fallback.inputs,
        outputs: n.outputs ?? fallback.outputs,
      },
    }
  })
  const edges: Edge[] = saved.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? null,
    targetHandle: e.targetHandle ?? null,
    type: 'deletable',
    animated: true,
  }))
  return { nodes, edges }
}
