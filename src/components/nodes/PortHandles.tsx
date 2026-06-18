import { Handle, Position, type HandleType } from '@xyflow/react'
import type { Port } from '../../types'

interface Props {
  ports: Port[]
  /** 'source' = output port (right), 'target' = input port (left). */
  type: HandleType
}

/** Renders one React Flow handle per port, evenly spaced along the node edge. */
export default function PortHandles({ ports, type }: Props) {
  const isSource = type === 'source'
  const position = isSource ? Position.Right : Position.Left
  const cls = isSource ? 'port port--out' : 'port port--in'

  return (
    <>
      {ports.map((p, i) => (
        <Handle
          key={p.id}
          id={p.id}
          type={type}
          position={position}
          className={cls}
          style={{ top: `${((i + 1) / (ports.length + 1)) * 100}%` }}
          title={p.label}
        />
      ))}
    </>
  )
}
