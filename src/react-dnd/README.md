# React DnD Tree Component

This component implements a hierarchical tree structure with drag and drop functionality using react-dnd.

## Features

- **Hierarchical Structure**: Desk → SubDesk → Strategy → SubStrategy → Account
- **Collapsible Nodes**: Each node with children can be expanded/collapsed with smooth animations
- **Drag and Drop**: Only Account items are draggable between panels
- **Smart Drop Zones**: 
  - Drop on Account: Moves item to that Account's parent SubStrategy
  - Drop on SubStrategy: Adds Account directly to that SubStrategy
- **Visual Feedback**: 
  - Green highlight for valid drop targets
  - Red highlight for invalid drop targets
  - Drag cursor and opacity changes during drag operations
  - Expand/collapse icons (▶/▼) for nodes with children
- **Two Panel Layout**: Left and right panels for organizing trees
- **Mock Data**: Pre-populated with realistic financial trading desk data
- **Accessibility**: Keyboard navigation and focus indicators for expand/collapse buttons

## Usage

```jsx
import TreeManager from './react-dnd';

function App() {
  return (
    <div className="App">
      <TreeManager />
    </div>
  );
}
```

## File Structure

```
src/react-dnd/
├── index.js          # Export file
├── TreeManager.js    # Main component with DnD context and state management
├── TreePanel.js      # Individual panel component
├── TreeNode.js       # Recursive tree node with drag/drop logic
├── mockData.js       # Sample tree data
└── TreeManager.css   # Styling for all components
```

## Dependencies

- `react-dnd`: Drag and drop functionality
- `react-dnd-html5-backend`: HTML5 backend for react-dnd

## How It Works

1. **TreeManager**: Manages state for both tree panels and handles drop operations
2. **TreePanel**: Renders a single panel with its tree data
3. **TreeNode**: Recursive component that renders each node with appropriate drag/drop behavior and expand/collapse state
4. **Expand/Collapse**: Each node maintains its own expanded state, starting collapsed for deeper levels (level 2+)
5. **Drop Logic**: 
   - When dropping on Account: Finds the Account's parent SubStrategy and adds the dragged item there
   - When dropping on SubStrategy: Directly adds the dragged item to that SubStrategy
6. **Visual Feedback**: CSS classes provide real-time feedback during drag operations and smooth transitions for expand/collapse

## Customization

You can customize the tree data by modifying `mockData.js` or passing different data to the TreeManager component.

## Styling

The component uses CSS modules for styling with support for:
- Different colors for each node type
- Hover effects for draggable items
- Drop target highlighting
- Responsive design for mobile devices