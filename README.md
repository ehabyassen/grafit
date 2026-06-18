# grafit

A node-based diagram editor for sketching how **users** interact with **software systems**.

Built with React + TypeScript + Vite and [React Flow](https://reactflow.dev) (`@xyflow/react`).

## Features

- **Menu bar** — New / Open / Save, plus zoom in, zoom out, and fit-to-view.
- **Toolbox** — drag a *User* or *Software System* component onto the canvas.
- **Canvas** — pan, zoom (scroll / controls / minimap), drag components and edges.
- **Components & ports**
  - *User* — output port only.
  - *Software System* — input and output ports.
  - Connect a component's output port to another's input port to draw an edge.
- **Inspector** — configure the selected component's name, description, and tooltip text. The tooltip shows on hover over the node.
- **Save / Open** — diagrams persist as a `.json` file containing every component, its `kind`, `name`, `description`, `tooltip`, and `x`/`y` coordinates, plus all edges.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build into dist/
npm run preview  # serve the production build
```

## Saved file format

```json
{
  "version": 1,
  "nodes": [
    {
      "id": "n1",
      "kind": "user",
      "name": "User",
      "description": "",
      "tooltip": "An actor that initiates interactions. Output only.",
      "x": 120,
      "y": 80
    }
  ],
  "edges": [{ "id": "e1", "source": "n1", "target": "n2" }]
}
```

## Project layout

```
src/
  types.ts                 component kinds, toolbox catalogue, JSON (de)serialization
  store.ts                 zustand store: nodes, edges, selection, load/save
  App.tsx                  layout shell (menubar / toolbox / canvas / inspector)
  components/
    MenuBar.tsx            new / open / save / zoom
    Toolbox.tsx            draggable component palette
    Canvas.tsx             React Flow surface + drag-and-drop placement
    Inspector.tsx          edit selected component metadata
    nodes/
      UserNode.tsx         output port only
      SoftwareSystemNode.tsx   input + output ports
```
