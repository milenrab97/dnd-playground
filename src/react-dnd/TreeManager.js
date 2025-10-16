import React, { useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import TreePanel from './TreePanel';
import { mockTreeData } from './mockData';
import './TreeManager.css';

const TreeManager = () => {
  const [leftTree, setLeftTree] = useState(mockTreeData.leftTree);
  const [rightTree, setRightTree] = useState(mockTreeData.rightTree);

  // Helper function to find an item by ID in a tree
  const findItemById = (tree, targetId) => {
    const search = (items) => {
      for (const item of items) {
        if (item.id === targetId) {
          return item;
        }
        if (item.children) {
          const found = search(item.children);
          if (found) return found;
        }
      }
      return null;
    };
    return search(tree);
  };

  // Helper function to remove an item from a tree
  const removeItemFromTree = (tree, targetId) => {
    const removeFromItems = (items) => {
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === targetId) {
          return items.splice(i, 1)[0];
        }
        if (items[i].children) {
          const removed = removeFromItems(items[i].children);
          if (removed) return removed;
        }
      }
      return null;
    };
    return removeFromItems([...tree]);
  };

  // Helper function to add an item to a specific location in a tree
  const addItemToTree = (tree, parentId, item, targetType) => {
    const addToItems = (items) => {
      for (const treeItem of items) {
        if (treeItem.id === parentId) {
          if (targetType === 'Account') {
            // Find the SubStrategy parent of this Account
            const subStrategyParent = findParentOfType(tree, parentId, 'SubStrategy');
            if (subStrategyParent) {
              if (!subStrategyParent.children) subStrategyParent.children = [];
              subStrategyParent.children.push(item);
              return true;
            }
          } else if (targetType === 'SubStrategy') {
            // Add to this SubStrategy
            if (!treeItem.children) treeItem.children = [];
            treeItem.children.push(item);
            return true;
          }
        }
        if (treeItem.children) {
          if (addToItems(treeItem.children)) return true;
        }
      }
      return false;
    };
    addToItems(tree);
  };

  // Helper function to find parent of specific type
  const findParentOfType = (tree, targetId, parentType) => {
    const search = (items, parent = null) => {
      for (const item of items) {
        if (item.id === targetId && parent && parent.type === parentType) {
          return parent;
        }
        if (item.children) {
          const found = search(item.children, item);
          if (found) return found;
        }
      }
      return null;
    };
    return search(tree);
  };

  const handleDrop = (draggedItem, targetId, targetType, sourcePanel) => {
    const targetPanel = findItemById(leftTree, targetId) ? 'left' : 'right';
    
    // Remove from source
    let newLeftTree = [...leftTree];
    let newRightTree = [...rightTree];
    
    if (sourcePanel === 'left') {
      removeItemFromTree(newLeftTree, draggedItem.id);
    } else {
      removeItemFromTree(newRightTree, draggedItem.id);
    }

    // Add to target
    if (targetPanel === 'left') {
      addItemToTree(newLeftTree, targetId, draggedItem, targetType);
    } else {
      addItemToTree(newRightTree, targetId, draggedItem, targetType);
    }

    setLeftTree(newLeftTree);
    setRightTree(newRightTree);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="tree-manager">
        <div className="tree-manager-header">
          <h1>Hierarchical Tree Drag & Drop</h1>
          <p>Drag Account items between panels. Drop on SubStrategy or Account items.</p>
        </div>
        <div className="tree-panels">
          <TreePanel
            title="Left Panel"
            treeData={leftTree}
            onDrop={handleDrop}
            panelId="left"
          />
          <TreePanel
            title="Right Panel"
            treeData={rightTree}
            onDrop={handleDrop}
            panelId="right"
          />
        </div>
      </div>
    </DndProvider>
  );
};

export default TreeManager;