/*
 * GIF 共享逻辑：由 tools/build-gif-lib.mjs 打进 shearphoto-gif.js。
 * 主线程引擎与 Worker 都从同一个产物里取，不再单独加载 shearphoto-effects-shared.js。
 */

/*末尾被截断的 GIF：保留前面完整帧并补结束符 0x3B；修不了返回 false*/
export function salvageGifBuffer(buffer: any): any {
	const bytes = new Uint8Array(buffer)
	const length = bytes.length
	let offset = 6
	let lastComplete = 0
	let packed: number
	let block: number
	let size: number
	if (length < 14 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46)
		return false
	packed = bytes[offset + 4]
	offset += 7
	if (packed & 0x80)
		offset += Math.pow(2, (packed & 7) + 1) * 3
	if (offset >= length)
		return false
	while (offset < length) {
		block = bytes[offset]
		if (block === 0x3B)
			return false
		if (block === 0x21) {
			offset++
			if (offset >= length)
				break
			offset++
			while (true) {
				if (offset >= length)
					return lastComplete ? finishSalvage(bytes, lastComplete) : false
				size = bytes[offset++]
				if (size === 0)
					break
				if (offset + size > length)
					return lastComplete ? finishSalvage(bytes, lastComplete) : false
				offset += size
			}
			continue
		}
		if (block === 0x2C) {
			offset++
			if (offset + 9 > length)
				break
			packed = bytes[offset + 8]
			offset += 9
			if (packed & 0x80)
				offset += Math.pow(2, (packed & 7) + 1) * 3
			if (offset >= length)
				break
			offset++
			while (true) {
				if (offset >= length)
					return lastComplete ? finishSalvage(bytes, lastComplete) : false
				size = bytes[offset++]
				if (size === 0) {
					lastComplete = offset
					break
				}
				if (offset + size > length)
					return lastComplete ? finishSalvage(bytes, lastComplete) : false
				offset += size
			}
			continue
		}
		break
	}
	return lastComplete ? finishSalvage(bytes, lastComplete) : false
}

function finishSalvage(bytes: Uint8Array, lastComplete: number): any {
	if (!lastComplete || lastComplete >= bytes.length)
		return false
	const result = new Uint8Array(lastComplete + 1)
	result.set(bytes.subarray(0, lastComplete), 0)
	result[lastComplete] = 0x3B
	return result.buffer
}

/*GIF 上限校验：返回 "frames" / "pixels" / ""，文案由调用方按自己的语言拼。
  页面与 Worker 共用这一份口径，正好等于上限不算超限*/
export function validateGifLimits(meta: any, limits: any): string {
	const count = meta && meta.frames ? meta.frames.length : 0
	const pixels = count * ((meta && meta.width) || 0) * ((meta && meta.height) || 0)
	if (limits && limits.maxFrames && count > limits.maxFrames)
		return 'frames'
	if (limits && limits.maxPixels && pixels > limits.maxPixels)
		return 'pixels'
	return ''
}
