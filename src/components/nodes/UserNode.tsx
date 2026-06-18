import { type NodeProps } from '@xyflow/react'
import type { ComponentNode } from '../../types'
import PortHandles from './PortHandles'

/** User component: drawn as a human mascot, with output ports on the right. */
export default function UserNode({ data, selected }: NodeProps<ComponentNode>) {
  return (
    <div
      className={`node node--user${selected ? ' node--selected' : ''}`}
      title={data.tooltip || undefined}
      style={{ minHeight: Math.max(72, data.outputs.length * 28) }}
    >
      <svg
        className="user-figure"
        viewBox="0 0 48 60"
        width="44"
        height="55"
        aria-hidden="true"
      >
        {/* shoulders / torso */}
        <path
          className="user-figure__body"
          d="M4 56 C4 36 16 28 24 28 C32 28 44 36 44 56 Z"
        />
        {/* head */}
        <circle className="user-figure__head" cx="24" cy="14" r="11" />
        {/* face */}
        <circle className="user-figure__eye" cx="20" cy="13" r="1.6" />
        <circle className="user-figure__eye" cx="28" cy="13" r="1.6" />
        <path
          className="user-figure__smile"
          d="M19.5 17.5 Q24 21.5 28.5 17.5"
        />
      </svg>

      <div className="node__name">{data.name}</div>
      {data.description && <div className="node__desc">{data.description}</div>}

      <PortHandles ports={data.outputs} type="source" />
    </div>
  )
}
