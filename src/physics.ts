// Local +Z is the nose. Pilot right is -X. Model only relative output around hover.
export function mix([yaw, lift, roll, pitch]: number[]) {
  return [-1, 1, -1, 1].map((x, i) => {
    let z = i < 2 ? 1 : -1
    return Math.max(
      0.04,
      Math.min(
        1,
        0.52 + 0.29 * lift + 0.16 * (x * roll - z * pitch - x * z * yaw),
      ),
    )
  })
}
