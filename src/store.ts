import { create } from 'zustand'
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type XYPosition,
} from '@xyflow/react'
import {
  type ComponentData,
  type ComponentKind,
  type ComponentNode,
  type PortSide,
  type SavedDiagram,
  defaultPorts,
  deserializeDiagram,
  makePort,
  serializeDiagram,
  toolboxItem,
} from './types'

let idCounter = 1
const nextId = () => `n${idCounter++}`

export const STORAGE_KEY = 'grafit.diagram'

const HISTORY_LIMIT = 50

interface Snapshot {
  nodes: ComponentNode[]
  edges: Edge[]
}

interface DiagramState {
  nodes: ComponentNode[]
  edges: Edge[]
  selectedNodeId: string | null
  /** Name of the file the diagram was last opened from or saved to. */
  fileName: string | null

  past: Snapshot[]
  future: Snapshot[]

  setFileName: (name: string | null) => void

  onNodesChange: (changes: NodeChange<ComponentNode>[]) => void
  onEdgesChange: (changes: EdgeChange[]) => void
  onConnect: (connection: Connection) => void

  /** Record the current diagram as an undo checkpoint. Call before a change. */
  takeSnapshot: () => void
  undo: () => void
  redo: () => void

  addComponent: (kind: ComponentKind, position: XYPosition) => void
  updateNodeData: (id: string, patch: Partial<ComponentData>) => void
  setSelectedNode: (id: string | null) => void

  addPort: (nodeId: string, side: PortSide) => void
  removePort: (nodeId: string, side: PortSide, portId: string) => void
  updatePort: (nodeId: string, side: PortSide, portId: string, label: string) => void

  /** Delete a single connection (edge) by id. */
  deleteEdge: (id: string) => void
  /** Delete a node together with every edge attached to it. */
  deleteNode: (id: string) => void
  /** Delete whatever is currently selected (nodes + their edges, and selected edges). */
  deleteSelected: () => void

  clear: () => void
  loadDiagram: (saved: SavedDiagram) => void
  /** Merge another diagram into the current one, matching components by name. */
  importAndMerge: (saved: SavedDiagram) => { added: number; merged: number }

  /** Persist the current diagram to localStorage. */
  saveToLocalStorage: () => void
  /** Restore a diagram from localStorage. Returns false if nothing was stored. */
  loadFromLocalStorage: () => boolean
  /** Whether a diagram is currently stored in localStorage. */
  hasLocalSave: () => boolean
}

const defaultName = (kind: ComponentKind) =>
  kind === 'user' ? 'User' : 'Software System'

const snapshot = (s: DiagramState): Snapshot => ({
  nodes: structuredClone(s.nodes),
  edges: structuredClone(s.edges),
})

/** Whether a set of changes is a structural edit worth an undo checkpoint
 * (node/edge removal). Position, selection and dimension changes are skipped —
 * dragging is checkpointed separately at drag-start. */
const isStructural = (changes: { type: string }[]) =>
  changes.some((c) => c.type === 'remove')

export const useDiagramStore = create<DiagramState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  fileName: null,
  past: [],
  future: [],

  setFileName: (name) => set({ fileName: name }),

  takeSnapshot: () => {
    const past = [...get().past, snapshot(get())].slice(-HISTORY_LIMIT)
    set({ past, future: [] })
  },

  undo: () => {
    const { past, future } = get()
    if (past.length === 0) return
    const previous = past[past.length - 1]
    set({
      past: past.slice(0, -1),
      future: [snapshot(get()), ...future].slice(0, HISTORY_LIMIT),
      nodes: previous.nodes,
      edges: previous.edges,
      selectedNodeId: null,
    })
  },

  redo: () => {
    const { past, future } = get()
    if (future.length === 0) return
    const next = future[0]
    set({
      past: [...past, snapshot(get())].slice(-HISTORY_LIMIT),
      future: future.slice(1),
      nodes: next.nodes,
      edges: next.edges,
      selectedNodeId: null,
    })
  },

  onNodesChange: (changes) => {
    if (isStructural(changes)) get().takeSnapshot()
    set({ nodes: applyNodeChanges(changes, get().nodes) })
  },

  onEdgesChange: (changes) => {
    if (isStructural(changes)) get().takeSnapshot()
    set({ edges: applyEdgeChanges(changes, get().edges) })
  },

  onConnect: (connection) => {
    get().takeSnapshot()
    set({
      edges: addEdge(
        { ...connection, type: 'deletable', animated: true },
        get().edges,
      ),
    })
  },

  addComponent: (kind, position) => {
    get().takeSnapshot()
    const id = nextId()
    const node: ComponentNode = {
      id,
      type: kind,
      position,
      data: {
        kind,
        name: defaultName(kind),
        description: '',
        tooltip: toolboxItem(kind).description,
        ...defaultPorts(kind),
      },
    }
    set({ nodes: [...get().nodes, node], selectedNodeId: id })
  },

  updateNodeData: (id, patch) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    })
  },

  setSelectedNode: (id) => set({ selectedNodeId: id }),

  deleteEdge: (id) => {
    get().takeSnapshot()
    set({ edges: get().edges.filter((e) => e.id !== id) })
  },

  deleteNode: (id) => {
    get().takeSnapshot()
    set({
      nodes: get().nodes.filter((n) => n.id !== id),
      edges: get().edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: get().selectedNodeId === id ? null : get().selectedNodeId,
    })
  },

  deleteSelected: () => {
    const { nodes, edges, selectedNodeId } = get()
    const selectedNodeIds = new Set(
      nodes.filter((n) => n.selected).map((n) => n.id),
    )
    const hasSelectedEdges = edges.some((e) => e.selected)
    if (selectedNodeIds.size === 0 && !hasSelectedEdges) return

    get().takeSnapshot()
    set({
      nodes: nodes.filter((n) => !selectedNodeIds.has(n.id)),
      edges: edges.filter(
        (e) =>
          !e.selected &&
          !selectedNodeIds.has(e.source) &&
          !selectedNodeIds.has(e.target),
      ),
      selectedNodeId:
        selectedNodeId && selectedNodeIds.has(selectedNodeId)
          ? null
          : selectedNodeId,
    })
  },

  addPort: (nodeId, side) => {
    get().takeSnapshot()
    const key = side === 'input' ? 'inputs' : 'outputs'
    set({
      nodes: get().nodes.map((n) => {
        if (n.id !== nodeId) return n
        const prefix = side === 'input' ? 'in' : 'out'
        const port = makePort(`${prefix} ${n.data[key].length + 1}`)
        return { ...n, data: { ...n.data, [key]: [...n.data[key], port] } }
      }),
    })
  },

  removePort: (nodeId, side, portId) => {
    get().takeSnapshot()
    const key = side === 'input' ? 'inputs' : 'outputs'
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                [key]: n.data[key].filter((p) => p.id !== portId),
              },
            }
          : n,
      ),
      // Drop any edges that were attached to the removed port.
      edges: get().edges.filter((e) =>
        side === 'output'
          ? !(e.source === nodeId && e.sourceHandle === portId)
          : !(e.target === nodeId && e.targetHandle === portId),
      ),
    })
  },

  updatePort: (nodeId, side, portId, label) => {
    const key = side === 'input' ? 'inputs' : 'outputs'
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                [key]: n.data[key].map((p) =>
                  p.id === portId ? { ...p, label } : p,
                ),
              },
            }
          : n,
      ),
    })
  },

  clear: () => {
    get().takeSnapshot()
    set({ nodes: [], edges: [], selectedNodeId: null, fileName: null })
  },

  loadDiagram: (saved) => {
    const { nodes, edges } = deserializeDiagram(saved)
    // Keep the id counter ahead of any loaded ids so new nodes never collide.
    for (const n of nodes) {
      const num = Number(n.id.replace(/^n/, ''))
      if (Number.isFinite(num) && num >= idCounter) idCounter = num + 1
    }
    // Loading a diagram is a fresh start — discard prior undo history.
    set({ nodes, edges, selectedNodeId: null, past: [], future: [] })
  },

  importAndMerge: (saved) => {
    const incoming = deserializeDiagram(saved)
    get().takeSnapshot()

    // Work on clones so we can fold imported ports into matched nodes in place.
    const nodes = get().nodes.map((n) => structuredClone(n))
    const byName = new Map<string, ComponentNode>()
    for (const n of nodes) byName.set(n.data.name, n)

    const nodeRemap = new Map<string, string>() // imported node id -> kept node id
    const portRemap = new Map<string, string>() // imported port id -> kept port id
    let added = 0
    let merged = 0

    for (const imp of incoming.nodes) {
      const existing = byName.get(imp.data.name)
      if (existing) {
        // Same name → reuse the open diagram's component; fold in its ports.
        merged++
        nodeRemap.set(imp.id, existing.id)
        for (const side of ['inputs', 'outputs'] as const) {
          const labels = new Map(existing.data[side].map((p) => [p.label, p.id]))
          for (const p of imp.data[side]) {
            const match = labels.get(p.label)
            if (match) {
              portRemap.set(p.id, match) // identical port already present
            } else {
              existing.data[side] = [...existing.data[side], p] // new distinct port
              labels.set(p.label, p.id)
            }
          }
        }
      } else {
        // New component → keep it, with a fresh id to avoid collisions.
        added++
        const id = nextId()
        nodeRemap.set(imp.id, id)
        const copy: ComponentNode = { ...imp, id, selected: false }
        nodes.push(copy)
        byName.set(copy.data.name, copy)
      }
    }

    // Dedupe connections by their resolved endpoints (node + port on each side).
    const key = (s: string, sh: string | null, t: string, th: string | null) =>
      `${s}|${sh ?? ''}|${t}|${th ?? ''}`
    const edges = get().edges.map((e) => ({ ...e }))
    const seen = new Set(
      edges.map((e) => key(e.source, e.sourceHandle ?? null, e.target, e.targetHandle ?? null)),
    )

    for (const e of incoming.edges) {
      const source = nodeRemap.get(e.source) ?? e.source
      const target = nodeRemap.get(e.target) ?? e.target
      const sourceHandle =
        (e.sourceHandle && portRemap.get(e.sourceHandle)) ?? e.sourceHandle ?? null
      const targetHandle =
        (e.targetHandle && portRemap.get(e.targetHandle)) ?? e.targetHandle ?? null
      const k = key(source, sourceHandle, target, targetHandle)
      if (seen.has(k)) continue // already present → no duplicate connection
      seen.add(k)
      edges.push({
        id: crypto.randomUUID(),
        source,
        target,
        sourceHandle,
        targetHandle,
        type: 'deletable',
        animated: true,
      })
    }

    set({ nodes, edges, selectedNodeId: null })
    return { added, merged }
  },

  saveToLocalStorage: () => {
    const { nodes, edges } = get()
    const data = serializeDiagram(nodes, edges)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  },

  loadFromLocalStorage: () => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as SavedDiagram
    if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      throw new Error('Stored diagram is corrupt.')
    }
    get().loadDiagram(parsed)
    return true
  },

  hasLocalSave: () => localStorage.getItem(STORAGE_KEY) !== null,
}))
