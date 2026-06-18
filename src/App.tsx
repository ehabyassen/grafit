import { useEffect } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import MenuBar from './components/MenuBar'
import Toolbox from './components/Toolbox'
import Canvas from './components/Canvas'
import Inspector from './components/Inspector'
import { useDiagramStore } from './store'
import './App.css'

export default function App() {
  const fileName = useDiagramStore((s) => s.fileName)

  useEffect(() => {
    document.title = fileName
      ? `${fileName} — grafit`
      : 'grafit — system diagram editor'
  }, [fileName])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Let inputs handle their own native editing while typing.
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return

      // Delete / Backspace removes the current selection (nodes + their edges).
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        useDiagramStore.getState().deleteSelected()
        return
      }

      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        useDiagramStore.getState().undo()
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault()
        useDiagramStore.getState().redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <ReactFlowProvider>
      <div className="app">
        <MenuBar />
        <div className="app__body">
          <Toolbox />
          <Canvas />
          <Inspector />
        </div>
      </div>
    </ReactFlowProvider>
  )
}
