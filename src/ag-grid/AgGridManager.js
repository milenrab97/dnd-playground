import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AgGridReact } from "ag-grid-react";
import {
  ClientSideRowModelApiModule,
  ClientSideRowModelModule,
  ModuleRegistry,
  RowApiModule,
  RowDragModule,
  RowStyleModule,
  TextFilterModule,
  ValidationModule,
} from "ag-grid-community";
import { RowGroupingModule, TreeDataModule, MenuModule } from "ag-grid-enterprise";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import { mockTreeData } from "../react-dnd/mockData";

// Register AG Grid modules
ModuleRegistry.registerModules([
  ClientSideRowModelApiModule,
  RowApiModule,
  TextFilterModule,
  RowDragModule,
  RowStyleModule,
  ClientSideRowModelModule,
  RowGroupingModule,
  TreeDataModule,
  MenuModule,
  ...(process.env.NODE_ENV !== "production" ? [ValidationModule] : []),
]);

// Utilities to transform the hierarchical tree into Account rows with full hierarchy fields
// AG Grid Tree Data will render group nodes automatically from the path array.

const collectAccountsAsRows = (tree) => {
  const rows = [];
  const visit = (
    node,
    anc = {
      deskName: undefined,
      subdeskName: undefined,
      strategyName: undefined,
      substrategyName: undefined,
      substrategyId: undefined,
    }
  ) => {
    switch (node.type) {
      case "Desk": {
        const nextAnc = { ...anc, deskName: node.name };
        node.children?.forEach((c) => visit(c, nextAnc));
        break;
      }
      case "SubDesk": {
        const nextAnc = { ...anc, subdeskName: node.name };
        node.children?.forEach((c) => visit(c, nextAnc));
        break;
      }
      case "Strategy": {
        const nextAnc = { ...anc, strategyName: node.name };
        node.children?.forEach((c) => visit(c, nextAnc));
        break;
      }
      case "SubStrategy": {
        const nextAnc = {
          ...anc,
          substrategyName: node.name,
          substrategyId: node.id,
        };
        node.children?.forEach((c) => visit(c, nextAnc));
        break;
      }
      case "Account": {
        rows.push({
          id: node.id,
          name: node.name,
          type: "Account",
          deskName: anc.deskName,
          subdeskName: anc.subdeskName,
          strategyName: anc.strategyName,
          substrategyName: anc.substrategyName,
          parentSubStrategyId: anc.substrategyId,
          // Tree Data path includes account as last segment so leaf shows under SubStrategy
          path: [
            anc.deskName,
            anc.subdeskName,
            anc.strategyName,
            anc.substrategyName,
            node.name,
          ].filter(Boolean),
        });
        break;
      }
      default: {
        node.children?.forEach((c) => visit(c, anc));
      }
    }
  };
  tree.forEach((root) => visit(root));
  return rows;
};

// Helper to regenerate tree from rows if needed (for completeness, but we will keep rows authoritative here)

const AgGridManager = () => {
  // Build initial Account rows with hierarchy for Tree Data
  const [leftRows, setLeftRows] = useState(() =>
    collectAccountsAsRows(mockTreeData.leftTree)
  );
  const [rightRows, setRightRows] = useState(() =>
    collectAccountsAsRows(mockTreeData.rightTree)
  );
  const leftRowsRef = useRef(leftRows);
  const rightRowsRef = useRef(rightRows);
  useEffect(() => {
    leftRowsRef.current = leftRows;
  }, [leftRows]);
  useEffect(() => {
    rightRowsRef.current = rightRows;
  }, [rightRows]);

  const leftApiRef = useRef(null);
  const rightApiRef = useRef(null);
  const idSeqRef = useRef(100000);

  const getRowId = useCallback((params) => String(params.data.id), []);

  // Hover highlight state for each grid: [desk, subdesk, strategy, substrategy]
  const [leftHoverKeys, setLeftHoverKeys] = useState(null);
  const [rightHoverKeys, setRightHoverKeys] = useState(null);

  // Only show a single auto group column (Name)
  const columnDefs = useMemo(() => [], []);
  const autoGroupColumnDef = useMemo(
    () => ({
      headerName: "Name",
      field: "name",
      cellRendererParams: {
        suppressCount: true,
      },
      // Only allow drag on leaf Account rows
      rowDrag: (p) => !p.node.group && p?.data?.type === "Account",
    }),
    []
  );

  const defaultColDef = useMemo(
    () => ({
      flex: 1,
      minWidth: 120,
      filter: true,
      sortable: false,
    }),
    []
  );

  // Helpers to compute SubStrategy keys [desk, subdesk, strategy, substrategy]
  const getKeysFromGroupNode = (groupNode) => {
    if (!groupNode?.group) return null;
    const keys = [];
    let cur = groupNode;
    while (cur && cur.level >= 0) {
      if (typeof cur.key !== 'undefined') keys.unshift(cur.key);
      cur = cur.parent;
    }
    return keys.length >= 4 ? keys.slice(0, 4) : null;
  };

  const getTargetSubStrategyKeysFromOver = useCallback((over) => {
    if (!over) return null;
    if (!over.group && over.data?.type === 'Account') {
      const p = over.data.path;
      return Array.isArray(p) && p.length >= 4 ? p.slice(0, 4) : null;
    }
    if (over.group && over.level === 3) {
      return getKeysFromGroupNode(over);
    }
    return null;
  }, []);

  // Helpers for context menu create/remove
  const addAccountToLeft = useCallback((deskName, subdeskName, strategyName, substrategyName, accountName) => {
    if (!deskName || !subdeskName || !strategyName || !substrategyName || !accountName) return;
    const newId = `acc_${idSeqRef.current++}`;
    const newRow = {
      id: newId,
      name: accountName,
      type: 'Account',
      deskName,
      subdeskName,
      strategyName,
      substrategyName,
      parentSubStrategyId: undefined,
      path: [deskName, subdeskName, strategyName, substrategyName, accountName],
    };
    setLeftRows((prev) => [...prev, newRow]);
  }, []);

  const removeFromLeft = useCallback((id) => {
    setLeftRows((prev) => prev.filter((r) => r.id !== id));
  }, []);
  const removeFromRight = useCallback((id) => {
    setRightRows((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const promptNonEmpty = (label, def = '') => {
    const v = window.prompt(label, def);
    if (v == null) return null; // cancelled
    const t = v.trim();
    return t.length ? t : null;
  };

  const getLeftContextMenuItems = useCallback((p) => {
    const items = [];
    const n = p.node;
    if (!n) return items;
    if (n.group) {
      // Group levels: 0 Desk, 1 SubDesk, 2 Strategy, 3 SubStrategy
      const keys = getKeysFromGroupNode(n);
      if (!keys) return items;
      if (n.level === 0) {
        items.push({
          name: 'Create SubDesk…',
          action: () => {
            const desk = keys[0];
            const subdesk = promptNonEmpty('SubDesk name');
            if (!subdesk) return;
            const strategy = promptNonEmpty('Strategy name');
            if (!strategy) return;
            const substrategy = promptNonEmpty('SubStrategy name');
            if (!substrategy) return;
            const account = promptNonEmpty('Account name');
            if (!account) return;
            addAccountToLeft(desk, subdesk, strategy, substrategy, account);
          },
        });
      } else if (n.level === 1) {
        items.push({
          name: 'Create Strategy…',
          action: () => {
            const [desk, subdesk] = keys;
            const strategy = promptNonEmpty('Strategy name');
            if (!strategy) return;
            const substrategy = promptNonEmpty('SubStrategy name');
            if (!substrategy) return;
            const account = promptNonEmpty('Account name');
            if (!account) return;
            addAccountToLeft(desk, subdesk, strategy, substrategy, account);
          },
        });
      } else if (n.level === 2) {
        items.push({
          name: 'Create SubStrategy…',
          action: () => {
            const [desk, subdesk, strategy] = keys;
            const substrategy = promptNonEmpty('SubStrategy name');
            if (!substrategy) return;
            const account = promptNonEmpty('Account name');
            if (!account) return;
            addAccountToLeft(desk, subdesk, strategy, substrategy, account);
          },
        });
      } else if (n.level === 3) {
        items.push({
          name: 'Create Account…',
          action: () => {
            const [desk, subdesk, strategy, substrategy] = keys;
            const account = promptNonEmpty('Account name');
            if (!account) return;
            addAccountToLeft(desk, subdesk, strategy, substrategy, account);
          },
        });
      }
    } else if (n.data?.type === 'Account') {
      items.push({
        name: 'Remove',
        action: () => removeFromLeft(n.data.id),
      });
    }
    return items;
  }, [addAccountToLeft, removeFromLeft]);

  const getRightContextMenuItems = useCallback((p) => {
    const n = p.node;
    if (n && !n.group && n.data?.type === 'Account') {
      return [
        {
          name: 'Remove',
          action: () => removeFromRight(n.data.id),
        },
      ];
    }
    return [];
  }, [removeFromRight]);

  // Constraints equivalent to react-dnd:
  // - Only Account items are draggable (via colDef.rowDrag predicate)
  // - Drop on Account: Moves item to that Account's parent SubStrategy
  // - Drop on SubStrategy: Adds Account directly to that SubStrategy
  // Implementation: We'll attach each grid as a drop zone of the other and handle onDragStop
  // to compute the correct target (Account or SubStrategy) using overNode, and then move rows across states.

  const applyMoveWithConstraints = useCallback((params, sourceSide) => {
    const { node } = params;
    if (!node || !node.data) return;
    const dragged = node.data; // Account row data expected
    if (dragged.type !== "Account") return; // enforce only accounts move

    // Determine target side: based on which grid fired the event; we'll compute onDragStop on both via drop zone
    // Here, params.api is the target grid api for drop zone events
    const targetApi = params.api;
    const targetSide = targetApi === leftApiRef.current ? "left" : "right";
    const sourceIsLeft = sourceSide === "left";

    // Only allow cross-grid moves (left -> right or right -> left). Ignore same-grid drops.
    if ((sourceIsLeft && targetSide === 'left') || (!sourceIsLeft && targetSide === 'right')) {
      return;
    }

    // Compute target hierarchy (SubStrategy) from overNode: either Account leaf (use its parent) or SubStrategy group node (level 3)
    let targetHierarchy = null; // { deskName, subdeskName, strategyName, substrategyName }
  const effectiveOverNode = params.overNode ?? (typeof params.overIndex === 'number' ? params.api.getDisplayedRowAtIndex(params.overIndex) : null);
  const overNode = effectiveOverNode;
  if (overNode) {
      if (!overNode.group && overNode.data?.type === "Account") {
        // Drop on Account -> use that account's parent SubStrategy names
        const d = overNode.data;
        targetHierarchy = {
          deskName: d.deskName,
          subdeskName: d.subdeskName,
          strategyName: d.strategyName,
          substrategyName: d.substrategyName,
        };
      } else if (overNode.group && overNode.level === 3) {
        // Drop on SubStrategy group -> use chain of keys up to this node
        const keys = [];
        let cur = overNode;
        while (cur && cur.level >= 0) {
          if (typeof cur.key !== "undefined") keys.unshift(cur.key);
          cur = cur.parent;
        }
        // keys: [deskName, subdeskName, strategyName, substrategyName]
        if (keys.length >= 4) {
          targetHierarchy = {
            deskName: keys[0],
            subdeskName: keys[1],
            strategyName: keys[2],
            substrategyName: keys[3],
          };
        }
      }
    }

    if (!targetHierarchy) {
      // No valid drop target found; ignore
      return;
    }

    // Build updated fields and updated path for the moved account
    const updatedFields = {
      deskName: targetHierarchy.deskName,
      subdeskName: targetHierarchy.subdeskName,
      strategyName: targetHierarchy.strategyName,
      substrategyName: targetHierarchy.substrategyName,
      path: [
        targetHierarchy.deskName,
        targetHierarchy.subdeskName,
        targetHierarchy.strategyName,
        targetHierarchy.substrategyName,
        dragged.name,
      ],
    };

    if (targetSide === sourceSide) {
      // Same grid: update in place
      if (sourceIsLeft) {
        const current = leftRowsRef.current;
        const updated = current.map((r) =>
          r.id === dragged.id ? { ...r, ...updatedFields } : r
        );
        setLeftRows(updated);
      } else {
        const current = rightRowsRef.current;
        const updated = current.map((r) =>
          r.id === dragged.id ? { ...r, ...updatedFields } : r
        );
        setRightRows(updated);
      }
    } else {
      // Cross grid: remove from source and add/update in target
      const sourceRows = sourceIsLeft
        ? leftRowsRef.current
        : rightRowsRef.current;
      const targetRows =
        targetSide === "left" ? leftRowsRef.current : rightRowsRef.current;
      const newSource = sourceRows.filter((r) => r.id !== dragged.id);
      const existsInTarget = targetRows.some((r) => r.id === dragged.id);
      const moved = { ...dragged, ...updatedFields };
      const newTarget = existsInTarget
        ? targetRows.map((r) => (r.id === dragged.id ? moved : r))
        : [...targetRows, moved];
      if (sourceIsLeft) setLeftRows(newSource);
      else setRightRows(newSource);
      if (targetSide === "left") setLeftRows(newTarget);
      else setRightRows(newTarget);
    }
  }, []);

  // Setup drop zone between grids
  const dropZonesAddedRef = useRef(false);
  const addGridDropZones = useCallback(() => {
    const leftApi = leftApiRef.current;
    const rightApi = rightApiRef.current;
    if (!leftApi || !rightApi) return;
    if (dropZonesAddedRef.current) return;

    const leftDropZone = leftApi.getRowDropZoneParams({
      onDragStop: (e) => {
        // event fired on left api when something dropped onto left grid
        // Identify source side: if the dragged row exists in right rows, source is right, else left
        const draggedId = e?.node?.data?.id;
        const sourceSide = rightRowsRef.current.some((r) => r.id === draggedId)
          ? "right"
          : "left";
        applyMoveWithConstraints(e, sourceSide);
      },
    });

    const rightDropZone = rightApi.getRowDropZoneParams({
      onDragStop: (e) => {
        const draggedId = e?.node?.data?.id;
        const sourceSide = leftRowsRef.current.some((r) => r.id === draggedId)
          ? "left"
          : "right";
        applyMoveWithConstraints(e, sourceSide);
      },
    });

    // attach each other's drop zones
    leftApi.addRowDropZone(rightDropZone);
    rightApi.addRowDropZone(leftDropZone);
    dropZonesAddedRef.current = true;
  }, [applyMoveWithConstraints]);

  useEffect(() => {
    addGridDropZones();
  }, [addGridDropZones]);

  // Grid Options
  const gridOptions = useMemo(
    () => ({
      suppressMoveWhenRowDragging: true, // don't auto move
      rowDragManaged: false, // unmanaged, we'll handle
      rowDragEntireRow: true, // drag anywhere on the row
      suppressRowDrag: true, // hide the drag handle icon
      selectionOptions: {
        isRowSelectable: () => false,
      },
      animateRows: false,
      treeData: true,
      getDataPath: (data) => data.path,
      groupDefaultExpanded: -1, // expand everything by default
      // Restrict valid drop positions to rows of type Account or SubStrategy
      isRowValidDropPosition: (args) => {
        const overNode = args?.overNode;
        if (!overNode) return false;
        // Allow drop on Account leaf or on SubStrategy group (level 3)
        if (!overNode.group && overNode.data?.type === "Account") return true;
        if (overNode.group && overNode.level === 3) return true;
        return false;
      },
    }),
    []
  );

  const onLeftReady = useCallback((params) => {
    leftApiRef.current = params.api;
    addGridDropZones();
  }, [addGridDropZones]);
  const onRightReady = useCallback((params) => {
    rightApiRef.current = params.api;
    addGridDropZones();
  }, [addGridDropZones]);

  // Per-grid drag move/leave handlers to update hover highlight
  const handleRowDragMoveLeft = useCallback((e) => {
    const over = e.overNode ?? (typeof e.overIndex === 'number' ? e.api.getDisplayedRowAtIndex(e.overIndex) : null);
    const keys = getTargetSubStrategyKeysFromOver(over);
    setLeftHoverKeys(keys);
  }, [getTargetSubStrategyKeysFromOver]);

  const handleRowDragMoveRight = useCallback((e) => {
    const over = e.overNode ?? (typeof e.overIndex === 'number' ? e.api.getDisplayedRowAtIndex(e.overIndex) : null);
    const keys = getTargetSubStrategyKeysFromOver(over);
    setRightHoverKeys(keys);
  }, [getTargetSubStrategyKeysFromOver]);

  const clearLeftHover = useCallback(() => setLeftHoverKeys(null), []);
  const clearRightHover = useCallback(() => setRightHoverKeys(null), []);

  // Row style highlighter without external CSS
  const getLeftRowStyle = useCallback((p) => {
    if (!leftHoverKeys) return undefined;
    if (p.node.group && p.node.level === 3) {
      const keys = getKeysFromGroupNode(p.node);
      if (keys && keys.every((v, i) => v === leftHoverKeys[i])) {
        return {
          backgroundColor: 'rgba(33, 150, 243, 0.15)',
          border: '1px solid #2196f3',
        };
      }
    }
    return undefined;
  }, [leftHoverKeys]);

  const getRightRowStyle = useCallback((p) => {
    if (!rightHoverKeys) return undefined;
    if (p.node.group && p.node.level === 3) {
      const keys = getKeysFromGroupNode(p.node);
      if (keys && keys.every((v, i) => v === rightHoverKeys[i])) {
        return {
          backgroundColor: 'rgba(33, 150, 243, 0.15)',
          border: '1px solid #2196f3',
        };
      }
    }
    return undefined;
  }, [rightHoverKeys]);

  const leftTitle = "Left Grid";
  const rightTitle = "Right Grid";

  return (
    <div style={{ padding: 12 }}>
      <h1>AG Grid Tree Data - Drag Accounts Between SubStrategies</h1>
      <p>
        Only Account rows are draggable. Drop onto an Account to move into that
        Account's SubStrategy. Drop onto a SubStrategy group to add directly.
      </p>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h2>{leftTitle}</h2>
          <div
            className="ag-theme-alpine"
            style={{ height: 500, width: "100%" }}
          >
            <AgGridReact
              groupDefaultExpanded={-1}
              gridOptions={gridOptions}
              columnDefs={columnDefs}
              autoGroupColumnDef={autoGroupColumnDef}
              getContextMenuItems={getLeftContextMenuItems}
              defaultColDef={defaultColDef}
              rowData={leftRows}
              getRowId={getRowId}
              onGridReady={onLeftReady}
              onRowDragMove={handleRowDragMoveLeft}
              onRowDragLeave={clearLeftHover}
              onRowDragEnd={(e) => {
                const draggedId = e?.node?.data?.id;
                const sourceSide = rightRowsRef.current.some((r) => r.id === draggedId) ? 'right' : 'left';
                applyMoveWithConstraints(e, sourceSide);
                clearLeftHover();
              }}
              getRowStyle={getLeftRowStyle}
            />
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <h2>{rightTitle}</h2>
          <div
            className="ag-theme-alpine"
            style={{ height: 500, width: "100%" }}
          >
            <AgGridReact
              groupDefaultExpanded={-1}
              gridOptions={gridOptions}
              columnDefs={columnDefs}
              autoGroupColumnDef={autoGroupColumnDef}
              getContextMenuItems={getRightContextMenuItems}
              defaultColDef={defaultColDef}
              rowData={rightRows}
              getRowId={getRowId}
              onGridReady={onRightReady}
              onRowDragMove={handleRowDragMoveRight}
              onRowDragLeave={clearRightHover}
              onRowDragEnd={(e) => {
                const draggedId = e?.node?.data?.id;
                const sourceSide = leftRowsRef.current.some((r) => r.id === draggedId) ? 'left' : 'right';
                applyMoveWithConstraints(e, sourceSide);
                clearRightHover();
              }}
              getRowStyle={getRightRowStyle}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgGridManager;
