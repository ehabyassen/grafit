import { type NodeProps } from '@xyflow/react'
import type { ComponentNode } from '../../types'
import PortHandles from './PortHandles'

/** Software System component: one or more input ports (left) and output ports (right). */
export default function SoftwareSystemNode({
  data,
  selected,
}: NodeProps<ComponentNode>) {
  return (
    <div
      className={`node node--system${selected ? ' node--selected' : ''}`}
      title={data.tooltip || undefined}
      style={{
        minHeight: Math.max(64, Math.max(data.inputs.length, data.outputs.length) * 28),
      }}
    >
      <div className="node__badge">SYSTEM</div>
      <div className="node__name">{data.name}</div>
      {data.description && <div className="node__desc">{data.description}</div>}

      <PortHandles ports={data.inputs} type="target" />
      <PortHandles ports={data.outputs} type="source" />
    </div>
  )
}
