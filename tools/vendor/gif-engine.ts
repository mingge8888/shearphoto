/*
 * GIF 引擎（主线程侧）：解码、逐帧特效、重编码、导入压缩、保存编排。
 * 由 tools/build-gif-lib.mjs 打进 shearphoto-gif.js，和编解码库同一个产物。
 *
 * 核心只做三件事：加载本脚本、attach(host) 注入画布/特效/尺寸原语、
 * 在需要的位置调用 compress / preview / cached / release / originalUrl / save。
 * GIF 专属状态（帧缓存、特效令牌、源 ID、原始尺寸）全部存在本文件的 WeakMap 里，
 * 不再往实例上挂临时字段，核心源码保持干净。
 */
import { decode } from './modern-gif/decode'
import { decodeFrames } from './modern-gif/decode-frames'
import { encode } from './modern-gif/encode'
import { salvageGifBuffer, validateGifLimits } from './gif-shared'

/** 核心注入的原语：引擎不直接读核心作用域，也不碰 window / document 全局 */
export interface GifHost {
  t: (key: string, args?: any) => string
  createCanvas: (width: number, height: number) => any
  releaseCanvas: (canvas: any) => void
  cropBaseCanvas: (html5: any, instance: any, send: any, source: any, sourceW: number, sourceH: number, keepAlpha: boolean, limit: number) => any
  renderEffectCanvas: (source: any, name: string, type: string, quality: number, success: (canvas: any) => void, fail: (error: any) => void) => void
  runOutputLimits: (limits: any, baseW: number, baseH: number, proportion: any, produce: any, done: any) => void
  getBaseLimit: (arg: any, limits: any) => number
  getOutputSize: (baseW: number, baseH: number, limit: number, proportion: any) => { width: number; height: number }
  worker: () => any
  urlApi: () => any
}

interface GifFrame {
  canvas: any
  delay: number
}

interface GifState {
  sourceKey: any
  sourceId: number
  meta: any
  effectName: string
  effectToken: number
  effectUrl: string | false
  effectFrames: GifFrame[] | null
  effectMeta: any
}

/*特效预览允许的帧像素总量，避免一次处理过多帧导致内存和耗时失控*/
const EFFECT_MAX_PIXELS = 30000000
const EFFECT_MAX_FRAMES = 300
/*保存允许的帧数和总像素，超过时直接给出明确错误，避免解码全部帧导致内存失控*/
const SAVE_MAX_PIXELS = 40000000
const SAVE_MAX_FRAMES = 500

const STATES = new WeakMap<any, GifState>()
let sourceSeq = 0
let HOST: GifHost = null

/** 核心在加载本脚本后调用，注入画布与特效原语 */
export function attach(host: GifHost): void {
  HOST = host
}

function host(): GifHost {
  if (!HOST)
    throw new Error('GIF 引擎缺少宿主注入')
  return HOST
}

function stateOf(instance: any): GifState {
  let state = STATES.get(instance)
  if (!state) {
    state = {
      sourceKey: null,
      sourceId: 0,
      meta: null,
      effectName: '',
      effectToken: 0,
      effectUrl: false,
      effectFrames: null,
      effectMeta: null
    }
    STATES.set(instance, state)
  }
  return state
}

function releaseFrames(frames: any[] | null): void {
  if (!frames)
    return
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i]
    if (frame && frame.canvas)
      frame.canvas.width = frame.canvas.height = 0
  }
}

function createUrl(blob: any): string {
  const urlApi = host().urlApi()
  return urlApi && typeof urlApi.createObjectURL === 'function' ? urlApi.createObjectURL(blob) : ''
}

function revokeUrl(url: string | false): void {
  if (!url)
    return
  const urlApi = host().urlApi()
  if (urlApi && typeof urlApi.revokeObjectURL === 'function')
    urlApi.revokeObjectURL(url)
}

/*帧数 / 总像素上限校验：口径随 gif-shared 一起打包，与 Worker 共用同一份*/
function validateMeta(meta: any, limits: any): void {
  const count = meta && meta.frames ? meta.frames.length : 0
  const code = validateGifLimits(meta, limits)
  if (code === 'frames')
    throw new Error(host().t('error.gif.tooManyFrames', { frames: count, max: limits.maxFrames }))
  if (code === 'pixels')
    throw new Error(host().t('error.gif.tooLarge'))
}

function readBlobBuffer(blob: any, success: (buffer: any) => void, fail: (error: any) => void): void {
  if (typeof FileReader === 'undefined') {
    fail(new Error(host().t('error.file.unsupported')))
    return
  }
  const reader = new FileReader()
  reader.onload = function() {
    success(reader.result)
  }
  reader.onerror = function() {
    fail(new Error(host().t('error.file.read')))
  }
  reader.readAsArrayBuffer(blob)
}

/*读取 GIF 原始字节（Blob 或远程），异步，不在主线程解码*/
function readGifBuffer(instance: any, success: (buffer: any) => void, fail: (error: any) => void): void {
  if (instance._gifSource) {
    readBlobBuffer(instance._gifSource, success, fail)
    return
  }
  if (instance._gifRemoteUrl) {
    if (typeof fetch !== 'function') {
      fail(new Error(host().t('error.gif.unsupported')))
      return
    }
    fetch(instance._gifRemoteUrl).then(function(response: any) {
      if (!response || !response.ok)
        throw new Error(host().t('error.gif.download'))
      return response.arrayBuffer()
    }).then(success, fail)
    return
  }
  fail(new Error(host().t('error.gif.missing')))
}

/*GIF 源唯一 ID：Worker 侧据此缓存解码结果，切换特效不重复解码*/
function sourceIdOf(instance: any): number {
  const state = stateOf(instance)
  const key = instance._gifSource || instance._gifRemoteUrl || null
  if (state.sourceKey !== key) {
    state.sourceKey = key
    state.sourceId = ++sourceSeq
    /*换了 Gif 源，上一张的原始尺寸立即失效，避免保存时按旧宽高换算档位*/
    state.meta = null
  }
  return state.sourceId
}

function rawToCanvas(raw: any): any {
  const canvas = host().createCanvas(raw.width, raw.height)
  canvas.getContext('2d').putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0)
  return canvas
}

function framesFromRaw(rawFrames: any[]): GifFrame[] {
  const frames: GifFrame[] = []
  for (let i = 0; i < rawFrames.length; i++)
    frames.push({ canvas: rawToCanvas(rawFrames[i]), delay: rawFrames[i].delay })
  return frames
}

/*读取 GIF 并解码成逐帧 canvas，供保存和特效预览共用；优先 Worker 解码*/
function readFrameList(instance: any, success: (data: any) => void, fail: (error: any) => void, limits: any): void {
  const worker = host().worker()
  if (worker && worker.supported()) {
    readGifBuffer(instance, function(buffer: any) {
      worker.gifDecode({
        sourceId: sourceIdOf(instance),
        buffer: buffer,
        limits: limits
      }).then(function(res: any) {
        /*记录原始尺寸：保存时换算裁剪坐标与档位尺寸都要用*/
        stateOf(instance).meta = res.meta || { width: res.width, height: res.height }
        success({ meta: res.meta, frames: framesFromRaw(res.frames) })
      }, function(error: any) {
        if (error && error.limit) {
          fail(error)
          return
        }
        readFrameListMain(instance, success, fail, limits)
      })
    }, fail)
    return
  }
  readFrameListMain(instance, success, fail, limits)
}

/*主线程兜底解码：库已经随本文件加载，这里只做 GIF 解析与帧转画布*/
function readFrameListMain(instance: any, success: (data: any) => void, fail: (error: any) => void, limits: any): void {
  readGifBuffer(instance, function(buffer: any) {
    const frameList: GifFrame[] = []
    try {
      let meta: any
      let frames: any[]
      let current = buffer
      try {
        meta = decode(current)
        validateMeta(meta, limits)
        frames = decodeFrames(current, { gif: meta })
        if (!frames || !frames.length)
          throw new Error(host().t('error.gif.frameRead'))
      }
      catch (firstError) {
        const salvaged = salvageGifBuffer(current)
        if (!salvaged)
          throw firstError
        current = salvaged
        meta = decode(current)
        validateMeta(meta, limits)
        frames = decodeFrames(current, { gif: meta })
        if (!frames || !frames.length)
          throw new Error(host().t('error.gif.frameRead'))
      }
      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i]
        const canvas = host().createCanvas(frame.width, frame.height)
        const ctx = canvas.getContext('2d')
        const imageData = ctx.createImageData(frame.width, frame.height)
        imageData.data.set(frame.data)
        ctx.putImageData(imageData, 0, 0)
        frameList.push({
          canvas: canvas,
          delay: typeof frame.delay === 'number' && isFinite(frame.delay) ? frame.delay : 50
        })
        frames[i] = null
      }
      /*主线程解码路径同样记录原始尺寸，供保存尺寸计算使用*/
      stateOf(instance).meta = meta
      success({ meta: meta, frames: frameList })
    }
    catch (error) {
      releaseFrames(frameList)
      fail(/^GIF (帧数|尺寸)/.test(error && error.message || '') ? error : new Error(host().t('error.gif.corrupt')))
    }
  }, fail)
}

/*逐帧应用特效；每帧都在裁剪后的原生画布上处理*/
function applyFramesEffect(instance: any, frames: GifFrame[], name: string, tokenCheck: () => boolean, success: (frames: GifFrame[]) => void, fail: (error: any) => void): void {
  let index = 0
  let finished = false

  function stop(): void {
    finished = true
    releaseFrames(frames)
  }

  function next(): void {
    if (finished)
      return
    if (tokenCheck && !tokenCheck()) {
      stop()
      return
    }
    if (index >= frames.length) {
      finished = true
      success(frames)
      return
    }
    const item = frames[index]
    host().renderEffectCanvas(item.canvas, name, 'image/png', 1, function(canvas: any) {
      if (finished) {
        canvas.width = canvas.height = 0
        return
      }
      if (tokenCheck && !tokenCheck()) {
        canvas.width = canvas.height = 0
        stop()
        return
      }
      if (item.canvas)
        item.canvas.width = item.canvas.height = 0
      item.canvas = canvas
      index++
      next()
    }, function(error: any) {
      stop()
      fail(error)
    })
  }

  next()
}

/*把处理后的帧重新编码成 GIF，保留帧延迟和循环；maxColors 控制调色板大小*/
function encodeFrameList(instance: any, meta: any, frames: GifFrame[], width: number, height: number, success: (buffer: any) => void, fail: (error: any) => void, maxColors: number): void {
  let out: any[] = []
  const colors = maxColors > 0 ? Math.round(maxColors) : 255
  try {
    for (let i = 0; i < frames.length; i++) {
      const item = frames[i]
      const ctx = item.canvas.getContext('2d')
      out.push({
        data: ctx.getImageData(0, 0, width, height).data,
        delay: item.delay
      })
    }
    encode({
      width: width,
      height: height,
      frames: out,
      looped: meta.looped !== false,
      loopCount: meta.loopCount || 0,
      /*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
      maxColors: Math.min(255, Math.max(2, colors))
    }).then(function(arrayBuffer: any) {
      out = null
      success(arrayBuffer)
    }, function(error: any) {
      out = null
      fail(error)
    })
  }
  catch (error) {
    out = null
    fail(error)
  }
}

/*
 * 导入压缩：按 HTML5ZIP 的最大边逐帧缩放后重新编码，
 * 保留帧数、帧间隔和循环；处理失败时回退原图。
 * 是否需要压缩由核心用图片尺寸先做快速判断，命中上限内不会加载本引擎。
 */
export function compress(instance: any, maxEdge: number, maxColors: number, done: (blob: any) => void): void {
  let finished = false

  function finish(blob: any): void {
    if (finished)
      return
    finished = true
    done(blob || false)
  }

  /*导入压缩：解码 + 逐帧缩放 + 编码全部在 Worker 内完成，主线程只收最终 GIF*/
  function encodeFrames(): void {
    const worker = host().worker()
    if (worker && worker.supported()) {
      readGifBuffer(instance, function(buffer: any) {
        worker.gif({
          sourceId: sourceIdOf(instance),
          buffer: buffer,
          name: '',
          maxColors: maxColors,
          scaleMaxEdge: maxEdge,
          wantFrames: false,
          limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
        }).then(function(res: any) {
          if (res.skipped) {
            finish(false)
            return
          }
          finish(new Blob([res.gif], { type: 'image/gif' }))
        }, function(error: any) {
          if (error && error.limit) {
            finish(false)
            return
          }
          encodeFramesMain()
        })
      }, function() {
        finish(false)
      })
      return
    }
    encodeFramesMain()
  }

  function encodeFramesMain(): void {
    readFrameList(instance, function(data: any) {
      const meta = data.meta || {}
      const frames = data.frames || []
      const sourceW = meta.width || (frames[0] && frames[0].canvas.width) || 0
      const sourceH = meta.height || (frames[0] && frames[0].canvas.height) || 0
      if (!sourceW || !sourceH || !frames.length) {
        releaseFrames(frames)
        finish(false)
        return
      }
      /*原图已经不超过限制：保留原文件，避免无意义的重编码和画质损失*/
      if (sourceW <= maxEdge && sourceH <= maxEdge) {
        releaseFrames(frames)
        finish(false)
        return
      }
      const ratio = sourceW / sourceH
      let outW = maxEdge
      let outH = Math.max(1, Math.round(outW / ratio))
      if (outH > maxEdge) {
        outH = maxEdge
        outW = Math.max(1, Math.round(outH * ratio))
      }
      const scaled: GifFrame[] = []
      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i]
        const canvas = host().createCanvas(outW, outH)
        const ctx = canvas.getContext('2d')
        useSmoothing(ctx)
        ctx.drawImage(frame.canvas, 0, 0, frame.canvas.width, frame.canvas.height, 0, 0, outW, outH)
        scaled.push({ canvas: canvas, delay: frame.delay })
      }
      releaseFrames(frames)
      encodeFrameList(instance, meta, scaled, outW, outH, function(buffer: any) {
        releaseFrames(scaled)
        finish(new Blob([buffer], { type: 'image/gif' }))
      }, function() {
        releaseFrames(scaled)
        finish(false)
      }, maxColors)
    }, function() {
      finish(false)
    }, { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS })
  }

  encodeFrames()
}

function useSmoothing(ctx: any): void {
  if (!ctx)
    return
  if ('imageSmoothingEnabled' in ctx)
    ctx.imageSmoothingEnabled = true
  if ('imageSmoothingQuality' in ctx)
    ctx.imageSmoothingQuality = 'high'
}

/*GIF 特效预览：整只 GIF 一次送进 Worker（解码缓存 + 批量帧特效 + 编码），主线程只组装结果*/
export function preview(instance: any, name: string, success: (url: string) => void, fail: (error: any) => void): void {
  const state = stateOf(instance)
  const token = state.effectToken = state.effectToken + 1

  function alive(): boolean {
    return token === state.effectToken && !instance._destroyed
  }

  function abort(error: any): void {
    if (alive())
      fail(error)
  }

  const worker = host().worker()
  if (worker && worker.supported()) {
    readGifBuffer(instance, function(buffer: any) {
      worker.gif({
        sourceId: sourceIdOf(instance),
        buffer: buffer,
        name: name,
        maxColors: 255,
        /*预览清晰度/色数：默认 0 表示不降采样、不降色，保证编辑画面质量；
          需要更快切换可配 gifPreviewMaxEdge（如 240）与 gifPreviewColors（如 216）*/
        previewMaxEdge: instance.arg.gifPreviewMaxEdge > 0 ? Math.round(instance.arg.gifPreviewMaxEdge) : 0,
        previewMaxColors: instance.arg.gifPreviewColors > 0 ? Math.round(instance.arg.gifPreviewColors) : 0,
        /*预览只编码缩小版：LZW 成本随像素量线性下降；全分辨率帧仍带回给保存复用*/
        wantFrames: true,
        limits: { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS }
      }).then(function(res: any) {
        if (!alive())
          return
        /*缓存命中但没带回帧时给空数组：保存时按无缓存处理，重新解码并应用特效*/
        const frames = res.frames && res.frames.length ? framesFromRaw(res.frames) : []
        commit(state, name, new Blob([res.gif], { type: 'image/gif' }), frames, res.meta, success)
      }, function(error: any) {
        if (!alive())
          return
        if (error && error.limit) {
          fail(error)
          return
        }
        previewMain(instance, name, token, success, fail)
      })
    }, abort)
    return
  }
  previewMain(instance, name, token, success, fail)
}

/*收下新预览：先释放上一张的地址与缓存帧，再通知核心换图*/
function commit(state: GifState, name: string, blob: any, frames: GifFrame[], meta: any, success: (url: string) => void): void {
  revokeUrl(state.effectUrl)
  releaseFrames(state.effectFrames)
  const url = createUrl(blob)
  state.effectUrl = url
  state.effectFrames = frames
  state.effectMeta = meta
  state.effectName = name
  success(url)
}

function previewMain(instance: any, name: string, token: number, success: (url: string) => void, fail: (error: any) => void): void {
  const state = stateOf(instance)

  function alive(): boolean {
    return token === state.effectToken && !instance._destroyed
  }

  function abort(error: any): void {
    if (alive())
      fail(error)
  }

  readFrameList(instance, function(data: any) {
    const meta = data.meta
    const frames = data.frames
    const width = meta.width || (frames[0] && frames[0].canvas.width) || 0
    const height = meta.height || (frames[0] && frames[0].canvas.height) || 0
    const pixels = frames.length * width * height
    if (!width || !height) {
      releaseFrames(frames)
      abort(new Error(host().t('error.gif.invalidSize')))
      return
    }
    if (frames.length > EFFECT_MAX_FRAMES) {
      releaseFrames(frames)
      abort(new Error(host().t('error.gif.tooManyFramesForEffect')))
      return
    }
    if (pixels > EFFECT_MAX_PIXELS) {
      releaseFrames(frames)
      abort(new Error(host().t('error.gif.tooLargeForEffect')))
      return
    }
    if (!alive()) {
      releaseFrames(frames)
      return
    }
    applyFramesEffect(instance, frames, name, alive, function(processed: GifFrame[]) {
      if (!alive()) {
        releaseFrames(processed)
        return
      }
      encodeFrameList(instance, meta, processed, width, height, function(buffer: any) {
        if (!alive()) {
          releaseFrames(processed)
          return
        }
        commit(state, name, new Blob([buffer], { type: 'image/gif' }), processed, meta, success)
      }, function(error: any) {
        releaseFrames(processed)
        abort(error)
      })
    }, abort)
  }, abort, { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS })
}

/*取已缓存的预览地址；令牌随缓存一起失效，核心不用关心内部状态*/
export function cached(instance: any, name: string): string | false {
  const state = instance ? STATES.get(instance) : null
  return state && state.effectName === name && state.effectUrl ? state.effectUrl : false
}

/*释放预览缓存并让在途任务失效*/
export function release(instance: any): void {
  if (!instance)
    return
  const state = STATES.get(instance)
  if (!state)
    return
  state.effectToken = state.effectToken + 1
  revokeUrl(state.effectUrl)
  releaseFrames(state.effectFrames)
  state.effectUrl = false
  state.effectFrames = null
  state.effectMeta = null
  state.effectName = ''
}

/*原图可加载地址：导入时核心已经建好，缺失时补一个*/
export function originalUrl(instance: any): string | false {
  if (instance._gifUrl)
    return instance._gifUrl
  const urlApi = host().urlApi()
  if (instance._gifSource && urlApi && typeof urlApi.createObjectURL === 'function')
    instance._gifUrl = urlApi.createObjectURL(instance._gifSource)
  else if (instance._gifRemoteUrl)
    instance._gifUrl = instance._gifRemoteUrl
  return instance._gifUrl || false
}

function parseRotation(value: any): number {
  const degrees = parseFloat(String(value === undefined || value === null ? '' : value))
  return ((Math.round(degrees || 0) % 360) + 360) % 360
}

/*把当前 GIF 逐帧处理并重新编码；有特效时先整帧应用，再裁原生最大档并逐档缩放*/
export function save(html5: any, SendArry: any, instance: any, limits: any, success: (outputs: any[]) => void, fail: (error: any) => void): void {
  const sizes = limits && limits.length ? limits : [0]
  const rotation = parseRotation(SendArry.R)
  let finished = false

  function finish(outputs: any[]): void {
    if (finished)
      return
    finished = true
    success(outputs)
  }

  function fallback(): void {
    if (finished)
      return
    finished = true
    saveOnMain(html5, SendArry, instance, sizes, success, fail)
  }

  const readBuffer = function(): Promise<any> {
    return new Promise(function(resolve, reject) {
      readGifBuffer(instance, resolve, reject)
    })
  }

  ;(async function() {
    const worker = host().worker()
    /*首选：Worker 内完成裁剪 + 分档缩放 + 编码，主线程零像素操作（不建 canvas、不 getImageData）。
      档位尺寸在主线程用既有算法算好后下发，Worker 不再复制一份尺寸逻辑。*/
    if (!worker || !worker.supported()) {
      fallback()
      return
    }

    async function saveWithWorker(meta: any): Promise<void> {
      /*HTML5ZIP 压缩过预览图时，把裁剪框换算回原 GIF 像素空间*/
      const previewW = instance.ImgOWidth || 0
      const coordScale = previewW > 0 ? meta.width / previewW : 1
      const cropX = Math.max(0, Math.round(SendArry.X * coordScale))
      const cropY = Math.max(0, Math.round(SendArry.Y * coordScale))
      const cropW = Math.max(1, Math.round(SendArry.IW * coordScale))
      const cropH = Math.max(1, Math.round(SendArry.IH * coordScale))
      const baseSize = host().getOutputSize(cropW, cropH, host().getBaseLimit(instance.arg, sizes), SendArry.P)
      const tiers: any[] = []
      for (let i = 0; i < sizes.length; i++)
        tiers.push(host().getOutputSize(baseSize.width, baseSize.height, sizes[i], SendArry.P))
      const buffer = await readBuffer()
      const res = await worker.gifSave({
        sourceId: sourceIdOf(instance),
        buffer: buffer,
        crop: { X: cropX, Y: cropY, IW: cropW, IH: cropH },
        rotation: rotation,
        tiers: tiers,
        name: stateOf(instance).effectName || '',
        maxColors: 255,
        limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
      })
      let outputs: any[]
      /*成功分支内部抛错时也回退，避免 Promise 悬挂导致界面一直停在"正在保存"*/
      try {
        outputs = (res.outputs || []).map(function(item: any) {
          return {
            blob: new Blob([item.gif], { type: 'image/gif' }),
            width: item.width,
            height: item.height,
            reused: false
          }
        })
        if (!outputs.length)
          throw new Error(host().t('error.gif.emptyOutput'))
      }
      catch (error) {
        fallback()
        return
      }
      finish(outputs)
    }

    try {
      const state = stateOf(instance)
      /*先过一遍源 ID：换了 GIF 源会顺带清掉旧的原始尺寸*/
      sourceIdOf(instance)
      let meta = state.meta
      if (!meta || !(meta.width > 0)) {
        /*只导入、没开过特效时还没有 meta：先用 Worker 解码一次拿尺寸，解码结果会被后续保存复用*/
        const buffer = await readBuffer()
        const decoded = await worker.gifDecode({
          sourceId: sourceIdOf(instance),
          buffer: buffer,
          limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
        })
        meta = state.meta = decoded.meta || { width: decoded.width, height: decoded.height }
      }
      if (!meta || !(meta.width > 0)) {
        fallback()
        return
      }
      await saveWithWorker(meta)
    }
    catch (error) {
      fallback()
    }
  })().catch(function() {
    fallback()
  })
}

/*主线程兜底：逐帧裁剪 + 分档缩放 + 编码，全程复用核心的画布原语*/
function saveOnMain(html5: any, SendArry: any, instance: any, sizes: any[], success: (outputs: any[]) => void, fail: (error: any) => void): void {
  const state = stateOf(instance)

  function start(data: any): void {
    const meta = data.meta || {}
    let sourceFrames: GifFrame[] = data.frames
    /*复用预览缓存时，缓存帧属于引擎状态，不能在这里释放*/
    const ownsSource = data.ownsFrames !== false
    /*true 表示 sourceFrames 已经是整帧特效结果，不需要再应用*/
    const effectBaked = !!data.effectBaked
    const effectName = state.effectName || ''
    /*基准档：output = 最大实际输出档（默认）；native = 原生尺寸*/
    const baseLimit = host().getBaseLimit(instance.arg, sizes)
    let baseFrames: GifFrame[] = []
    /*原始 GIF 帧尺寸：HTML5ZIP 压缩后预览更小，裁剪坐标要映射回原图*/
    const sourceW = meta.width || (sourceFrames[0] && sourceFrames[0].canvas.width) || 0
    const sourceH = meta.height || (sourceFrames[0] && sourceFrames[0].canvas.height) || 0
    const previewW = instance.ImgOWidth || 0
    const coordScale = sourceW > 0 && previewW > 0 ? sourceW / previewW : 1
    let cropW = SendArry.IW
    let cropH = SendArry.IH
    const cropSend: any = {}
    for (const key in SendArry) {
      if (Object.prototype.hasOwnProperty.call(SendArry, key))
        cropSend[key] = SendArry[key]
    }
    let baseWidth = 0
    let baseHeight = 0
    let targetCanvas: any = null
    let targetCtx: any = null

    /*预览图被 HTML5ZIP 压缩时，把裁剪框坐标换算到原 GIF 像素空间*/
    if (coordScale !== 1) {
      cropW = Math.max(1, Math.round(SendArry.IW * coordScale))
      cropH = Math.max(1, Math.round(SendArry.IH * coordScale))
      cropSend.X = Math.round(SendArry.X * coordScale)
      cropSend.Y = Math.round(SendArry.Y * coordScale)
      cropSend.IW = cropW
      cropSend.IH = cropH
    }

    function cleanup(): void {
      releaseFrames(baseFrames)
      baseFrames = []
      if (ownsSource)
        releaseFrames(sourceFrames)
      sourceFrames = []
      host().releaseCanvas(targetCanvas)
      targetCanvas = targetCtx = null
    }

    /*把一帧裁到基准档，结果放到 baseFrames，不修改原始帧*/
    function cropFrame(sourceCanvas: any, delay: number): boolean {
      cropSend.IW = cropW
      cropSend.IH = cropH
      let baseCanvas
      try {
        baseCanvas = host().cropBaseCanvas(html5, instance, cropSend, sourceCanvas, sourceW, sourceH, true, baseLimit)
      }
      catch (error) {
        cleanup()
        fail(error)
        return false
      }
      if (!baseWidth) {
        baseWidth = baseCanvas.width
        baseHeight = baseCanvas.height
        if (!(baseWidth > 0 && baseHeight > 0)) {
          host().releaseCanvas(baseCanvas)
          cleanup()
          fail(new Error(host().t('error.gif.invalidOutputSize')))
          return false
        }
      }
      baseFrames.push({ canvas: baseCanvas, delay: delay })
      return true
    }

    /*特效渲染转成 Promise：供逐帧管线 await*/
    const renderEffectAsync = function(canvas: any): Promise<any> {
      return new Promise(function(resolve, reject) {
        host().renderEffectCanvas(canvas, effectName, 'image/png', 1, resolve, reject)
      })
    }

    /*逐帧准备基准档：有特效且未缓存时，先对整帧应用特效，再裁基准档*/
    async function prepareFrame(frameIndex: number): Promise<void> {
      while (frameIndex < sourceFrames.length) {
        const item = sourceFrames[frameIndex]
        if (!effectName || effectBaked) {
          if (!cropFrame(item.canvas, item.delay))
            return
          frameIndex++
          continue
        }
        let effectFrame
        try {
          effectFrame = await renderEffectAsync(item.canvas)
        }
        catch (error) {
          cleanup()
          fail(error)
          return
        }
        if (!cropFrame(effectFrame, item.delay)) {
          host().releaseCanvas(effectFrame)
          return
        }
        host().releaseCanvas(effectFrame)
        frameIndex++
      }
      encodeTiers()
    }

    /*逐档从基准档缩放并编码；复用逻辑由 runOutputLimits 处理*/
    function encodeTiers(): void {
      host().runOutputLimits(sizes, baseWidth, baseHeight, SendArry.P, function(target: any, done: (output: any) => void) {
        const width = target.width
        const height = target.height

        function buildOut(): any[] {
          const out: any[] = []
          let frameIndex = 0
          while (frameIndex < baseFrames.length) {
            const item = baseFrames[frameIndex]
            /*目标与基准档一致时直接取像素，省掉一次整帧拷贝*/
            if (width === baseWidth && height === baseHeight) {
              out.push({
                data: item.canvas.getContext('2d').getImageData(0, 0, width, height).data,
                delay: item.delay
              })
              frameIndex++
              continue
            }
            if (!targetCanvas) {
              targetCanvas = host().createCanvas(baseWidth, baseHeight)
              targetCtx = targetCanvas.getContext('2d')
            }
            const send = { X: 0, Y: 0, IW: baseWidth, IH: baseHeight, R: 0, P: SendArry.P }
            html5.CtxDrawImage(targetCtx, send, targetCanvas, instance, item.canvas, true, target.limit, baseWidth, baseHeight)
            out.push({
              data: targetCtx.getImageData(0, 0, width, height).data,
              delay: item.delay
            })
            frameIndex++
          }
          return out
        }

        function releaseTarget(): void {
          host().releaseCanvas(targetCanvas)
          targetCanvas = targetCtx = null
        }

        function failEncode(error: any): void {
          releaseTarget()
          cleanup()
          fail(error)
        }

        function finishEncode(buffer: any): void {
          releaseTarget()
          done({
            blob: new Blob([buffer], { type: 'image/gif' }),
            width: width,
            height: height,
            reused: false
          })
        }

        async function encodeOnMain(out: any[]): Promise<any> {
          const task = encode({
            width: width,
            height: height,
            frames: out,
            looped: meta.looped !== false,
            loopCount: meta.loopCount || 0,
            /*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
            maxColors: 255
          })
          if (!task || typeof task.then !== 'function')
            throw new TypeError()
          return task
        }

        async function encodeWithWorker(): Promise<any> {
          const out = buildOut()
          const buffers = out.map(function(frame: any) { return frame.data.buffer })
          const task = host().worker().gifEncode({
            width: width,
            height: height,
            looped: meta.looped !== false,
            loopCount: meta.loopCount || 0,
            maxColors: 255,
            frames: out.map(function(frame: any) { return { buffer: frame.data.buffer, delay: frame.delay } })
          }, buffers)
          if (!task || typeof task.then !== 'function')
            throw new TypeError()
          const res = await task
          return res.gif
        }

        /*首选：基准帧位图并行转移给 Worker，主线程不做任何 getImageData 读回*/
        async function encodeWithBitmaps(): Promise<any> {
          if (typeof createImageBitmap !== 'function')
            return encodeWithWorker()
          const bitmaps = await Promise.all(baseFrames.map(function(frame: GifFrame) {
            return createImageBitmap(frame.canvas)
          }))
          const task = host().worker().gifEncodeBitmaps({
            width: width,
            height: height,
            baseWidth: baseWidth,
            baseHeight: baseHeight,
            looped: meta.looped !== false,
            loopCount: meta.loopCount || 0,
            maxColors: 255,
            frames: bitmaps.map(function(bitmap: any, i: number) {
              return { bitmap: bitmap, delay: baseFrames[i].delay }
            })
          }, bitmaps)
          if (!task || typeof task.then !== 'function')
            throw new TypeError()
          const res = await task
          return res.gif
        }

        ;(async function() {
          try {
            let gif
            const worker = host().worker()
            if (worker && worker.supported()) {
              try {
                gif = await encodeWithBitmaps()
              }
              catch (error) {
                if (error && (error.limit || error.code === 'EFFECT_TIMEOUT'))
                  throw error
                /*Worker 编码失败：buffer 已转移，重新读回像素再走主线程兜底*/
                gif = await encodeOnMain(buildOut())
              }
            }
            else {
              gif = await encodeOnMain(buildOut())
            }
            finishEncode(gif)
          }
          catch (error) {
            failEncode(error)
          }
        })()
      }, function(results: any[]) {
        cleanup()
        success(results)
      })
    }

    prepareFrame(0).catch(function(error: any) {
      cleanup()
      fail(error)
    })
  }

  /*特效预览已缓存整帧特效结果时直接复用，避免保存时重复计算*/
  if (state.effectName && state.effectFrames && state.effectFrames.length) {
    start({
      meta: state.effectMeta,
      frames: state.effectFrames,
      ownsFrames: false,
      effectBaked: true
    })
    return
  }
  /*始终重新读取原 GIF 帧：有特效时先把整帧加上特效，再裁原生最大档*/
  readFrameList(instance, start, fail, { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS })
}
