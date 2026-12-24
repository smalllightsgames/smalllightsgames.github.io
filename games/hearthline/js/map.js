/* The valley floor, 12 lots by 12. i runs west to east, j runs north to south. The wind blows from the west. */
export const N=12;
export const WEST=[-1,0];
export const FEATURES={
  rail:6,
  engine:{i:3,j:6,w:2,h:1},carriage:{i:5,j:6,w:2,h:1},wreck:{i:9,j:6,w:2,h:1},
  forest:[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[0,1],[1,1],[2,1],[3,1],[0,2],[0,3],[1,2],[8,0]],
  seam:[[9,1],[10,1],[10,2]],
  spring:[1,9],
  old:[[8,9],[9,9],[8,10]],
  rocks:[[11,0],[11,1],[11,4],[0,10],[11,11]],
};
