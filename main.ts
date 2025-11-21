// const timeout_clear = 3000;
// const timeout_remove = 1000;
export let timeout_clear = 0;
export let timeout_remove = 0;
const sleep = (timeout: number) =>
  // new Promise((resolve) => setTimeout(resolve, timeout));
  new Promise((resolve) => resolve(undefined));

const cell_size = 50;
const all_colors = ["#FF7824", "#83E522", "#3C6DFF", "#FF246E", "#A133FF"] as const;
const all_shapes = ["square", "circle", "triangle"] as const;
const width = 10;
const height = 10;
type TupleIndices<T extends readonly any[]> = Extract<keyof T, `${number}`> extends `${infer N extends number}` ? N : never;
type Color = TupleIndices<typeof all_colors>;
type Shape = TupleIndices<typeof all_shapes>;
type Cell = {
  color: Color;
  shape: Shape;
  div: HTMLDivElement | null;
  isNewFromTop?: boolean;
};


const C = all_colors.length;
const S = all_shapes.length;
// encode grid -> number
function encode(grid: Cell[][]): bigint {
  const base = BigInt(C * S);
  let acc = 0n;
  for (let i = 0; i < height; i++) {
    for (let j = 0; j < width; j++) {
      const color = grid[i][j].color as number;
      const shape = grid[i][j].shape as number;
      const id = BigInt(color * S + shape);
      acc = acc * base + id;
    }
  }
  return acc;
}

// decode number -> grid
function decode(n: bigint, C: number, S: number): Cell[][] {
  const base = BigInt(C * S);
  const out: Cell[][] = Array.from({length: 10}, () =>
    Array.from({length: 10}, () => undefined as unknown as Cell)
  );

  // fill backwards
  for (let r = 9; r >= 0; r--) {
    for (let c = 9; c >= 0; c--) {
      const id = Number(n % base);
      n = n / base;
      const color = Math.floor(id / S) as Color;
      const shape = id % S as Shape;
      out[r][c] = {color, shape, div: null};
    }
  }
  return out;
}


function fixed_cell(color: number, shape: number): Cell {
  return {
    color: color % all_colors.length as Color,
    shape: shape % all_shapes.length as Shape,
    div: null,
  };
}
function random_color(): Color { return Math.floor(Math.random() * all_colors.length) as Color; }
function random_shape(): Shape { return Math.floor(Math.random() * all_shapes.length) as Shape; }
function random_cell(): Cell {
  const color: Color = random_color();
  const shape: Shape = random_shape();
  return {color, shape, div: null};
}

type Truba = (j: number) => Cell;


const random_truba = (_: number): Cell => {
  return random_cell();
};
const const_truba = (pre_cols: [Color, Shape][][]) => {
  console.log("TRUBA", JSON.stringify(pre_cols));
  const cols: Cell[][] = pre_cols.map((col) => col.map(([c, s]) => fixed_cell(c as number, s as number)));
  const is = [...Array(width)].map(() => 0);
  return (j: number): Cell => {
    const i = is[j];
    is[j] = (i + 1) % cols[j].length;
    const cell = cols[j][i];
    cell.div = null;
    return {...cell};
  };
};




// const truba: Truba = const_truba([...Array(width)].map(() => [random_cell(), random_cell()]));
// const rs = random_shape, rc = random_color;
// const r = () => [rc(), rs()] as [Color, Shape];
// const bs1: Shape = rs();
// const bs2: Shape = rs();
// const truba: Truba = const_truba([
//   [r(), r(), r(), r(), r()],
//   [r(), r(), r(), r()],
//   [r(), r(), r(), r(), r()],
//   [r(), r(), r(), r()],
//   [r(), r(), r(), r(), r()],
//   [r(), r(), r(), r()],
//   [r(), r(), r(), r(), r()],
//   [r(), r(), r(), r()],
//   [r(), r(), r(), r(), r()],
//   [r(), r(), r(), r()],
// ]);
const truba = const_truba(
[[[1,2],[1,0],[1,0],[4,2],[0,1]],[[1,0],[2,1],[2,2],[1,2]],[[0,0],[2,1],[4,0],[3,1],[2,2]],[[3,0],[0,0],[0,2],[0,2]],[[4,1],[3,2],[2,0],[1,1],[4,0]],[[3,2],[0,1],[4,1
],[1,1]],[[2,1],[3,2],[3,0],[0,1],[1,1]],[[0,2],[4,0],[2,2],[0,0]],[[1,0],[0,2],[4,1],[2,0],[1,1]],[[1,0],[2,0],[2,0],[1,2]]]
);
const elBoard = document.getElementById("game-board")!;
const elContainer = document.getElementById("game-container")!;
let i = false;

let timer: number | null = null;

function is_invalid_new_cell(i: number, j: number): boolean {
  const cell = d[i][j];
  if (!cell) return false;
  const {color, shape} = cell;
  // return false;
  return (
    (j > 1 && d[i][j - 1]?.color === color && d[i][j - 2]?.color === color) ||
    (i > 1 && d[i - 1][j]?.color === color && d[i - 2][j]?.color === color) ||
    (j > 1 && d[i][j - 1]?.shape === shape && d[i][j - 2]?.shape === shape) ||
    (i > 1 && d[i - 1][j]?.shape === shape && d[i - 2][j]?.shape === shape)
  );
}

function update_positions({isInitial = false} = {}): void {
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width; j++) {
      const cell = d[i][j];
      if (!cell) continue;
      if (cell.div) {
        (cell.div.style.left = `${j * cell_size}px`),
          (cell.div.style.top = `${i * cell_size}px`);
      } else {
        cell.div = document.createElement("div");
        cell.div.classList.add("element", all_shapes[cell.shape] as string);
        cell.div.style.setProperty("--color", all_colors[cell.color] as string);
        elBoard.appendChild(cell.div);
        let o = isInitial ? i * cell_size
          : cell.isNewFromTop ? -cell_size
          : parseInt(cell.div.style.top || `${i * cell_size}`);
        delete cell.isNewFromTop;
        cell.div.style.left = `${j * cell_size}px`;
        cell.div.style.top = `${o}px`;
        cell.div.offsetHeight; // TODO: not accessing breaks animation wtf
        requestAnimationFrame(() => {
          cell.div!.style.top = `${i * cell_size}px`;
        });
      }
    }
}

let time = 0;
const seen_grids = new Map<bigint, number>();
function clear_triples() {
  time++;
  if (time > 4000) {window.location.reload();}
  clearTimeout(timer!);
  if (i) return;
  const g = encode(d as Cell[][]);
  if (seen_grids.has(g)) {
    console.log(time, "LOOP", g.toString(), seen_grids.get(g), time - seen_grids.get(g)!);
    timeout_remove = 1000;
  } else {
    console.log(time, g.toString());
  }
  seen_grids.set(g, time);
  const triples = list_triples();
  if (triples.size > 0) {
    triples.forEach(([e, _i, _j]) => e.div!.classList.add("highlight"));
    timer = setTimeout(() => remove_highlighted_cells(triples), timeout_remove);
  } else {
    timer = setTimeout(clear_board, timeout_clear);
  }
}

function list_triples(): Set<[Cell, number, number]> {
  const triples = new Set<[Cell, number, number]>();
  // horizontals
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width - 2; j++) {
      const cell = d[i][j];
      if (!cell) continue;
      if (
        d[i][j + 1]?.color === cell.color &&
        d[i][j + 2]?.color === cell.color
      ) {
        let k = j;
        for (; k < width && d[i][k]?.color === cell.color; )
          triples.add([d[i][k]!, i, k]), k++;
      }
      if (
        d[i][j + 1]?.shape === cell.shape &&
        d[i][j + 2]?.shape === cell.shape
      ) {
        let k = j;
        for (; k < width && d[i][k]?.shape === cell.shape; )
          triples.add([d[i][k]!, i, k]), k++;
      }
    }
  // verticals
  for (let j = 0; j < width; j++)
    for (let i = 0; i < height - 2; i++) {
      const cell = d[i][j];
      if (!cell) continue;
      if (
        d[i + 1][j]?.color === cell.color &&
        d[i + 2][j]?.color === cell.color
      ) {
        let k = i;
        for (; k < height && d[k][j]?.color === cell.color; )
          triples.add([d[k][j]!, k, j]), k++;
      }
      if (
        d[i + 1][j]?.shape === cell.shape &&
        d[i + 2][j]?.shape === cell.shape
      ) {
        let k = i;
        for (; k < height && d[k][j]?.shape === cell.shape; )
          triples.add([d[k][j]!, k, j]), k++;
      }
    }
  return triples;
}

async function remove_highlighted_cells(cells: Set<[Cell, number, number]>): Promise<void> {
  cells.forEach(([e, i, j]) => {
    e.div!.classList.remove("highlight");
    e.div!.classList.add("removing");
    d[i][j] = null;
  });
  await sleep(350);
  cells.forEach(([e, _i, _j]) => e.div!.remove());
  refill_board();
}

async function clear_board() {
  const e = [];
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width; j++) {
      const cell = d[i][j];
      if (!cell) continue;
      if (cell.div) {
        cell.div.classList.add("removing");
        e.push(cell.div);
        d[i][j] = null;
      }
    }
  await sleep(350);
  e.forEach((e) => e.remove());
  refill_board();
}

async function refill_board() {
  if (i) return;
  i = true;
  let has_cell_to_move;
  do {
    has_cell_to_move = false;
    for (let i = height - 2; i >= 0; i--)
      for (let j = 0; j < width; j++)
        if (d[i][j] && !d[i + 1][j]) {
          d[i + 1][j] = d[i][j];
          d[i][j] = null;
          has_cell_to_move = true;
        }
    if (has_cell_to_move) {
      update_positions();
      await sleep(100);
    }
  } while (has_cell_to_move);
  let found_empty_cell = false;
  for (let j = 0; j < width; j++)
    for (let i = height - 1; i >= 0; i--) // NOTE: filling from top to bottom
      if (!d[i][j]) {
        const cell = truba(j);
        cell.isNewFromTop = true;
        d[i][j] = cell;
        found_empty_cell = true;
      }
  if (found_empty_cell) {
    update_positions();
    await sleep(400);
  }
  i = false;
  clear_triples();
}

function on_resize() {
  const e = width * cell_size;
  const a = Math.min(
    (0.9 * window.innerWidth) / e,
    (0.9 * window.innerHeight) / e
  );
  elContainer.style.transform = `scale(${a})`;
}

let s: HTMLDivElement[][] =
  [...Array(height)].map((_, i) =>
    [...Array(width)].map((_, j) => {
      const elCell = document.createElement("div");
      elCell.classList.add("cell");
      Object.assign(elCell.dataset, {row: `${i}`, col: `${j}`});
      return elCell;
    }));

s.forEach(row => row.forEach(elCell => elBoard.appendChild(elCell)));

let d: (Cell | null)[][] =
  [...Array(height)].map((_, i) =>
    [...Array(width)].map((_, j) =>
      // random_cell()
      fixed_cell(0, 0)
    ));
update_positions({isInitial: true});
window.addEventListener("resize", on_resize);
on_resize();
clear_triples();
