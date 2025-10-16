import React, { useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';

const ItemTypes = {
  ACCOUNT: 'account',
};

const TreeNode = ({ node, onDrop, panelId, level }) => {
  // Start expanded by default for all levels
  const [isExpanded, setIsExpanded] = useState(true);
  // Only Account items are draggable
  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: ItemTypes.ACCOUNT,
      item: node.type === 'Account' ? { ...node, sourcePanel: panelId } : null,
      canDrag: node.type === 'Account',
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [node, panelId]
  );

  // Only Account and SubStrategy items can accept drops
  const canDrop = node.type === 'Account' || node.type === 'SubStrategy';
  
  // Helper function to determine drop position based on mouse position
  const getDropPosition = (monitor) => {
    const clientOffset = monitor.getClientOffset();
    const targetRef = monitor.getDropResult();
    // You can use this to determine if dropping at top, middle, or bottom of target
    return {
      x: clientOffset?.x || 0,
      y: clientOffset?.y || 0,
      timestamp: Date.now()
    };
  };
  
  const [{ isOver, canDropHere, dragItem }, drop] = useDrop(
    () => ({
      accept: ItemTypes.ACCOUNT,
      canDrop: (item) => {
        // Can't drop on itself
        if (item.id === node.id) return false;
        // Can only drop on Account or SubStrategy
        return canDrop;
      },
      drop: (item, monitor) => {
        // Prevent event bubbling - only handle if this is the immediate drop target
        if (monitor.didDrop()) {
          return;
        }
        
        // Enhanced target information
        const targetInfo = {
          targetId: node.id,
          targetType: node.type,
          targetName: node.name,
          targetLevel: level,
          targetPanel: panelId,
          dropPosition: getDropPosition(monitor),
        };
        
        onDrop(item, node.id, node.type, item.sourcePanel, targetInfo);
        return targetInfo; // Return for parent drop zones
      },
      collect: (monitor) => ({
        isOver: monitor.isOver({ shallow: true }),     // Only direct hover
        canDropHere: monitor.canDrop(),
        dragItem: monitor.getItem(),                   // Current dragged item
      }),
    }),
    [node, onDrop, canDrop, level, panelId]
  );

  const getNodeIcon = (type) => {
    switch (type) {
      case 'Desk': return '🏢';
      case 'SubDesk': return '🏬';
      case 'Strategy': return '📊';
      case 'SubStrategy': return '📈';
      case 'Account': return '👤';
      default: return '📁';
    }
  };

  const getExpandIcon = () => {
    if (!node.children || node.children.length === 0) {
      return <span className="tree-node-expand-spacer"></span>;
    }
    return (
      <button
        className="tree-node-expand-button"
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(!isExpanded);
        }}
        aria-label={isExpanded ? 'Collapse' : 'Expand'}
      >
        {isExpanded ? '▼' : '▶'}
      </button>
    );
  };

  const getNodeClass = () => {
    let classes = `tree-node tree-node-${node.type.toLowerCase()}`;
    
    if (node.type === 'Account') {
      classes += ' draggable';
      if (isDragging) classes += ' dragging';
    }
    
    if (canDrop) {
      classes += ' droppable';
      if (isOver && canDropHere) classes += ' drop-target';
      if (isOver && !canDropHere) classes += ' drop-invalid';
    }
    
    return classes;
  };

  const nodeStyle = {
    marginLeft: `${level * 20}px`,
  };

  return (
    <div
      ref={(el) => {
        if (node.type === 'Account') drag(el);
        if (canDrop) drop(el);
      }}
      className={getNodeClass()}
      style={nodeStyle}
    >
      <div className="tree-node-content">
        {getExpandIcon()}
        <span className="tree-node-icon">{getNodeIcon(node.type)}</span>
        <span className="tree-node-label">{node.name}</span>
        <span className="tree-node-type">({node.type})</span>
      </div>
      
      {isExpanded && node.children && node.children.length > 0 && (
        <div className="tree-node-children">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              onDrop={onDrop}
              panelId={panelId}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TreeNode;