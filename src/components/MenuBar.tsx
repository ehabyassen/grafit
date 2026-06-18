import { useRef } from 'react'
import { useReactFlow } from '@xyflow/react'
import { useDiagramStore } from '../store'
import {
  serializeDiagram,
  type SavedDiagram,
} from '../types'

/** Top menu bar: new / save / open, browser storage, undo-redo, and zoom. */
export default function MenuBar() {
  const fileInput = useRef<HTMLInputElement>(null)
  const mergeInput = useRef<HTMLInputElement>(null)
  const { zoomIn, zoomOut, fitView } = useReactFlow()

  const clear = useDiagramStore((s) => s.clear)
  const loadDiagram = useDiagramStore((s) => s.loadDiagram)
  const importAndMerge = useDiagramStore((s) => s.importAndMerge)
  const setFileName = useDiagramStore((s) => s.setFileName)
  const fileName = useDiagramStore((s) => s.fileName)
  const saveToLocalStorage = useDiagramStore((s) => s.saveToLocalStorage)
  const loadFromLocalStorage = useDiagramStore((s) => s.loadFromLocalStorage)
  const undo = useDiagramStore((s) => s.undo)
  const redo = useDiagramStore((s) => s.redo)
  const canUndo = useDiagramStore((s) => s.past.length > 0)
  const canRedo = useDiagramStore((s) => s.future.length > 0)

  const onNew = () => {
    if (
      useDiagramStore.getState().nodes.length > 0 &&
      !confirm('Start a new diagram? Unsaved changes will be lost.')
    ) {
      return
    }
    clear()
  }

  const onSaveFile = () => {
    const { nodes, edges, fileName: current } = useDiagramStore.getState()
    const data = serializeDiagram(nodes, edges)
    const name = current ?? 'diagram.json'
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    setFileName(name)
  }

  const onOpenClick = () => fileInput.current?.click()

  const onFileChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // allow re-selecting the same file later
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as SavedDiagram
      if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        throw new Error('Not a valid grafit diagram file.')
      }
      loadDiagram(parsed)
      setFileName(file.name)
      // Defer fitView until React Flow has rendered the loaded nodes.
      setTimeout(() => fitView({ duration: 300 }), 0)
    } catch (err) {
      alert(`Could not open file: ${(err as Error).message}`)
    }
  }

  const onImportClick = () => mergeInput.current?.click()

  const onMergeFileChosen = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text()) as SavedDiagram
      if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        throw new Error('Not a valid grafit diagram file.')
      }
      const { added, merged } = importAndMerge(parsed)
      setTimeout(() => fitView({ duration: 300 }), 0)
      alert(
        `Imported: ${added} new component(s) added, ${merged} matched by name and merged.`,
      )
    } catch (err) {
      alert(`Could not import file: ${(err as Error).message}`)
    }
  }

  const onStore = () => {
    saveToLocalStorage()
  }

  const onRestore = () => {
    try {
      if (!loadFromLocalStorage()) {
        alert('No diagram is saved in this browser yet.')
        return
      }
      setTimeout(() => fitView({ duration: 300 }), 0)
    } catch (err) {
      alert(`Could not restore: ${(err as Error).message}`)
    }
  }

  return (
    <header className="menubar">
      <div className="menubar__brand">
        grafit
        {fileName && <span className="menubar__file">{fileName}</span>}
      </div>

      <nav className="menubar__group">
        <button onClick={onNew}>New</button>
        <button onClick={onOpenClick} title="Open a .json file">Open</button>
        <button
          onClick={onImportClick}
          title="Import another diagram and merge by component name"
        >
          Import
        </button>
        <button onClick={onSaveFile} title="Download as .json file">Save</button>
      </nav>

      <nav className="menubar__group">
        <button onClick={onStore} title="Save to this browser (localStorage)">
          Store
        </button>
        <button onClick={onRestore} title="Restore from this browser (localStorage)">
          Restore
        </button>
      </nav>

      <nav className="menubar__group">
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl/Cmd+Z)">
          Undo
        </button>
        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl/Cmd+Shift+Z)">
          Redo
        </button>
      </nav>

      <div className="menubar__spacer" />

      <nav className="menubar__group">
        <button onClick={() => zoomOut()} title="Zoom out">−</button>
        <button onClick={() => fitView({ duration: 300 })} title="Fit view">Fit</button>
        <button onClick={() => zoomIn()} title="Zoom in">+</button>
      </nav>

      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={onFileChosen}
      />
      <input
        ref={mergeInput}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={onMergeFileChosen}
      />
    </header>
  )
}
