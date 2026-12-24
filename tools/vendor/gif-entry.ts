/*
 * GIF 编解码库构建入口：只打包 decode / decodeFrames / encode 与截断修复、上限校验。
 * 主线程侧的 GIF 编排已内置核心；本产物只在 Worker 内或主线程兜底解码/编码时按需加载。
 * 打包完成后通过一次 shearphoto:gif 事件把 API 交给核心或 Worker，
 * 不写任何 window / self 全局变量。
 */
import { decode } from './modern-gif/decode'
import { decodeFrames } from './modern-gif/decode-frames'
import { encode } from './modern-gif/encode'
import { salvageGifBuffer, validateGifLimits } from './gif-shared'

interface GifApi {
  decode: typeof decode
  decodeFrames: typeof decodeFrames
  encode: typeof encode
  salvageGifBuffer: typeof salvageGifBuffer
  validateGifLimits: typeof validateGifLimits
}

const api: GifApi = {
  decode,
  decodeFrames,
  encode,
  salvageGifBuffer,
  validateGifLimits
}

function deliver(payload: GifApi): void {
  const ctor: any = typeof CustomEvent !== 'undefined' ? CustomEvent : null
  const target: any = typeof document !== 'undefined' && document && typeof (document as any).dispatchEvent === 'function'
    ? document
    : (typeof self !== 'undefined' && self && typeof (self as any).dispatchEvent === 'function' ? self : null)
  if (!target || typeof target.dispatchEvent !== 'function')
    return
  let event: any = null
  if (ctor) {
    try {
      event = new ctor('shearphoto:gif', { detail: payload })
    }
    catch (error) {
      event = null
    }
  }
  if (!event && typeof document !== 'undefined' && document && typeof (document as any).createEvent === 'function') {
    event = document.createEvent('CustomEvent')
    event.initCustomEvent('shearphoto:gif', false, false, payload)
  }
  if (event)
    target.dispatchEvent(event)
}

deliver(api)
