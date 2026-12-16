/*
 * GIF 库构建入口：打包插件实际用到的 decode / decodeFrames / encode（Worker 用），
 * 以及主线程侧的 GIF 引擎（下载、特效、保存编排）。
 * 打包完成后通过一次 shearphoto:gif 事件把 API 交给核心（主线程）或 Worker，
 * 不写任何 window / self 全局变量。
 */
import { decode } from './modern-gif/decode'
import { decodeFrames } from './modern-gif/decode-frames'
import { encode } from './modern-gif/encode'
import { attach, compress, preview, cached, release, originalUrl, save } from './gif-engine'
import { salvageGifBuffer, validateGifLimits } from './gif-shared'

interface GifApi {
  decode: typeof decode
  decodeFrames: typeof decodeFrames
  encode: typeof encode
  salvageGifBuffer: typeof salvageGifBuffer
  validateGifLimits: typeof validateGifLimits
  engine: {
    attach: typeof attach
    compress: typeof compress
    preview: typeof preview
    cached: typeof cached
    release: typeof release
    originalUrl: typeof originalUrl
    save: typeof save
  }
}

const api: GifApi = {
  decode,
  decodeFrames,
  encode,
  salvageGifBuffer,
  validateGifLimits,
  engine: { attach, compress, preview, cached, release, originalUrl, save }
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
