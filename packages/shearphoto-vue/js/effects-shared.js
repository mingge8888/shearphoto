/*
 * 特效/GIF 共享工具：同一份代码同时被页面（window）和特效 Worker（self）加载，
 * 避免截断 GIF 修复逻辑在两侧各写一遍、后续改动不同步。
 */
(function(global) {
	"use strict";

	/*截断 GIF：保留最后一个完整帧，补上结束符 0x3B*/
	function finishSalvage(bytes, lastComplete) {
		if (!lastComplete || lastComplete >= bytes.length) return false;
		var result = new Uint8Array(lastComplete + 1);
		result.set(bytes.subarray(0, lastComplete), 0);
		result[lastComplete] = 0x3B;
		return result.buffer;
	}

	/*扫描 GIF 块结构，返回修复后的 ArrayBuffer；无法修复返回 false*/
	function salvageGifBuffer(buffer) {
		var bytes = new Uint8Array(buffer),
			length = bytes.length,
			offset = 6,
			lastComplete = 0,
			packed,
			block,
			size;
		if (length < 14 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) return false;
		packed = bytes[offset + 4];
		offset += 7;
		if (packed & 0x80) offset += Math.pow(2, (packed & 7) + 1) * 3;
		if (offset >= length) return false;
		while (offset < length) {
			block = bytes[offset];
			if (block === 0x3B) return false;
			if (block === 0x21) {
				offset++;
				if (offset >= length) break;
				offset++;
				while (true) {
					if (offset >= length) return lastComplete ? finishSalvage(bytes, lastComplete) : false;
					size = bytes[offset++];
					if (size === 0) break;
					if (offset + size > length) return lastComplete ? finishSalvage(bytes, lastComplete) : false;
					offset += size;
				}
				continue;
			}
			if (block === 0x2C) {
				offset++;
				if (offset + 9 > length) break;
				packed = bytes[offset + 8];
				offset += 9;
				if (packed & 0x80) offset += Math.pow(2, (packed & 7) + 1) * 3;
				if (offset >= length) break;
				offset++;
				while (true) {
					if (offset >= length) return lastComplete ? finishSalvage(bytes, lastComplete) : false;
					size = bytes[offset++];
					if (size === 0) {
						lastComplete = offset;
						break;
					}
					if (offset + size > length) return lastComplete ? finishSalvage(bytes, lastComplete) : false;
					offset += size;
				}
				continue;
			}
			break;
		}
		return lastComplete ? finishSalvage(bytes, lastComplete) : false;
	}

	global.ShearPhotoShared = {
		salvageGifBuffer: salvageGifBuffer
	};
})(typeof self !== "undefined" ? self : this);
