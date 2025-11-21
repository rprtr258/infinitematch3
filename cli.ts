const all_colors = ["#FF7824", "#83E522", "#3C6DFF", "#FF246E", "#A133FF"] as const;
const all_shapes = ["square", "circle", "triangle"] as const;

const width = 10;
const height = 10;

type TupleIndices<T extends readonly any[]> = Extract<keyof T, `${number}`> extends `${infer N extends number}` ? N : never;
type Color = TupleIndices<typeof all_colors>;
type Shape = TupleIndices<typeof all_shapes>;

type Cell = [Color, Shape];
type Pos = [number, number];

function random_color(): Color {
  return Math.floor(Math.random() * all_colors.length) as Color;
}

function random_shape(): Shape {
  return Math.floor(Math.random() * all_shapes.length) as Shape;
}

function random_cell(): Cell {
  return [random_color(), random_shape()];
}

type Truba = (j: number) => Cell;

const random_truba = (_: number): Cell => {
  return random_cell();
};
const const_truba = (cols: Cell[][]) => {
  console.log("TRUBA", JSON.stringify(cols));
  const is = [...Array(width)].map(() => 0);
  return (j: number): Cell => {
    const i = is[j];
    is[j] = (i + 1) % cols[j].length;
    return cols[j][i];
  };
};

const C = all_colors.length;
const S = all_shapes.length;
function encode(grid: Cell[][]): bigint {
  const base = BigInt(C * S);
  let acc = 0n;
  for (let i = 0; i < height; i++) {
    for (let j = 0; j < width; j++) {
      const [color, shape] = grid[i][j];
      const id = BigInt(color * S + shape);
      acc = acc * base + id;
    }
  }
  return acc;
}

function list_triples(grid: Cell[][]): Set<Pos> {
  const triples = new Set<Pos>();
  // horizontals
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width - 2; j++) {
      const [color, shape] = grid[i][j];
      if (
        grid[i][j + 1][0] === color &&
        grid[i][j + 2][0] === color
      ) {
        let k = j;
        for (; k < width && grid[i][k][0] === color; )
          triples.add([i, k]), k++;
      }
      if (
        grid[i][j + 1][1] === shape &&
        grid[i][j + 2][1] === shape
      ) {
        let k = j;
        for (; k < width && grid[i][k][1] === shape; )
          triples.add([i, k]), k++;
      }
    }
  // verticals
  for (let j = 0; j < width; j++)
    for (let i = 0; i < height - 2; i++) {
      const [color, shape] = grid[i][j];
      if (
        grid[i + 1][j][0] === color &&
        grid[i + 2][j][0] === color
      ) {
        let k = i;
        for (; k < height && grid[k][j][0] === color; )
          triples.add([k, j]), k++;
      }
      if (
        grid[i + 1][j][1] === shape &&
        grid[i + 2][j][1] === shape
      ) {
        let k = i;
        for (; k < height && grid[k][j][1] === shape; )
          triples.add([k, j]), k++;
      }
    }
  return triples;
}

function refill(grid: Cell[][]) {
  for (let i = 0; i < height; i++) {
    for (let j = 0; j < width; j++) {
      if (grid[i][j] === null) grid[i][j] = random_cell();
    }
  }
}

function main() {
  let grid: Cell[][] = Array.from({length: height}, () => Array.from({length: width}, () => [0, 0]));
  // const truba: Truba = const_truba([...Array(width)].map(() => [random_cell(), random_cell()]));
  const r = () => [random_color(), random_shape()] as Cell;
  const truba: Truba = const_truba([
    [r(), r(), r(), r(), r()],
    [r(), r(), r(), r()],
    [r(), r(), r(), r(), r()],
    [r(), r(), r(), r()],
    [r(), r(), r(), r(), r()],
    [r(), r(), r(), r()],
    [r(), r(), r(), r(), r()],
    [r(), r(), r(), r()],
    [r(), r(), r(), r(), r()],
    [r(), r(), r(), r()],
  ]);
  const seen = new Map<bigint, number>();
  for (let t = 0; ; t++) {
    const code = encode(grid);
    console.log(t, code);
    if (seen.has(code)) {
      console.log(t, "LOOP", seen.get(code), t-seen.get(code)!);
      break;
    }
    seen.set(code, t);

    const triples = list_triples(grid);
    if (triples.size === 0) {
      console.log(t, "STOPPED");
      break;
    }

    for (const [i, j] of triples) {
      grid[i][j] = null as any;
    }
    for (let j = 0; j < width; j++) {
      for (let i = height - 1; i >= 0; i--) {
        if (!grid[i][j]) {
          grid[i][j] = truba(j);
        }
      }
    }

    refill(grid);
  }
}

main();
