import { TOOLBOX_ITEMS, type ComponentKind } from '../types'

/** MIME-ish key used to pass the dragged component kind through the drag event. */
export const DND_KIND = 'application/grafit-kind'

/** Left sidebar listing the draggable component palette. */
export default function Toolbox() {
  const onDragStart = (event: React.DragEvent, kind: ComponentKind) => {
    event.dataTransfer.setData(DND_KIND, kind)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <aside className="toolbox">
      <h2 className="panel__title">Toolbox</h2>
      <p className="toolbox__hint">Drag a component onto the canvas.</p>

      <div className="toolbox__list">
        {TOOLBOX_ITEMS.map((item) => (
          <div
            key={item.kind}
            className={`toolbox__item toolbox__item--${item.kind}`}
            draggable
            onDragStart={(e) => onDragStart(e, item.kind)}
            title={item.description}
          >
            <span className="toolbox__item-label">{item.label}</span>
            <span className="toolbox__ports">
              {item.hasInput && <span className="dot dot--in" title="input" />}
              {item.hasOutput && <span className="dot dot--out" title="output" />}
            </span>
          </div>
        ))}
      </div>
    </aside>
  )
}
