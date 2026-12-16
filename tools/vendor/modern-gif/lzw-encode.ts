import type { Writer } from './Writer'

/*码表用固定大小的整型数组：键是 20 位 (prevCode << 8 | k)，0 表示空。
  每次编码/清表只回写本次插入过的键，避免重复分配和整表填充*/
const CODE_TABLE_SIZE = 1 << 20
const codeTable = new Int32Array(CODE_TABLE_SIZE)
const codeTableKeys: number[] = []

function resetCodeTable(): void {
  for (let i = 0; i < codeTableKeys.length; i++)
    codeTable[codeTableKeys[i]] = 0
  codeTableKeys.length = 0
}

export function lzwEncode(minCodeSize: number, data: ArrayLike<number>, writer: Writer): void {
  writer.writeByte(minCodeSize)
  let curSubblock = writer.cursor
  writer.writeByte(0)
  const clearCode = 1 << minCodeSize
  const codeMask = clearCode - 1
  const eoiCode = clearCode + 1
  let nextCode = eoiCode + 1
  let curCodeSize = minCodeSize + 1
  let curShift = 0
  let cur = 0

  function emitBytesToBuffer(bitBlockSize: number): void {
    while (curShift >= bitBlockSize) {
      writer.writeByte(cur & 0xFF)
      cur >>= 8
      curShift -= 8
      if (writer.calculateDistance(curSubblock) === 256) {
        writer.writeByte(255, curSubblock)
        curSubblock = writer.cursor
        writer.writeByte(0)
      }
    }
  }

  function emitCode(c: number): void {
    cur |= c << curShift
    curShift += curCodeSize
    emitBytesToBuffer(8)
  }

  resetCodeTable()
  let ibCode = data[0] & codeMask // Load first input index.
  let curKey: number
  let curCode: number
  let k: number
  emitCode(clearCode) // Spec says first code should be a clear code.
  for (let len = data.length, i = 1; i < len; ++i) {
    k = data[i] & codeMask
    curKey = ibCode << 8 | k // (prev, k) unique tuple.
    curCode = codeTable[curKey] // buffer + k.
    if (curCode === 0) {
      cur |= ibCode << curShift
      curShift += curCodeSize
      emitBytesToBuffer(8)
      if (nextCode === 4096) {
        // Table full, need a clear.
        emitCode(clearCode)
        nextCode = eoiCode + 1
        curCodeSize = minCodeSize + 1
        resetCodeTable()
      }
      else {
        if (nextCode >= (1 << curCodeSize))
          ++curCodeSize
        codeTable[curKey] = nextCode++ // Insert into code table.
        codeTableKeys.push(curKey)
      }
      ibCode = k // Index buffer to single input k.
    }
    else {
      ibCode = curCode // Index buffer to sequence in code table.
    }
  }
  emitCode(ibCode) // There will still be something in the index buffer.
  emitCode(eoiCode) // End Of Information.
  emitBytesToBuffer(1)
  if (writer.calculateDistance(curSubblock) === 1) {
    writer.writeByte(0, curSubblock)
  }
  else {
    writer.writeByte(writer.calculateDistance(curSubblock) - 1, curSubblock)
    writer.writeByte(0)
  }
}
