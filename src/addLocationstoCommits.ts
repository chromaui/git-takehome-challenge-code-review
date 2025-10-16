type CommitHash = string;
export type Commit = {
  hash: CommitHash;
  parents: CommitHash[];
};
export type CommitWithLocation = Commit & {
  row: number;
  column: number;
};

// Attach a row+column to each commit in a sensible way so the history can be understood.
// For example, if we want the commits to render like so:
// A-B-C
//  ∟D-E
// the commit matrix ([row, column]) should be: A: [0,0], B: [0,1], C: [0,2], D: [1,1], E: [1,2]
export function addLocationsToCommits(commits: Commit[]): CommitWithLocation[] {
  if (commits.length === 0) return [];
  
  // Handle single commit separately
  if (commits.length === 1) {
    return [{ ...commits[0], row: 0, column: 0 }];
  }

  // Track which commits are already positioned  
  const positionedCommits = new Map<string, { row: number; column: number }>();
  let currentRow = 0;
  let currentColumn = 0;
  
  // Process commits in input order
  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i];
    
    // Skip if already positioned (from earlier processing)
    if (positionedCommits.has(commit.hash)) {
      continue;
    }
    
    let assignedRow = 0;
    let assignedColumn = currentColumn;
    
    if (commit.parents.length === 0) {
      // Root commit - starts at (0, 0) or continues main line
      assignedRow = 0;
      assignedColumn = currentColumn;
    } else if (commit.parents.length === 1) {
      // Single parent commit
      const parentHash = commit.parents[0];
      const parentPosition = positionedCommits.get(parentHash);
      
      if (parentPosition) {
        // Continue on parent's row
        assignedRow = parentPosition.row;
        assignedColumn = parentPosition.column + 1;
      } else {
        // Parent not positioned yet, put on new row
        currentRow++;
        assignedRow = currentRow;
        assignedColumn = currentColumn;
      }
    } else {
      // Merge commit - find first parent and use its row
      const firstParentHash = commit.parents[0];
      const firstParentPosition = positionedCommits.get(firstParentHash);
      
      if (firstParentPosition) {
        assignedRow = firstParentPosition.row;
        assignedColumn = firstParentPosition.column + 1;
      } else {
        assignedRow = 0; // Default to main branch
        assignedColumn = currentColumn;
      }
    }
    
    // Position the commit
    positionedCommits.set(commit.hash, { row: assignedRow, column: assignedColumn });
    
    // Update column counter for next commit
    currentColumn = Math.max(currentColumn, assignedColumn + 1);
    
    // If this commit has multiple children, next ones might branch
    let hasMultipleChildren = false;
    for (let j = i + 1; j < commits.length; j++) {
      const laterCommit = commits[j];
      if (laterCommit.parents.includes(commit.hash)) {
        if (hasMultipleChildren) {
          // Second child - put it on new row
          currentRow++;
          positionedCommits.set(laterCommit.hash, { 
            row: currentRow, 
            column: assignedColumn + 1 
          });
          break;
        }
        hasMultipleChildren = true;
      }
    }
  }
  
  // Fallback for when we can't position all commits
  commits.forEach((commit, index) => {
    if (!positionedCommits.has(commit.hash)) {
      positionedCommits.set(commit.hash, { row: 0, column: index });
    }
  });
  
  // Convert to final result format
  const result: CommitWithLocation[] = commits.map(commit => {
    const position = positionedCommits.get(commit.hash) || { row: 0, column: 0 };
    return {
      ...commit,
      row: position.row,
      column: position.column,
    };
  });
  
  return result;
}
