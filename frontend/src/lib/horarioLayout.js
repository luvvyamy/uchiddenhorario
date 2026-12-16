import { timeToMinutes } from './time.js';

// Greedy interval-packing layout for a single day column:
// 1. Filters out blocks with missing/invalid times (no more null.split crashes!).
// 2. Splits sorted blocks into connected overlap clusters.
// 3. Inside each cluster, reuses the first free column instead of squeezing chained
//    non-overlapping classes into unnecessary skinny columns.
export function layoutDayBlocks(dayBlocks) {
  const timedBlocks = dayBlocks
    .map((item) => ({
      ...item,
      start: timeToMinutes(item.block.beginTime),
      end: timeToMinutes(item.block.endTime),
    }))
    .filter((item) => item.start !== null && item.end !== null && item.end > item.start);

  timedBlocks.sort((a, b) => a.start - b.start || a.end - b.end);

  const clusters = [];
  let currentCluster = [];
  let clusterEnd = -Infinity;

  for (const item of timedBlocks) {
    if (currentCluster.length > 0 && item.start >= clusterEnd) {
      clusters.push(currentCluster);
      currentCluster = [];
      clusterEnd = -Infinity;
    }
    currentCluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const placed = [];

  for (const cluster of clusters) {
    const columnEndTimes = [];
    const clusterPlacements = [];

    for (const item of cluster) {
      let assignedColumn = columnEndTimes.findIndex((endTime) => endTime <= item.start);
      if (assignedColumn === -1) {
        assignedColumn = columnEndTimes.length;
        columnEndTimes.push(item.end);
      } else {
        columnEndTimes[assignedColumn] = item.end;
      }
      clusterPlacements.push({ ...item, column: assignedColumn });
    }

    const columnCount = columnEndTimes.length;
    for (const placement of clusterPlacements) {
      placed.push({ ...placement, columnCount });
    }
  }

  return placed;
}
