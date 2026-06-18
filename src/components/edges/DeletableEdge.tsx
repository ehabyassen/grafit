import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react'
import { useDiagramStore } from '../../store'

/** An edge that shows a ✕ button at its midpoint for deleting the connection. */
export default function DeletableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  selected,
}: EdgeProps) {
  const deleteEdge = useDiagramStore((s) => s.deleteEdge)

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />
      <EdgeLabelRenderer>
        <button
          className={`edge-delete nodrag nopan${selected ? ' edge-delete--visible' : ''}`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
          title="Delete connection"
          onClick={(e) => {
            e.stopPropagation()
            deleteEdge(id)
          }}
        >
          ✕
        </button>
      </EdgeLabelRenderer>
    </>
  )
}
