import React, { useState, useEffect } from "react";

const TreeNode = ({ node, checkedAccounts, onCheck, depth }) => {
  return (
    <>
      <div style={{ marginLeft: `${depth * 20}px` }}>
        <input
          type="checkbox"
          checked={checkedAccounts.has(node.fullName)}
          onChange={(e) => {
            onCheck(node, e.target.checked);
          }}
        />
        <span>{node.name}</span>
      </div>
      {node.children.map((child) => (
        <TreeNode
          key={child.name}
          node={child}
          checkedAccounts={checkedAccounts}
          onCheck={onCheck}
          depth={depth + 1}
        />
      ))}
    </>
  );
};

const AccountTree = ({ data, onSelectionChange }) => {
  const getDescendants = (node) => {
    let descendants = [node.fullName];
    node.children.forEach((child) => {
      descendants = [...descendants, ...getDescendants(child)];
    });
    return descendants;
  };

  const [checkedAccounts, setCheckedAccounts] = useState(() => {
    return new Set(getDescendants(data));
  });

  useEffect(() => {
    onSelectionChange(checkedAccounts);
  }, [checkedAccounts, onSelectionChange]);

  const handleCheck = (node, isChecked) => {
    const descendants = getDescendants(node);
    const newCheckedAccounts = new Set(checkedAccounts);

    if (isChecked) {
      descendants.forEach((acc) => newCheckedAccounts.add(acc));
    } else {
      descendants.forEach((acc) => newCheckedAccounts.delete(acc));
    }

    setCheckedAccounts(newCheckedAccounts);
  };

  return (
    <div style={{ textAlign: "left" }}>
      <h4>Filter by Account</h4>
      <TreeNode
        node={data}
        checkedAccounts={checkedAccounts}
        onCheck={handleCheck}
        depth={0}
      />
    </div>
  );
};

export default AccountTree;
