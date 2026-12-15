import { spots, obstacles } from './room.js'

// All positions are in metres. The stand point leaves space to see the object.
export const apartment = {
  spots,
  eye: 1.49,
  spawn: [0, 2.83],
  pitch: -0.075,
  bounds: [-3.25, 3.25, -2.4, 5.02],
  obstacles,
  corners: [
    [-2.14, -1.82],
    [-0.8, -1.56],
    [1.51, -1.6],
    [-0.73, 1.08],
    [-2.05, 1.13],
    [-2.02, 3.31],
    [0.12, 3.33],
    [0.11, 4.37],
    [1.65, 0.78],
    [1.66, 3.91],
  ],
}

export const deck = {
  spots: {
    rules: { name: '值班公示与须知', at: [-5, 1.55, 14.85], stand: [-5, 13.37] },
    locker: { name: '0719 柜', at: [8.4, 1.45, 10], stand: [7.07, 10] },
    chair: { name: '救生椅', at: [-7, 1.95, 3], stand: [-7, 5.18] },
    clock: { name: '电子钟', at: [0, 4, -14.85], stand: [0, -11.72] },
    start: { name: '第六出发台', at: [5, 0.48, 11.47], stand: [5, 13.14] },
  },
  eye: 1.57,
  spawn: [0, 13.6],
  pitch: -0.17,
  bounds: [-8.65, 8.65, -14.36, 14.55],
  obstacles: [
    [-6.13, 6.13, -11.1, 11.89], // Water and starting blocks
    [-7.73, -6.27, 2.63, 3.46], // Lifeguard chair
    [8.31, 9, 7.77, 12.19], // Lockers
    ...[-1, 1].flatMap((side) =>
      [-7.6, 7.6].map((z) => [6.25 * side - 0.36, 6.25 * side + 0.36, z - 0.32, z + 0.32]),
    ),
  ],
  corners: [
    [-7.33, -12.21],
    [7.33, -12.21],
    [-7.33, 12.75],
    [7.33, 12.75],
    [-8.21, 1.96],
    [-8.21, 4.08],
    [-7.13, -6.7],
    [-7.13, 6.7],
  ],
}

export const water = {
  spots: {
    goggles: { name: '沉底泳镜', at: [-1.2, -2.89, -0.6], stand: [-1.2, 0.3] },
    seven: { name: '水底 7 号口', at: [5, -2.99, -6.9], stand: [4.2, -5.8] },
  },
  eye: -1.5,
  spawn: [-4.4, 9.2],
  yaw: -0.34,
  pitch: -0.14,
  bounds: [-5.6, 5.6, -10.7, 10.7],
  obstacles: [],
  corners: [],
}

export function blocked(area, x, z, open) {
  const [minX, maxX, minZ, maxZ] = area.bounds
  if (x < minX || x > maxX || z < minZ || z > maxZ) return true
  // Wardrobe doors swing outward slightly but must never trap the player inside a sudden hitbox!
  if (open && area === apartment && x < -0.55 && z > 4.22) return true
  return area.obstacles.some(
    ([left, right, top, bottom]) =>
      x > left - 0.19 && x < right + 0.19 && z > top - 0.19 && z < bottom + 0.19,
  )
}

// Shortest unobstructed walk via the corners of the deck or room.
export function path(area, start, goal, open) {
  const nodes = [start, goal, ...area.corners]
  const cost = nodes.map(() => Infinity)
  cost[0] = 0
  const parent = [],
    seen = new Set()
  while (seen.size < nodes.length) {
    let a = -1
    for (let i = 0; i < nodes.length; i++) {
      if (!seen.has(i) && cost[i] < (cost[a] ?? Infinity)) a = i
    }
    if (a < 0 || a === 1) break
    seen.add(a)
    const [x, z] = nodes[a]
    nodes.forEach(([u, v], i) => {
      const length = Math.hypot(x - u, z - v)
      if (seen.has(i) || cost[a] + length >= cost[i]) return
      for (let d = 0.02; d < length; d += 0.02) {
        if (blocked(area, x + ((u - x) * d) / length, z + ((v - z) * d) / length, open)) return
      }
      cost[i] = cost[a] + length
      parent[i] = a
    })
  }
  const route = []
  if (cost[1] === Infinity) return route
  for (let i = 1; i > 0; i = parent[i]) route.unshift(nodes[i])
  return route
}
