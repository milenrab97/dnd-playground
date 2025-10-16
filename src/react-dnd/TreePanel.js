import React from 'react';
import TreeNode from './TreeNode';

const TreePanel = ({ title, treeData, onDrop, panelId }) => {
  return (
    <div className="tree-panel">
      <h2 className="tree-panel-title">{title}</h2>
      <div className="tree-panel-content">
        {treeData.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            onDrop={onDrop}
            panelId={panelId}
            level={0}
          />
        ))}
      </div>
    </div>
  );
};

export default TreePanel;