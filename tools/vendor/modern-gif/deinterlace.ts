export function deinterlace(pixels: Uint8Array, width: number): Uint8Array {
  const newPixels = new Uint8Array(pixels.length)
  const rows = pixels.length / width
  // See appendix E.
  const offsets = [0, 4, 2, 1]
  const steps = [8, 8, 4, 2]

  let fromRow = 0
  for (let pass = 0; pass < 4; pass++) {
    for (let toRow = offsets[pass]; toRow < rows; toRow += steps[pass]) {
      newPixels.set(
        pixels.subarray(fromRow * width, (fromRow + 1) * width),
        toRow * width,
      )
      fromRow++
    }
  }

  return newPixels
}
