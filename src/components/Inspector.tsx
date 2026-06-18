import { useDiagramStore } from '../store'
import { toolboxItem, type Port, type PortSide } from '../types'

/** Editor for one side's ports (inputs or outputs) of the selected node. */
function PortList({
  nodeId,
  side,
  ports,
}: {
  nodeId: string
  side: PortSide
  ports: Port[]
}) {
  const addPort = useDiagramStore((s) => s.addPort)
  const removePort = useDiagramStore((s) => s.removePort)
  const updatePort = useDiagramStore((s) => s.updatePort)
  const takeSnapshot = useDiagramStore((s) => s.takeSnapshot)

  return (
    <div className="ports-editor">
      <div className="ports-editor__head">
        <span>{side === 'input' ? 'Inputs' : 'Outputs'}</span>
        <button className="btn-mini" onClick={() => addPort(nodeId, side)}>
          + Add
        </button>
      </div>

      {ports.length === 0 && <div className="ports-editor__empty">No ports</div>}

      {ports.map((p) => (
        <div className="port-row" key={p.id}>
          <span className={`dot dot--${side === 'input' ? 'in' : 'out'}`} />
          <input
            value={p.label}
            onFocus={() => takeSnapshot()}
            onChange={(e) => updatePort(nodeId, side, p.id, e.target.value)}
          />
          <button
            className="btn-mini btn-mini--danger"
            title="Remove port"
            onClick={() => removePort(nodeId, side, p.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  )
}

/** Right sidebar: configure the selected component's metadata and ports. */
export default function Inspector() {
  const selectedId = useDiagramStore((s) => s.selectedNodeId)
  const node = useDiagramStore((s) =>
    s.nodes.find((n) => n.id === s.selectedNodeId),
  )
  const updateNodeData = useDiagramStore((s) => s.updateNodeData)
  const takeSnapshot = useDiagramStore((s) => s.takeSnapshot)
  const deleteNode = useDiagramStore((s) => s.deleteNode)

  if (!node || !selectedId) {
    return (
      <aside className="inspector">
        <h2 className="panel__title">Inspector</h2>
        <p className="inspector__empty">Select a component to edit its details.</p>
      </aside>
    )
  }

  const item = toolboxItem(node.data.kind)

  return (
    <aside className="inspector">
      <h2 className="panel__title">Inspector</h2>

      <div className="inspector__type">
        <span className={`type-chip type-chip--${node.data.kind}`}>
          {item.label}
        </span>
        <span className="inspector__ports">
          {node.data.inputs.length} in · {node.data.outputs.length} out
        </span>
      </div>

      <label className="field">
        <span>Name</span>
        <input
          value={node.data.name}
          onFocus={() => takeSnapshot()}
          onChange={(e) => updateNodeData(selectedId, { name: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          rows={4}
          value={node.data.description}
          onFocus={() => takeSnapshot()}
          onChange={(e) =>
            updateNodeData(selectedId, { description: e.target.value })
          }
        />
      </label>

      <label className="field">
        <span>Tooltip text</span>
        <input
          value={node.data.tooltip}
          onFocus={() => takeSnapshot()}
          onChange={(e) => updateNodeData(selectedId, { tooltip: e.target.value })}
        />
      </label>

      {item.hasInput && (
        <PortList nodeId={selectedId} side="input" ports={node.data.inputs} />
      )}
      <PortList nodeId={selectedId} side="output" ports={node.data.outputs} />

      <button
        className="inspector__delete"
        onClick={() => deleteNode(selectedId)}
      >
        Delete component
      </button>
      <p className="inspector__hint">Or press Delete / Backspace.</p>

      <div className="inspector__meta">
        <div>id: {node.id}</div>
        <div>
          x: {Math.round(node.position.x)} · y: {Math.round(node.position.y)}
        </div>
      </div>
    </aside>
  )
}
