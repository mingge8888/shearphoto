(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // tools/vendor/modern-gif/utils.ts
  var SIGNATURE = "GIF";
  var VERSIONS = ["87a", "89a"];
  var IMAGE_DESCRIPTOR = 44;
  var EXTENSION = 33;
  var EXTENSION_APPLICATION = 255;
  var EXTENSION_APPLICATION_BLOCK_SIZE = 11;
  var EXTENSION_COMMENT = 254;
  var EXTENSION_GRAPHIC_CONTROL = 249;
  var EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE = 4;
  var EXTENSION_PLAIN_TEXT = 1;
  var EXTENSION_PLAIN_TEXT_BLOCK_SIZE = 1;
  var TRAILER = 59;
  function mergeBuffers(buffers) {
    const container = new Uint8Array(
      buffers.reduce((total, array) => total + array.byteLength, 0)
    );
    buffers.reduce((offset, array) => {
      container.set(array, offset);
      return offset + array.byteLength;
    }, 0);
    return container;
  }
  function resovleSource(source, output, options) {
    let buffer;
    if (ArrayBuffer.isView(source)) {
      buffer = source.buffer;
    } else if (source instanceof ArrayBuffer) {
      buffer = source;
    } else {
      const canvas = document.createElement("canvas");
      const { width, height } = options || {};
      const context2d = canvas.getContext("2d");
      if (!context2d) {
        throw new Error("Failed to create canvas context2d");
      }
      canvas.width = width != null ? width : "width" in source ? typeof source.width === "number" ? source.width : source.width.baseVal.value : 0;
      canvas.height = height != null ? height : "height" in source ? typeof source.height === "number" ? source.height : source.height.baseVal.value : 0;
      context2d.drawImage(source, 0, 0, canvas.width, canvas.height);
      buffer = context2d.getImageData(0, 0, canvas.width, canvas.height).data.buffer;
    }
    switch (output) {
      case "uint8Array":
        return new Uint8Array(buffer);
      case "uint8ClampedArray":
        return new Uint8ClampedArray(buffer);
      case "dataView":
        return new DataView(buffer);
      default:
        throw new Error("Unsupported output format");
    }
  }
  function createImage(url) {
    const img = new Image();
    img.decoding = "sync";
    img.loading = "eager";
    img.crossOrigin = "anonymous";
    img.src = url;
    return img;
  }
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = createImage(url);
      img.onload = () => resolve(img);
      img.onerror = reject;
    });
  }

  // tools/vendor/modern-gif/Reader.ts
  var Reader = class {
    constructor(source) {
      __publicField(this, "_view");
      __publicField(this, "offset", 0);
      this._view = resovleSource(source, "dataView");
    }
    readByte() {
      return this._view.getUint8(this.offset++);
    }
    readBytes(length) {
      return Array.from({ length }).map(() => this.readByte());
    }
    readString(length) {
      return String.fromCharCode(...this.readBytes(length));
    }
    readUnsigned() {
      return [this._view.getUint16(this.offset, true), this.offset += 2][0];
    }
    readBits() {
      return this._view.getUint8(this.offset++).toString(2).padStart(8, "0").split("").map(Number);
    }
    readColorTable(length) {
      return Array.from({ length }, () => Array.from(this.readBytes(3)));
    }
    readSubBlock() {
      const block = [];
      while (true) {
        const val = this.readByte();
        if (val === 0 && this._view.getUint8(this.offset) !== 0)
          break;
        block.push(val);
      }
      return block;
    }
  };

  // tools/vendor/modern-gif/decode.ts
  function decode(source) {
    const gif = {};
    const reader = new Reader(source);
    const createFrame = () => ({ index: 0, delay: 100, disposal: 0 });
    const signature = reader.readString(3);
    const version = reader.readString(3);
    if (signature !== SIGNATURE || !VERSIONS.includes(version)) {
      throw new Error("This is not a 87a/89a GIF data.");
    }
    gif.version = version;
    gif.width = reader.readUnsigned();
    gif.height = reader.readUnsigned();
    const bits = reader.readBits();
    gif.globalColorTable = Boolean(bits[0]);
    gif.colorResoluTion = Number.parseInt(bits.slice(1, 4).join(""), 2) + 1;
    gif.colorTableSorted = Boolean(bits[4]);
    const colorTableSize = Number.parseInt(bits.slice(5, 8).join(""), 2);
    gif.colorTableSize = 2 ** (colorTableSize + 1);
    gif.backgroundColorIndex = reader.readByte();
    gif.pixelAspectRatio = reader.readByte();
    if (gif.globalColorTable) {
      if (gif.colorTableSize) {
        gif.colorTable = reader.readColorTable(gif.colorTableSize);
      } else {
        reader.readSubBlock();
      }
    }
    gif.frames = [];
    let frame = createFrame();
    const flags = [];
    const extensionFlags = [];
    while (true) {
      const flag = reader.readByte();
      flags.push(flag);
      if (flag === IMAGE_DESCRIPTOR) {
        frame.left = reader.readUnsigned();
        frame.top = reader.readUnsigned();
        frame.width = reader.readUnsigned();
        frame.height = reader.readUnsigned();
        const bits2 = reader.readBits();
        frame.localColorTable = Boolean(bits2[0]);
        frame.interlaced = Boolean(bits2[1]);
        frame.colorTableSorted = Boolean(bits2[2]);
        frame.reserved = Number.parseInt(bits2.slice(3, 5).join(""), 2);
        const colorTableSize2 = Number.parseInt(bits2.slice(5, 8).join(""), 2);
        frame.colorTableSize = 2 ** (colorTableSize2 + 1);
        if (frame.localColorTable) {
          frame.colorTable = reader.readColorTable(frame.colorTableSize);
        }
        frame.lzwMinCodeSize = reader.readByte();
        frame.dataPositions = [];
        while (true) {
          const length = reader.readByte();
          if (length === 0)
            break;
          const offset = reader.offset;
          frame.dataPositions.push([offset, length]);
          reader.offset = offset + length;
        }
        gif.frames.push(frame);
        frame = createFrame();
        frame.index = gif.frames.length;
        continue;
      }
      if (flag === EXTENSION) {
        const extensionFlag = reader.readByte();
        extensionFlags.push(extensionFlag);
        if (extensionFlag === EXTENSION_APPLICATION) {
          if (reader.readByte() !== EXTENSION_APPLICATION_BLOCK_SIZE)
            continue;
          const application = {
            identifier: reader.readString(8),
            code: reader.readString(3),
            data: []
          };
          if (`${application.identifier}${application.code}` === "NETSCAPE2.0") {
            if (reader.readByte() === 3) {
              gif.looped = Boolean(reader.readByte());
              gif.loopCount = reader.readUnsigned();
            }
          }
          application.data = reader.readSubBlock();
          frame.application = application;
          continue;
        }
        if (extensionFlag === EXTENSION_COMMENT) {
          frame.comment = reader.readSubBlock().map((val) => String.fromCharCode(val)).join("");
          continue;
        }
        if (extensionFlag === EXTENSION_GRAPHIC_CONTROL) {
          if (reader.readByte() !== EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE)
            continue;
          const bits2 = reader.readBits();
          const graphicControl = {
            // ↓ <Packed Fields>
            reserved: Number.parseInt(bits2.slice(0, 3).join(""), 2),
            disposal: Number.parseInt(bits2.slice(3, 6).join(""), 2),
            userInput: Boolean(bits2[6]),
            transparent: Boolean(bits2[7]),
            // ↑ <Packed Fields>
            delayTime: reader.readUnsigned(),
            transparentIndex: reader.readByte()
          };
          reader.readSubBlock();
          frame.graphicControl = graphicControl;
          frame.disposal = graphicControl.disposal;
          frame.delay = (graphicControl.delayTime || 10) * 10;
          continue;
        }
        if (extensionFlag === EXTENSION_PLAIN_TEXT) {
          if (reader.readByte() !== EXTENSION_PLAIN_TEXT_BLOCK_SIZE)
            continue;
          frame.plainText = {
            left: reader.readUnsigned(),
            top: reader.readUnsigned(),
            width: reader.readUnsigned(),
            height: reader.readUnsigned(),
            cellWidth: reader.readByte(),
            cellHeight: reader.readByte(),
            colorIndex: reader.readByte(),
            backgroundColorIndex: reader.readByte(),
            data: reader.readSubBlock()
          };
          continue;
        }
        console.warn(
          `Unknown extension block: 0x${extensionFlag.toString(16)}`,
          flags.slice(0, flags.length - 1).map((val) => `0x${val.toString(16)}`),
          extensionFlags.slice(0, extensionFlags.length - 1).map((val) => `0x${val.toString(16)}`)
        );
        continue;
      }
      if (flag === TRAILER)
        break;
      console.warn(
        `Unknown block: 0x${flag.toString(16)}`,
        flags.slice(0, flags.length - 1).map((val) => `0x${val.toString(16)}`),
        extensionFlags.slice(0, extensionFlags.length - 1).map((val) => `0x${val.toString(16)}`)
      );
    }
    return gif;
  }

  // tools/vendor/modern-gif/create-worker.ts
  function createWorker(options) {
    const callbacks = /* @__PURE__ */ new Map();
    const { workerUrl } = options;
    let { workerNumber = 1 } = options;
    const workers = [...Array.from({ length: workerUrl ? workerNumber : 0 })].map(() => {
      try {
        const worker = new Worker(workerUrl);
        worker.onmessage = onMessage;
        return worker;
      } catch (err) {
        console.warn(err);
        return null;
      }
    }).filter(Boolean);
    workerNumber = workers.length;
    function onMessage(event) {
      var _a;
      const { id, data } = event.data;
      (_a = callbacks.get(id)) == null ? void 0 : _a(data);
      callbacks.delete(id);
    }
    const getWorker = /* @__PURE__ */ (function() {
      let id = 0;
      return (index) => workers[(index != null ? index : id++) % workerNumber];
    })();
    const call = /* @__PURE__ */ (function() {
      let id = 0;
      return (type, data, transfer, index) => {
        return new Promise((resolve) => {
          const worker = getWorker(index);
          if (!worker)
            return resolve(void 0);
          callbacks.set(id, resolve);
          worker.postMessage({ id: id++, type, data }, { transfer });
        });
      };
    })();
    return {
      call
    };
  }

  // tools/vendor/modern-gif/deinterlace.ts
  function deinterlace(pixels, width) {
    const newPixels = new Uint8Array(pixels.length);
    const rows = pixels.length / width;
    const offsets = [0, 4, 2, 1];
    const steps = [8, 8, 4, 2];
    let fromRow = 0;
    for (let pass = 0; pass < 4; pass++) {
      for (let toRow = offsets[pass]; toRow < rows; toRow += steps[pass]) {
        newPixels.set(
          pixels.subarray(fromRow * width, (fromRow + 1) * width),
          toRow * width
        );
        fromRow++;
      }
    }
    return newPixels;
  }

  // tools/vendor/modern-gif/lzw-decode.ts
  function lzwDecode(minCodeSize, data, pixelCount) {
    const MAX_STACK_SIZE = 4096;
    const nullCode = -1;
    const npix = pixelCount;
    let available, codeMask, codeSize, inCode, oldCode, code, i;
    const dstPixels = new Uint8Array(pixelCount);
    const prefix = new Uint16Array(MAX_STACK_SIZE);
    const suffix = new Uint8Array(MAX_STACK_SIZE);
    const pixelStack = new Uint8Array(MAX_STACK_SIZE + 1);
    const dataSize = minCodeSize;
    const clear = 1 << dataSize;
    const endOfInformation = clear + 1;
    available = clear + 2;
    oldCode = nullCode;
    codeSize = dataSize + 1;
    codeMask = (1 << codeSize) - 1;
    for (code = 0; code < clear; code++) {
      prefix[code] = 0;
      suffix[code] = code;
    }
    let datum, bits, first, top, pi, bi;
    datum = bits = first = top = pi = bi = 0;
    for (i = 0; i < npix; ) {
      if (top === 0) {
        if (bits < codeSize) {
          datum += data[bi] << bits;
          bits += 8;
          bi++;
          continue;
        }
        code = datum & codeMask;
        datum >>= codeSize;
        bits -= codeSize;
        if (code > available || code === endOfInformation) {
          break;
        }
        if (code === clear) {
          codeSize = dataSize + 1;
          codeMask = (1 << codeSize) - 1;
          available = clear + 2;
          oldCode = nullCode;
          continue;
        }
        if (oldCode === nullCode) {
          pixelStack[top++] = suffix[code];
          oldCode = code;
          first = code;
          continue;
        }
        inCode = code;
        if (code === available) {
          pixelStack[top++] = first;
          code = oldCode;
        }
        while (code > clear) {
          pixelStack[top++] = suffix[code];
          code = prefix[code];
        }
        first = suffix[code] & 255;
        pixelStack[top++] = first;
        if (available < MAX_STACK_SIZE) {
          prefix[available] = oldCode;
          suffix[available] = first;
          available++;
          if ((available & codeMask) === 0 && available < MAX_STACK_SIZE) {
            codeSize++;
            codeMask += available;
          }
        }
        oldCode = inCode;
      }
      top--;
      dstPixels[pi++] = pixelStack[top];
      i++;
    }
    return dstPixels;
  }

  // tools/vendor/modern-gif/decode-frames.ts
  function decodeFrames(source, options) {
    const array = resovleSource(source, "uint8Array");
    if (options == null ? void 0 : options.workerUrl) {
      return createWorker({ workerUrl: options.workerUrl }).call(
        "frames:decode",
        array,
        [array.buffer]
      );
    }
    const {
      gif = decode(source),
      range
    } = options != null ? options : {};
    const {
      width: globalWidth,
      height: globalHeight,
      colorTable: globalColorTable,
      frames: globalFrames
    } = gif;
    const frames = range ? globalFrames.slice(range[0], range[1] + 1) : globalFrames;
    const hasDisposal3 = frames.some((frame) => frame.disposal === 3);
    let pixels = new Uint8ClampedArray(globalWidth * globalHeight * 4);
    let previousFrame;
    let previousPixels = pixels.slice();
    return frames.map((frame) => {
      var _a;
      const {
        left,
        top,
        width,
        height,
        interlaced,
        localColorTable,
        colorTable,
        lzwMinCodeSize,
        dataPositions,
        graphicControl,
        delay,
        disposal
      } = frame;
      const previousDisposal = previousFrame == null ? void 0 : previousFrame.disposal;
      const bottom = top + height;
      const {
        transparent,
        transparentIndex: localTransparentIndex
      } = graphicControl != null ? graphicControl : {};
      const palette = localColorTable ? colorTable : globalColorTable;
      const transparentIndex = transparent ? localTransparentIndex : -1;
      const compressedData = mergeBuffers(
        dataPositions.map(
          ([begin, length]) => array.subarray(begin, begin + length)
        )
      );
      let colorIndexes = lzwDecode(lzwMinCodeSize, compressedData, width * height);
      if (interlaced) {
        colorIndexes = deinterlace(colorIndexes, width);
      }
      if (previousDisposal === 3) {
        pixels = previousPixels.slice();
      } else if (previousDisposal === 2) {
        const { left: left2, top: top2, width: width2, height: height2 } = previousFrame;
        const bottom2 = top2 + height2;
        for (let y = top2; y < bottom2; y++) {
          const globalOffset = y * globalWidth + left2;
          for (let x = 0; x < width2; x++) {
            const index = (globalOffset + x) * 4;
            pixels[index] = pixels[index + 1] = pixels[index + 2] = pixels[index + 3] = 0;
          }
        }
      }
      for (let y = top; y < bottom; y++) {
        const globalOffset = y * globalWidth + left;
        const localOffset = (y - top) * width;
        for (let x = 0; x < width; x++) {
          const colorIndex = colorIndexes[localOffset + x];
          const index = (globalOffset + x) * 4;
          if (colorIndex !== transparentIndex) {
            const [r, g, b] = (_a = palette == null ? void 0 : palette[colorIndex]) != null ? _a : [0, 0, 0];
            pixels[index] = r;
            pixels[index + 1] = g;
            pixels[index + 2] = b;
            pixels[index + 3] = 255;
          }
        }
      }
      if (hasDisposal3 && disposal !== 1 && disposal !== 3) {
        previousPixels = pixels.slice();
      }
      previousFrame = frame;
      return {
        width: globalWidth,
        height: globalHeight,
        delay,
        data: pixels.slice()
      };
    });
  }

  // tools/vendor/modern-palette/utils.ts
  var IN_BROWSER = typeof window !== "undefined";
  var K = (1 << 16) - 1;
  var K2 = K * K;
  var P = (1 << 9) - 1;
  var gammaToLinear = [
    0,
    20,
    40,
    60,
    80,
    99,
    119,
    139,
    159,
    179,
    199,
    219,
    241,
    264,
    288,
    313,
    340,
    367,
    396,
    427,
    458,
    491,
    526,
    562,
    599,
    637,
    677,
    718,
    761,
    805,
    851,
    898,
    947,
    997,
    1048,
    1101,
    1156,
    1212,
    1270,
    1330,
    1391,
    1453,
    1517,
    1583,
    1651,
    1720,
    1790,
    1863,
    1937,
    2013,
    2090,
    2170,
    2250,
    2333,
    2418,
    2504,
    2592,
    2681,
    2773,
    2866,
    2961,
    3058,
    3157,
    3258,
    3360,
    3464,
    3570,
    3678,
    3788,
    3900,
    4014,
    4129,
    4247,
    4366,
    4488,
    4611,
    4736,
    4864,
    4993,
    5124,
    5257,
    5392,
    5530,
    5669,
    5810,
    5953,
    6099,
    6246,
    6395,
    6547,
    6700,
    6856,
    7014,
    7174,
    7335,
    7500,
    7666,
    7834,
    8004,
    8177,
    8352,
    8528,
    8708,
    8889,
    9072,
    9258,
    9445,
    9635,
    9828,
    10022,
    10219,
    10417,
    10619,
    10822,
    11028,
    11235,
    11446,
    11658,
    11873,
    12090,
    12309,
    12530,
    12754,
    12980,
    13209,
    13440,
    13673,
    13909,
    14146,
    14387,
    14629,
    14874,
    15122,
    15371,
    15623,
    15878,
    16135,
    16394,
    16656,
    16920,
    17187,
    17456,
    17727,
    18001,
    18277,
    18556,
    18837,
    19121,
    19407,
    19696,
    19987,
    20281,
    20577,
    20876,
    21177,
    21481,
    21787,
    22096,
    22407,
    22721,
    23038,
    23357,
    23678,
    24002,
    24329,
    24658,
    24990,
    25325,
    25662,
    26001,
    26344,
    26688,
    27036,
    27386,
    27739,
    28094,
    28452,
    28813,
    29176,
    29542,
    29911,
    30282,
    30656,
    31033,
    31412,
    31794,
    32179,
    32567,
    32957,
    33350,
    33745,
    34143,
    34544,
    34948,
    35355,
    35764,
    36176,
    36591,
    37008,
    37429,
    37852,
    38278,
    38706,
    39138,
    39572,
    40009,
    40449,
    40891,
    41337,
    41785,
    42236,
    42690,
    43147,
    43606,
    44069,
    44534,
    45002,
    45473,
    45947,
    46423,
    46903,
    47385,
    47871,
    48359,
    48850,
    49344,
    49841,
    50341,
    50844,
    51349,
    51858,
    52369,
    52884,
    53401,
    53921,
    54445,
    54971,
    55500,
    56032,
    56567,
    57105,
    57646,
    58190,
    58737,
    59287,
    59840,
    60396,
    60955,
    61517,
    62082,
    62650,
    63221,
    63795,
    64372,
    64952,
    65535
  ];
  var linear2srgb = [
    0,
    6,
    13,
    18,
    22,
    25,
    28,
    31,
    34,
    36,
    38,
    40,
    42,
    44,
    46,
    48,
    50,
    51,
    53,
    54,
    56,
    57,
    59,
    60,
    61,
    62,
    64,
    65,
    66,
    67,
    69,
    70,
    71,
    72,
    73,
    74,
    75,
    76,
    77,
    78,
    79,
    80,
    81,
    82,
    83,
    84,
    85,
    86,
    86,
    87,
    88,
    89,
    90,
    91,
    91,
    92,
    93,
    94,
    95,
    95,
    96,
    97,
    98,
    98,
    99,
    100,
    101,
    101,
    102,
    103,
    103,
    104,
    105,
    106,
    106,
    107,
    108,
    108,
    109,
    110,
    110,
    111,
    111,
    112,
    113,
    113,
    114,
    115,
    115,
    116,
    116,
    117,
    118,
    118,
    119,
    119,
    120,
    121,
    121,
    122,
    122,
    123,
    123,
    124,
    125,
    125,
    126,
    126,
    127,
    127,
    128,
    128,
    129,
    129,
    130,
    130,
    131,
    132,
    132,
    133,
    133,
    134,
    134,
    135,
    135,
    136,
    136,
    137,
    137,
    138,
    138,
    139,
    139,
    140,
    140,
    140,
    141,
    141,
    142,
    142,
    143,
    143,
    144,
    144,
    145,
    145,
    146,
    146,
    147,
    147,
    147,
    148,
    148,
    149,
    149,
    150,
    150,
    151,
    151,
    151,
    152,
    152,
    153,
    153,
    154,
    154,
    154,
    155,
    155,
    156,
    156,
    156,
    157,
    157,
    158,
    158,
    159,
    159,
    159,
    160,
    160,
    161,
    161,
    161,
    162,
    162,
    163,
    163,
    163,
    164,
    164,
    165,
    165,
    165,
    166,
    166,
    166,
    167,
    167,
    168,
    168,
    168,
    169,
    169,
    169,
    170,
    170,
    171,
    171,
    171,
    172,
    172,
    172,
    173,
    173,
    174,
    174,
    174,
    175,
    175,
    175,
    176,
    176,
    176,
    177,
    177,
    177,
    178,
    178,
    179,
    179,
    179,
    180,
    180,
    180,
    181,
    181,
    181,
    182,
    182,
    182,
    183,
    183,
    183,
    184,
    184,
    184,
    185,
    185,
    185,
    186,
    186,
    186,
    187,
    187,
    187,
    188,
    188,
    188,
    189,
    189,
    189,
    190,
    190,
    190,
    191,
    191,
    191,
    192,
    192,
    192,
    193,
    193,
    193,
    193,
    194,
    194,
    194,
    195,
    195,
    195,
    196,
    196,
    196,
    197,
    197,
    197,
    198,
    198,
    198,
    198,
    199,
    199,
    199,
    200,
    200,
    200,
    201,
    201,
    201,
    201,
    202,
    202,
    202,
    203,
    203,
    203,
    204,
    204,
    204,
    204,
    205,
    205,
    205,
    206,
    206,
    206,
    206,
    207,
    207,
    207,
    208,
    208,
    208,
    208,
    209,
    209,
    209,
    210,
    210,
    210,
    210,
    211,
    211,
    211,
    212,
    212,
    212,
    212,
    213,
    213,
    213,
    214,
    214,
    214,
    214,
    215,
    215,
    215,
    215,
    216,
    216,
    216,
    217,
    217,
    217,
    217,
    218,
    218,
    218,
    218,
    219,
    219,
    219,
    220,
    220,
    220,
    220,
    221,
    221,
    221,
    221,
    222,
    222,
    222,
    222,
    223,
    223,
    223,
    224,
    224,
    224,
    224,
    225,
    225,
    225,
    225,
    226,
    226,
    226,
    226,
    227,
    227,
    227,
    227,
    228,
    228,
    228,
    228,
    229,
    229,
    229,
    229,
    230,
    230,
    230,
    230,
    231,
    231,
    231,
    231,
    232,
    232,
    232,
    232,
    233,
    233,
    233,
    233,
    234,
    234,
    234,
    234,
    235,
    235,
    235,
    235,
    236,
    236,
    236,
    236,
    237,
    237,
    237,
    237,
    238,
    238,
    238,
    238,
    239,
    239,
    239,
    239,
    239,
    240,
    240,
    240,
    240,
    241,
    241,
    241,
    241,
    242,
    242,
    242,
    242,
    243,
    243,
    243,
    243,
    243,
    244,
    244,
    244,
    244,
    245,
    245,
    245,
    245,
    246,
    246,
    246,
    246,
    246,
    247,
    247,
    247,
    247,
    248,
    248,
    248,
    248,
    249,
    249,
    249,
    249,
    249,
    250,
    250,
    250,
    250,
    251,
    251,
    251,
    251,
    251,
    252,
    252,
    252,
    252,
    253,
    253,
    253,
    253,
    253,
    254,
    254,
    254,
    254,
    255,
    255,
    255
  ];
  function cbrt01Int(x) {
    let u;
    if (x <= 0) return 0;
    if (x >= K) return K;
    u = x * (x * (x + -144107) / K + 132114) / K + 14379;
    for (let i = 0; i < 2; i++) {
      const u3 = u * u * u;
      const den = x + (2 * u3 + K2 / 2) / K2;
      u = (u * (2 * x + (u3 + K2 / 2) / K2) + den / 2) / den;
    }
    return u;
  }
  function divRound64(a, b) {
    return (a ^ b) < 0 ? (a - b / 2) / b : (a + b / 2) / b;
  }
  function rgbaToRgb(r, g, b, a, premultipliedAlpha = true, tint = [255, 255, 255]) {
    if (!premultipliedAlpha) {
      a /= 255;
      const _a = 1 - a;
      r = r * a + _a * tint[0] & 255;
      g = g * a + _a * tint[1] & 255;
      b = b * a + _a * tint[2] & 255;
    }
    return { r, g, b };
  }
  function rgbToRgbInt(r, g, b) {
    return r << 16 | g << 8 | b;
  }
  function rgbToOklab(r, g, b) {
    r = gammaToLinear[r];
    g = gammaToLinear[g];
    b = gammaToLinear[b];
    const l = (27015 * r + 35149 * g + 3372 * b + K / 2) / K;
    const m = (13887 * r + 44610 * g + 7038 * b + K / 2) / K;
    const s = (5787 * r + 18462 * g + 41286 * b + K / 2) / K;
    const l_ = cbrt01Int(l);
    const m_ = cbrt01Int(m);
    const s_ = cbrt01Int(s);
    return {
      l: divRound64(13792 * l_ + 52010 * m_ - 267 * s_, K),
      a: divRound64(129628 * l_ - 159158 * m_ + 29530 * s_, K),
      b: divRound64(1698 * l_ + 51299 * m_ - 52997 * s_, K)
    };
  }
  function linearToGamma(x) {
    if (x <= 0) {
      return 0;
    } else if (x >= K) {
      return 255;
    } else {
      const xP = x * P;
      const i = ~~(xP / K);
      const m = xP % K;
      const y0 = linear2srgb[i];
      const y1 = linear2srgb[i + 1];
      return (m * (y1 - y0) + K / 2) / K + y0;
    }
  }
  function oklabToRgb(oklab) {
    const l_ = oklab.l + divRound64(25974 * oklab.a, K) + divRound64(14143 * oklab.b, K);
    const m_ = oklab.l + divRound64(-6918 * oklab.a, K) + divRound64(-4185 * oklab.b, K);
    const s_ = oklab.l + divRound64(-5864 * oklab.a, K) + divRound64(-84638 * oklab.b, K);
    const l = l_ ** 3 / K2;
    const m = m_ ** 3 / K2;
    const s = s_ ** 3 / K2;
    const r = ~~linearToGamma((267169 * l + -216771 * m + 15137 * s + K / 2) / K);
    const g = ~~linearToGamma((-83127 * l + 171030 * m + -22368 * s + K / 2) / K);
    const b = ~~linearToGamma((-275 * l + -46099 * m + 111909 * s + K / 2) / K);
    return { r, g, b };
  }
  function loadImage2(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "sync";
      img.loading = "eager";
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(img);
      img.src = url;
    });
  }

  // tools/vendor/modern-palette/transformers/ImageToPixels.ts
  var _ImageToPixels = class _ImageToPixels {
    constructor() {
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: async (source) => {
          var _a, _b, _c, _d;
          let pixels;
          switch (typeof source) {
            case "string": {
              const img = await loadImage2(source);
              const ctx = _ImageToPixels.ctx2d;
              const canvas = ctx.canvas;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              canvas.width = img.width;
              canvas.height = img.height;
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              break;
            }
            default:
              if (ArrayBuffer.isView(source)) {
                pixels = new Uint8ClampedArray(source.buffer);
              } else if (source instanceof ArrayBuffer) {
                pixels = new Uint8ClampedArray(source);
              } else if (Array.isArray(source)) {
                if (Array.isArray(source[0])) {
                  const array = [];
                  for (let len = source.length, i = 0; i < len; i++) {
                    array.push(
                      (_a = source[i][0]) != null ? _a : 0,
                      (_b = source[i][1]) != null ? _b : 0,
                      (_c = source[i][2]) != null ? _c : 0,
                      (_d = source[i][3]) != null ? _d : 255
                    );
                  }
                  pixels = new Uint8ClampedArray(array);
                } else {
                  pixels = new Uint8ClampedArray(source);
                }
              } else {
                const ctx = _ImageToPixels.ctx2d;
                const canvas = ctx.canvas;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                canvas.width = typeof source.width === "number" ? source.width : source.width.baseVal.value;
                canvas.height = typeof source.height === "number" ? source.height : source.height.baseVal.value;
                ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
                pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              }
              break;
          }
          this._rsControler.enqueue(pixels);
        },
        close: () => {
          this._rsControler.close();
        }
      }));
    }
    static get ctx2d() {
      if (!this._ctx2d) {
        if (!IN_BROWSER) {
          throw new Error("Failed to get ImageToPixels.ctx2d, not in browser.");
        }
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          throw new Error("Failed to get ImageToPixels.ctx2d, getContext('2d') return null.");
        }
        this._ctx2d = ctx;
      }
      return this._ctx2d;
    }
  };
  __publicField(_ImageToPixels, "_ctx2d");
  var ImageToPixels = _ImageToPixels;

  // tools/vendor/modern-palette/transformers/MedianCut.ts
  var MedianCut = class _MedianCut {
    constructor(maxColors) {
      __publicField(this, "maxColors", maxColors);
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (colors) => {
          this._rsControler.enqueue(
            this._boxesToQuantizedColors(
              this._colorsToBoxes(colors)
            )
          );
        },
        close: () => {
          this._rsControler.close();
        }
      }));
    }
    static createSorter(sort) {
      const k0 = sort[0];
      const k1 = sort[1];
      const k2 = sort[2];
      return (a, b) => {
        return a.lab[k0] - b.lab[k0] || a.lab[k1] - b.lab[k1] || a.lab[k2] - b.lab[k2];
      };
    }
    _colorsToBoxes(colors) {
      let box = {
        start: 0,
        end: colors.length - 1,
        sorted: null,
        count: 0,
        score: 0,
        weight: 0,
        sort: "lab",
        avg: { l: 0, a: 0, b: 0 }
      };
      const boxes = [box];
      let boxesLength = 1;
      const sort3id = (x, y, z) => {
        if (x >= y) {
          if (y >= z) return "lab";
          if (x >= z) return "lba";
          return "bla";
        }
        if (x >= z) return "alb";
        if (y >= z) return "abl";
        return "bal";
      };
      const update = (box2) => {
        const { start, end } = box2;
        box2.count = end - start + 1;
        box2.weight = 0;
        const lab = { l: 0, a: 0, b: 0 };
        for (let i = start; i <= end; i++) {
          const color = colors[i];
          lab.l += color.lab.l * color.count;
          lab.a += color.lab.a * color.count;
          lab.b += color.lab.b * color.count;
          box2.weight += color.count;
        }
        box2.avg.l = lab.l / box2.weight;
        box2.avg.a = lab.a / box2.weight;
        box2.avg.b = lab.b / box2.weight;
        const dist = { l: 0, a: 0, b: 0 };
        for (let i = start; i <= end; i++) {
          const color = colors[i];
          const dl = color.lab.l - box2.avg.l;
          const da = color.lab.a - box2.avg.a;
          const db = color.lab.b - box2.avg.b;
          dist.l += dl * dl * color.count;
          dist.a += da * da * color.count;
          dist.b += db * db * color.count;
        }
        box2.sort = sort3id(dist.l, dist.a, dist.b);
        box2.score = Math.max(dist.l, dist.a, dist.b);
      };
      const split = (box2, position) => {
        const newBox = {
          start: position + 1,
          end: box2.end,
          sorted: box2.sorted,
          count: 0,
          score: 0,
          weight: 0,
          sort: "lab",
          avg: { l: 0, a: 0, b: 0 }
        };
        update(newBox);
        box2.end -= newBox.count;
        update(box2);
        boxes.push(newBox);
        boxesLength++;
      };
      const next = () => {
        let bestIndex = -1;
        let maxScore = -1;
        if (boxesLength === this.maxColors) return -1;
        for (let i = 0; i < boxesLength; i++) {
          const box2 = boxes[i];
          if (box2.count >= 2 && box2.score > maxScore) {
            bestIndex = i;
            maxScore = box2.score;
          }
        }
        return bestIndex;
      };
      update(box);
      while (box && box.count > 1) {
        const { start, end, sort, sorted } = box;
        if (sort !== sorted) {
          const array = colors.slice(start, end + 1).sort(_MedianCut.createSorter(sort));
          for (let len = array.length, i = 0; i < len; i++) {
            colors[start + i] = array[i];
          }
          box.sorted = sort;
        }
        const totalWeight = box.weight;
        const medianWeight = totalWeight + 1 >> 1;
        let index = start;
        let weight = 0;
        for (; index < end - 1; index++) {
          weight += colors[index].count;
          if (weight > medianWeight) break;
        }
        split(box, index);
        const nextIndex = next();
        box = nextIndex >= 0 ? boxes[nextIndex] : null;
      }
      return boxes;
    }
    _boxesToQuantizedColors(boxes) {
      const totalWeight = boxes.reduce((total, val) => total + val.weight, 0);
      return boxes.map((box) => {
        const { r, g, b } = oklabToRgb(box.avg);
        return {
          rgbInt: rgbToRgbInt(r, g, b),
          rgb: { r, g, b },
          hex: `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`,
          lab: box.avg,
          count: box.weight,
          percentage: box.weight / totalWeight
        };
      }).sort((a, b) => a.rgbInt - b.rgbInt);
    }
  };

  // tools/vendor/modern-palette/transformers/PixelsToColors.ts
  var PixelsToColors = class {
    constructor(statsMode, premultipliedAlpha, tint) {
      __publicField(this, "statsMode", statsMode);
      __publicField(this, "premultipliedAlpha", premultipliedAlpha);
      __publicField(this, "tint", tint);
      __publicField(this, "_colors", []);
      __publicField(this, "_rsControler");
      __publicField(this, "_cache", /* @__PURE__ */ new Map());
      __publicField(this, "_previousPixels");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (pixels) => {
          for (let len = pixels.length, i = 0; i < len; i += 4) {
            let r = pixels[i];
            let g = pixels[i + 1];
            let b = pixels[i + 2];
            const a = pixels[i + 3];
            if (this.statsMode === "diff") {
              if (this._previousPixels && (r === this._previousPixels[i] && g === this._previousPixels[i + 1] && b === this._previousPixels[i + 2] && a === this._previousPixels[i + 3])) continue;
            }
            if (a !== 255 && !this.premultipliedAlpha) {
              const rgb = rgbaToRgb(r, g, b, a, false, this.tint);
              r = rgb.r;
              g = rgb.g;
              b = rgb.b;
            }
            const rgbInt = rgbToRgbInt(r, g, b);
            const color = {
              rgbInt,
              lab: rgbToOklab(r, g, b),
              count: 1
            };
            const key = rgbInt % 32768;
            let map = this._cache.get(key);
            if (!map) {
              this._cache.set(key, map = /* @__PURE__ */ new Map());
            }
            let index = map.get(rgbInt);
            if (index !== void 0) {
              this._colors[index].count++;
              continue;
            }
            index = this._colors.push(color) - 1;
            map.set(rgbInt, index);
          }
          if (this.statsMode === "diff") {
            this._previousPixels = pixels;
          }
        },
        close: () => {
          this._rsControler.enqueue(this._colors.slice());
          this._rsControler.close();
          this._colors.length = 0;
          this._cache.clear();
          this._previousPixels = void 0;
        }
      }));
    }
  };

  // tools/vendor/modern-palette/Finder.ts
  var Finder = class {
    constructor(colors = [], _premultipliedAlpha = false, _tint = [255, 255, 255]) {
      __publicField(this, "_premultipliedAlpha", _premultipliedAlpha);
      __publicField(this, "_tint", _tint);
      __publicField(this, "_cache", /* @__PURE__ */ new Map());
      __publicField(this, "_colorMap", []);
      colors.length && this.setup(colors);
    }
    setup(colors) {
      colors = colors.sort((a, b) => a.rgbInt - b.rgbInt);
      this._cache.clear();
      const colorMap = [];
      const cache = /* @__PURE__ */ new Map();
      for (let prev = -1, len = colors.length, i = 0; i < len; i++) {
        const { rgbInt } = colors[i];
        if (rgbInt === prev) {
          cache.set(i, true);
          continue;
        }
        prev = rgbInt;
      }
      colormapInsert({
        min: [-65535, -65535, -65535],
        max: [65535, 65535, 65535]
      });
      this._colorMap = colorMap;
      function getNextColor(minMax) {
        const minMax1 = {
          min: [65535, 65535, 65535],
          max: [-65535, -65535, -65535]
        };
        const tmp = [];
        for (let len = colors.length, i = 0; i < len; i++) {
          const { lab } = colors[i];
          if (cache.has(i) || lab.l < minMax.min[0] || lab.a < minMax.min[1] || lab.b < minMax.min[2] || lab.l > minMax.max[0] || lab.a > minMax.max[1] || lab.b > minMax.max[2]) continue;
          if (lab.l < minMax1.min[0]) minMax1.min[0] = lab.l;
          if (lab.a < minMax1.min[1]) minMax1.min[1] = lab.a;
          if (lab.b < minMax1.min[2]) minMax1.min[2] = lab.b;
          if (lab.l > minMax1.max[0]) minMax1.max[0] = lab.l;
          if (lab.a > minMax1.max[1]) minMax1.max[1] = lab.a;
          if (lab.b > minMax1.max[2]) minMax1.max[2] = lab.b;
          tmp.push({
            lab,
            index: i
          });
        }
        let longest = "l";
        let longestIndex = 0;
        if (!tmp.length) return { index: -1, longest, longestIndex };
        const wL = minMax1.max[0] - minMax1.min[0];
        const wa = minMax1.max[1] - minMax1.min[1];
        const wb = minMax1.max[2] - minMax1.min[2];
        if (wb >= wL && wb >= wa) {
          longest = "b";
          longestIndex = 2;
        }
        if (wa >= wL && wa >= wb) {
          longest = "a";
          longestIndex = 1;
        }
        if (wL >= wa && wL >= wb) {
          longest = "l";
          longestIndex = 0;
        }
        return {
          index: tmp.sort((a, b) => a.lab[longest] - b.lab[longest])[tmp.length >> 1].index,
          longest,
          longestIndex
        };
      }
      function colormapInsert(minMax) {
        const { index, longest, longestIndex } = getNextColor(minMax);
        if (index < 0) return -1;
        cache.set(index, true);
        const { lab } = colors[index];
        const node = {
          left: 0,
          right: 0,
          longest,
          lab,
          index
        };
        const newIndex = colorMap.push(node) - 1;
        const minMax1 = { max: [...minMax.max], min: [...minMax.min] };
        const minMax2 = { max: [...minMax.max], min: [...minMax.min] };
        minMax1.max[longestIndex] = lab[longest];
        minMax2.min[longestIndex] = Math.min(lab[longest] + 1, 65535);
        const left = colormapInsert(minMax1);
        let right = -1;
        if (minMax2.min[longestIndex] <= minMax2.max[longestIndex]) {
          right = colormapInsert(minMax2);
        }
        node.left = left;
        node.right = right;
        return newIndex;
      }
    }
    _colormapNearestNode(current, target, output) {
      const { left, right, longest, lab, index } = this._colorMap[current];
      const dl = target.l - lab.l;
      const da = target.a - lab.a;
      const db = target.b - lab.b;
      const dist = Math.min(
        dl * dl + da * da + db * db,
        4294967295 - 1
      );
      if (dist < output.dist) {
        output.index = index;
        output.dist = dist;
      }
      let nearer;
      let further;
      if (left !== -1 || right !== -1) {
        const dx = target[longest] - lab[longest];
        if (dx <= 0) {
          nearer = left;
          further = right;
        } else {
          nearer = right;
          further = left;
        }
        if (nearer !== -1) {
          this._colormapNearestNode(nearer, target, output);
        }
        if (further !== -1 && dx * dx < output.dist) {
          this._colormapNearestNode(further, target, output);
        }
      }
    }
    findNearestIndex(r, g, b, a = 255) {
      if (a !== 255 && !this._premultipliedAlpha) {
        const rgb = rgbaToRgb(r, g, b, a, false, this._tint);
        r = rgb.r;
        g = rgb.g;
        b = rgb.b;
      }
      const rgbInt = rgbToRgbInt(r, g, b);
      const key = rgbInt % 32768;
      let map = this._cache.get(key);
      if (!map) {
        this._cache.set(key, map = /* @__PURE__ */ new Map());
      }
      let index = map.get(rgbInt);
      if (index !== void 0) return index;
      const output = {
        dist: Number.MAX_SAFE_INTEGER,
        index: -1
      };
      this._colormapNearestNode(0, rgbToOklab(r, g, b), output);
      index = output.index;
      map.set(rgbInt, index);
      return index;
    }
  };

  // tools/vendor/modern-palette/Palette.ts
  var Palette = class {
    constructor(options = {}) {
      __publicField(this, "config");
      __publicField(this, "colors", []);
      __publicField(this, "finder");
      __publicField(this, "_stream");
      __publicField(this, "_streamControler");
      this.config = this._resolveOptions(options);
      this._stream = this._createStream();
    }
    _resolveOptions(options) {
      const {
        maxColors = 256,
        statsMode = "full",
        algorithm = "median-cut",
        premultipliedAlpha = false,
        tint = [255, 255, 255],
        samples = []
      } = options;
      return {
        maxColors,
        statsMode,
        algorithm,
        premultipliedAlpha,
        tint,
        samples
      };
    }
    _createStream() {
      let quantizer;
      switch (this.config.algorithm) {
        case "median-cut":
        default:
          quantizer = new MedianCut(this.config.maxColors);
          break;
      }
      return new ReadableStream({
        start: (controler) => {
          this._streamControler = controler;
          this.config.samples.forEach((sample) => controler.enqueue(sample));
        }
      }).pipeThrough(new ImageToPixels()).pipeThrough(new PixelsToColors(this.config.statsMode, this.config.premultipliedAlpha, this.config.tint)).pipeThrough(quantizer);
    }
    addSample(sample) {
      this._streamControler.enqueue(sample);
    }
    generate() {
      return new Promise((resolve) => {
        this._streamControler.close();
        this._stream.pipeTo(new WritableStream({
          write: (colors) => {
            this.colors = colors;
            this.finder = new Finder(colors, this.config.premultipliedAlpha, this.config.tint);
            this._stream = this._createStream();
            resolve(colors);
          }
        }));
      });
    }
    match(color) {
      var _a;
      let rgba;
      if (typeof color === "number") {
        rgba = [
          color >> 24 & 255,
          color >> 16 & 255,
          color >> 8 & 255,
          color & 255
        ];
      } else if (typeof color === "string") {
        const str = color.replace(/^#/, "");
        rgba = [
          `${str[0]}${str[1]}`,
          `${str[2]}${str[3]}`,
          `${str[4]}${str[5]}`
        ].map((val) => parseInt(val, 16));
      } else if (Array.isArray(color)) {
        rgba = color;
      } else {
        throw new TypeError("Unsupported color format");
      }
      const index = (_a = this.finder) == null ? void 0 : _a.findNearestIndex(rgba[0], rgba[1], rgba[2], rgba[3]);
      if (index === void 0 || index < 0) return void 0;
      const targetColor = this.colors[index];
      if (!targetColor) return void 0;
      return {
        color: targetColor,
        index
      };
    }
    toColors() {
      return this.colors.slice();
    }
    toHexColors() {
      return this.colors.map((color) => color.hex);
    }
    toRgbColors() {
      return this.colors.map((color) => color.rgb);
    }
    toRgbIntColors() {
      return this.colors.map((color) => color.rgbInt);
    }
    toLabColors() {
      return this.colors.map((color) => color.lab);
    }
    toUint8Array(length = this.colors.length * 4) {
      var _a, _b;
      let lastRgb;
      const array = new Uint8ClampedArray(length);
      for (let i = 0; i < length; i++) {
        const p = i * 4;
        const rgb = (_b = (_a = this.colors[i]) == null ? void 0 : _a.rgb) != null ? _b : lastRgb;
        if (rgb) {
          array[p] = rgb.r;
          array[p + 1] = rgb.g;
          array[p + 2] = rgb.b;
          array[p + 3] = 255;
          lastRgb = rgb;
        }
      }
      return array;
    }
    clear() {
      this.colors.length = 0;
      this._stream = this._createStream();
    }
  };

  // tools/vendor/modern-gif/Logger.ts
  var _Logger = class _Logger {
    constructor(isDebug = true) {
      __publicField(this, "isDebug", isDebug);
    }
    time(label) {
      if (!this.isDebug)
        return;
      console.time(`${_Logger.prefix} ${label}`);
    }
    timeEnd(label) {
      if (!this.isDebug)
        return;
      console.timeEnd(`${_Logger.prefix} ${label}`);
    }
    debug(...args) {
      if (!this.isDebug)
        return;
      console.debug(_Logger.prefix, ...args);
    }
    warn(...args) {
      if (!this.isDebug)
        return;
      console.warn(_Logger.prefix, ...args);
    }
  };
  __publicField(_Logger, "prefix", "[modern-gif]");
  var Logger = _Logger;

  // tools/vendor/modern-gif/transformers/CropIndexedFrame.ts
  var CropIndexedFrame = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_frames", []);
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          this._frames.push(frame);
        },
        close: () => {
          const transparentIndex = this._config.backgroundColorIndex;
          let lastIndexes;
          this._frames.forEach((frame, index) => {
            var _a, _b;
            const {
              width = 1,
              height = 1,
              data: indexes
            } = frame;
            const transparent = frame.transparent || ((_b = (_a = this._frames[index + 1]) == null ? void 0 : _a.transparent) != null ? _b : true);
            let left = 0;
            let top = 0;
            let right = width - 1;
            let bottom = height - 1;
            let prevIndexes;
            if (transparent) {
              while (top < bottom) {
                let isTrans = true;
                for (let x = 0; x < width; x++) {
                  if (indexes[width * top + x] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                top++;
              }
              while (bottom > top) {
                let isTrans = true;
                for (let x = 0; x < width; x++) {
                  if (indexes[width * bottom + x] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                bottom--;
              }
              while (left < right) {
                let isTrans = true;
                for (let y = top; y < bottom; y++) {
                  if (indexes[width * y + left] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                left++;
              }
              while (right > left) {
                let isTrans = true;
                for (let y = top; y < bottom; y++) {
                  if (indexes[width * y + right] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                right--;
              }
            } else {
              if (lastIndexes) {
                while (top < bottom) {
                  let sameLine = true;
                  for (let x = 0; x < width; x++) {
                    const index2 = width * top + x;
                    if (indexes[index2] !== lastIndexes[index2]) {
                      sameLine = false;
                      break;
                    }
                  }
                  if (!sameLine)
                    break;
                  top++;
                }
                while (bottom > top) {
                  let sameLine = true;
                  for (let x = 0; x < width; x++) {
                    const index2 = width * bottom + x;
                    if (indexes[index2] !== lastIndexes[index2]) {
                      sameLine = false;
                      break;
                    }
                  }
                  if (!sameLine)
                    break;
                  bottom--;
                }
                if (top === bottom) {
                  left = right;
                } else {
                  while (left < right) {
                    let sameColumn = true;
                    for (let y = top; y <= bottom; y++) {
                      const index2 = y * width + left;
                      if (indexes[index2] !== lastIndexes[index2]) {
                        sameColumn = false;
                        break;
                      }
                    }
                    if (!sameColumn)
                      break;
                    left++;
                  }
                  while (right > left) {
                    let sameColumn = true;
                    for (let y = top; y <= bottom; y++) {
                      const index2 = y * width + right;
                      if (indexes[index2] !== lastIndexes[index2]) {
                        sameColumn = false;
                        break;
                      }
                    }
                    if (!sameColumn)
                      break;
                    right--;
                  }
                }
              }
              prevIndexes = lastIndexes;
              lastIndexes = indexes;
            }
            const newWidth = right + 1 - left;
            const newHeight = bottom + 1 - top;
            const croppedIndexes = new Uint8ClampedArray(newWidth * newHeight);
            for (let y = 0; y < newHeight; y++) {
              for (let x = 0; x < newWidth; x++) {
                const index2 = y * newWidth + x;
                const rawIndex = (top + y) * width + (left + x);
                if (!transparent && prevIndexes && indexes[rawIndex] === prevIndexes[rawIndex]) {
                  croppedIndexes[index2] = transparentIndex;
                  continue;
                }
                croppedIndexes[index2] = indexes[rawIndex];
              }
            }
            this._rsControler.enqueue(__spreadProps(__spreadValues({}, frame), {
              left,
              top,
              width: newWidth,
              height: newHeight,
              disposal: transparent ? 2 : 1,
              data: croppedIndexes,
              graphicControl: __spreadProps(__spreadValues({}, frame.graphicControl), {
                transparent: true,
                transparentIndex
              })
            }));
          });
          this._rsControler.close();
        }
      }));
    }
  };

  // tools/vendor/modern-gif/Writer.ts
  var Writer = class {
    constructor(_chunkByteLength = 4096) {
      __publicField(this, "_chunkByteLength", _chunkByteLength);
      __publicField(this, "_chunks");
      __publicField(this, "_chunkIndex", 0);
      __publicField(this, "_chunkOffset", 0);
      this._chunks = [this._createChunk()];
    }
    get cursor() {
      return [this._chunkIndex, this._chunkOffset];
    }
    _createChunk() {
      return new DataView(new ArrayBuffer(this._chunkByteLength));
    }
    writeByte(val, cursor) {
      if (cursor) {
        this._chunks[cursor[0]].setUint8(cursor[1], val);
      } else {
        if (this._chunkOffset >= this._chunkByteLength) {
          this._chunks[++this._chunkIndex] = this._createChunk();
          this._chunkOffset = 0;
        }
        this._chunks[this._chunkIndex].setUint8(this._chunkOffset++, val);
      }
    }
    writeBytes(value) {
      for (let i = 0; i < value.length; i++)
        this.writeByte(value[i]);
    }
    writeString(value) {
      for (let i = 0; i < value.length; i++)
        this.writeByte(value.charCodeAt(i));
    }
    writeUnsigned(value) {
      this.writeByte(value & 255);
      this.writeByte(value >> 8 & 255);
    }
    calculateDistance(cursor) {
      return this._chunkIndex * this._chunkByteLength + this._chunkOffset - (cursor[0] * this._chunkByteLength + cursor[1]);
    }
    toUint8Array() {
      this._chunks[this._chunkIndex] = new DataView(this._chunks[this._chunkIndex].buffer.slice(0, this._chunkOffset));
      const data = new Uint8Array(this._chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
      let offset = 0;
      this._chunks.forEach((chunk) => {
        data.set(new Uint8Array(chunk.buffer), offset);
        offset += chunk.byteLength;
      });
      this._chunks = [this._createChunk()];
      this._chunkIndex = 0;
      this._chunkOffset = 0;
      return data;
    }
  };

  // tools/vendor/modern-gif/transformers/EncodeGif.ts
  var EncodeGif = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_frames", []);
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          this._frames.push(frame);
        },
        close: () => {
          const header = this._encodeHeader();
          const body = mergeBuffers(this._frames);
          const output = new Uint8Array(header.length + body.byteLength + 1);
          output.set(header);
          output.set(body, header.byteLength);
          output[output.length - 1] = TRAILER;
          this._rsControler.enqueue(output);
          this._rsControler.close();
          this._frames.length = 0;
        }
      }));
    }
    _encodeHeader() {
      var _a, _b, _c;
      const gif = __spreadValues({
        version: "89a",
        looped: true,
        loopCount: 0,
        pixelAspectRatio: 0
      }, this._config);
      if (gif.width <= 0 || gif.width > 65535)
        throw new Error("Width invalid.");
      if (gif.height <= 0 || gif.height > 65535)
        throw new Error("Height invalid.");
      let colorTableSize = 0;
      if ((_a = gif.colorTable) == null ? void 0 : _a.length) {
        let colorTableLength = gif.colorTable.length;
        if (colorTableLength < 2 || colorTableLength > 256 || colorTableLength & colorTableLength - 1) {
          throw new Error("Invalid color table length, must be power of 2 and 2 .. 256.");
        }
        while (colorTableLength >>= 1) ++colorTableSize;
        colorTableLength = 1 << colorTableSize;
        gif.colorTableSize = --colorTableSize;
        if (gif.backgroundColorIndex >= colorTableLength) {
          throw new Error("Background index out of range.");
        }
        if (gif.backgroundColorIndex === 0) {
          throw new Error("Background index explicitly passed as 0.");
        }
      }
      const writer = new Writer();
      writer.writeString(SIGNATURE);
      writer.writeString(gif.version);
      writer.writeUnsigned(gif.width);
      writer.writeUnsigned(gif.height);
      writer.writeByte(Number.parseInt(`${gif.colorTableSize ? 1 : 0}1110${gif.colorTableSize.toString(2).padStart(3, "0")}`, 2));
      writer.writeByte(gif.backgroundColorIndex);
      writer.writeByte(gif.pixelAspectRatio);
      writer.writeBytes((_c = (_b = gif.colorTable) == null ? void 0 : _b.flat()) != null ? _c : []);
      if (gif.looped) {
        writer.writeByte(EXTENSION);
        writer.writeByte(EXTENSION_APPLICATION);
        writer.writeByte(EXTENSION_APPLICATION_BLOCK_SIZE);
        writer.writeString("NETSCAPE2.0");
        writer.writeByte(3);
        writer.writeByte(1);
        writer.writeUnsigned(gif.loopCount);
        writer.writeByte(0);
      }
      return writer.toUint8Array();
    }
  };

  // tools/vendor/modern-gif/lzw-encode.ts
  var CODE_TABLE_SIZE = 1 << 20;
  var codeTable = new Int32Array(CODE_TABLE_SIZE);
  var codeTableKeys = [];
  function resetCodeTable() {
    for (let i = 0; i < codeTableKeys.length; i++)
      codeTable[codeTableKeys[i]] = 0;
    codeTableKeys.length = 0;
  }
  function lzwEncode(minCodeSize, data, writer) {
    writer.writeByte(minCodeSize);
    let curSubblock = writer.cursor;
    writer.writeByte(0);
    const clearCode = 1 << minCodeSize;
    const codeMask = clearCode - 1;
    const eoiCode = clearCode + 1;
    let nextCode = eoiCode + 1;
    let curCodeSize = minCodeSize + 1;
    let curShift = 0;
    let cur = 0;
    function emitBytesToBuffer(bitBlockSize) {
      while (curShift >= bitBlockSize) {
        writer.writeByte(cur & 255);
        cur >>= 8;
        curShift -= 8;
        if (writer.calculateDistance(curSubblock) === 256) {
          writer.writeByte(255, curSubblock);
          curSubblock = writer.cursor;
          writer.writeByte(0);
        }
      }
    }
    function emitCode(c) {
      cur |= c << curShift;
      curShift += curCodeSize;
      emitBytesToBuffer(8);
    }
    resetCodeTable();
    let ibCode = data[0] & codeMask;
    let curKey;
    let curCode;
    let k;
    emitCode(clearCode);
    for (let len = data.length, i = 1; i < len; ++i) {
      k = data[i] & codeMask;
      curKey = ibCode << 8 | k;
      curCode = codeTable[curKey];
      if (curCode === 0) {
        cur |= ibCode << curShift;
        curShift += curCodeSize;
        emitBytesToBuffer(8);
        if (nextCode === 4096) {
          emitCode(clearCode);
          nextCode = eoiCode + 1;
          curCodeSize = minCodeSize + 1;
          resetCodeTable();
        } else {
          if (nextCode >= 1 << curCodeSize)
            ++curCodeSize;
          codeTable[curKey] = nextCode++;
          codeTableKeys.push(curKey);
        }
        ibCode = k;
      } else {
        ibCode = curCode;
      }
    }
    emitCode(ibCode);
    emitCode(eoiCode);
    emitBytesToBuffer(1);
    if (writer.calculateDistance(curSubblock) === 1) {
      writer.writeByte(0, curSubblock);
    } else {
      writer.writeByte(writer.calculateDistance(curSubblock) - 1, curSubblock);
      writer.writeByte(0);
    }
  }

  // tools/vendor/modern-gif/transformers/EncodeIndexdFrame.ts
  var EncodeIndexdFrame = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          var _a, _b, _c;
          const writer = new Writer();
          const {
            left = 0,
            top = 0,
            width = 0,
            height = 0,
            delay = 100,
            colorTable
          } = frame;
          let {
            disposal = 0
          } = frame;
          const transparent = (_a = frame.graphicControl) == null ? void 0 : _a.transparent;
          let transparentIndex = (_c = (_b = frame.graphicControl) == null ? void 0 : _b.transparentIndex) != null ? _c : 255;
          if (left < 0 || left > 65535)
            throw new Error("Left invalid.");
          if (top < 0 || top > 65535)
            throw new Error("Top invalid.");
          if (width <= 0 || width > 65535)
            throw new Error("Width invalid.");
          if (height <= 0 || height > 65535)
            throw new Error("Height invalid.");
          let minCodeSize = 8;
          let colorTableLength = colorTable ? colorTable.length : 0;
          if (colorTableLength) {
            if (colorTableLength < 2 || colorTableLength > 256 || colorTableLength & colorTableLength - 1) {
              throw new Error("Invalid color table length, must be power of 2 and 2 .. 256.");
            }
            while (colorTableLength >>= 1) ++minCodeSize;
          }
          writer.writeByte(EXTENSION);
          writer.writeByte(EXTENSION_GRAPHIC_CONTROL);
          writer.writeByte(EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE);
          if (transparent) {
            if (!disposal) {
              disposal = 2;
            }
          } else {
            transparentIndex = 0;
          }
          writer.writeByte(Number.parseInt(`000${Number(disposal & 7).toString(2).padStart(3, "0")}0${transparent ? 1 : 0}`, 2));
          writer.writeUnsigned(delay / 10);
          writer.writeByte(transparentIndex);
          writer.writeByte(0);
          writer.writeByte(IMAGE_DESCRIPTOR);
          writer.writeUnsigned(left);
          writer.writeUnsigned(top);
          writer.writeUnsigned(width);
          writer.writeUnsigned(height);
          if (colorTable == null ? void 0 : colorTable.length) {
            writer.writeByte(Number.parseInt(`10000${(minCodeSize - 1).toString(2).padStart(3, "0")}`, 2));
            writer.writeBytes(colorTable.flat());
          } else {
            writer.writeByte(0);
          }
          lzwEncode(minCodeSize, frame.data, writer);
          this._rsControler.enqueue(writer.toUint8Array());
        },
        close: () => this._rsControler.close()
      }));
    }
  };

  // tools/vendor/modern-gif/transformers/FrameToIndexedFrame.ts
  var ditherKernels = {
    "floyd-steinberg": [
      [7 / 16, 1, 0],
      [3 / 16, -1, 1],
      [5 / 16, 0, 1],
      [1 / 16, 1, 1]
    ],
    "atkinson": [
      [1 / 8, 1, 0],
      [1 / 8, 2, 0],
      [1 / 8, -1, 1],
      [1 / 8, 0, 1],
      [1 / 8, 1, 1],
      [1 / 8, 0, 2]
    ],
    "stucki": [
      [8 / 42, 1, 0],
      [4 / 42, 2, 0],
      [2 / 42, -2, 1],
      [4 / 42, -1, 1],
      [8 / 42, 0, 1],
      [4 / 42, 1, 1],
      [2 / 42, 2, 1],
      [1 / 42, -2, 2],
      [2 / 42, -1, 2],
      [4 / 42, 0, 2],
      [2 / 42, 1, 2],
      [1 / 42, 2, 2]
    ]
  };
  var FrameToIndexedFrame = class {
    constructor(_config, colors) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_finder");
      __publicField(this, "_colors");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          const transparentIndex = this._config.backgroundColorIndex;
          const pixels = frame.data;
          if (frame.width && frame.height && (this._config.dither || this._config.ditherTransparency)) {
            const pos = (x, y, c) => (y * frame.width + x) * 4 + c;
            if (this._config.dither) {
              const kernel = ditherKernels[this._config.dither];
              for (let y = 0; y < frame.height; y++) {
                for (let x = 0; x < frame.width; x++) {
                  const p = pos(x, y, 0);
                  const oldRGB = {
                    r: pixels[p],
                    g: pixels[p + 1],
                    b: pixels[p + 2]
                  };
                  const newRGB = this._colors[this._finder.findNearestIndex(
                    oldRGB.r,
                    oldRGB.g,
                    oldRGB.b,
                    this._config.premultipliedAlpha ? pixels[p + 3] : 255
                  )].rgb;
                  const error = {
                    r: oldRGB.r - newRGB.r,
                    g: oldRGB.g - newRGB.g,
                    b: oldRGB.b - newRGB.b
                  };
                  pixels[p] = newRGB.r;
                  pixels[p + 1] = newRGB.g;
                  pixels[p + 2] = newRGB.b;
                  for (const [weight, xOffset, yOffset] of kernel) {
                    const xCheck = xOffset < 0 ? x + xOffset >= 0 : x + xOffset < frame.width;
                    const yCheck = yOffset < 0 ? y + yOffset >= 0 : y + yOffset < frame.height;
                    if (xCheck && yCheck) {
                      const p2 = pos(x + xOffset, y + yOffset, 0);
                      pixels[p2] += error.r * weight;
                      pixels[p2 + 1] += error.g * weight;
                      pixels[p2 + 2] += error.b * weight;
                    }
                  }
                }
              }
            }
            if (this._config.ditherTransparency) {
              const kernel = ditherKernels[this._config.ditherTransparency];
              for (let y = 0; y < frame.height; y++) {
                for (let x = 0; x < frame.width; x++) {
                  const p = pos(x, y, 3);
                  const oldAlpha = pixels[p];
                  const newAlpha = oldAlpha < 128 ? 0 : 255;
                  const error = oldAlpha - newAlpha;
                  pixels[p] = newAlpha;
                  for (const [weight, xOffset, yOffset] of kernel) {
                    const xCheck = xOffset < 0 ? x + xOffset >= 0 : x + xOffset < frame.width;
                    const yCheck = yOffset < 0 ? y + yOffset >= 0 : y + yOffset < frame.height;
                    if (xCheck && yCheck) {
                      const p2 = pos(x + xOffset, y + yOffset, 3);
                      pixels[p2] += error * weight;
                    }
                  }
                }
              }
            }
          }
          let transparent = false;
          const indexes = new Uint8Array(pixels.length >>> 2);
          for (let len = pixels.length, i = 0, j = 0; i < len; i += 4) {
            if (pixels[i + 3] === 0) {
              indexes[j++] = transparentIndex;
              transparent = true;
            } else {
              indexes[j++] = this._finder.findNearestIndex(
                pixels[i],
                pixels[i + 1],
                pixels[i + 2],
                pixels[i + 3]
              );
            }
          }
          this._rsControler.enqueue(__spreadProps(__spreadValues({}, frame), {
            data: indexes,
            transparent
          }));
        },
        close: () => {
          this._rsControler.close();
        }
      }));
      this._finder = new Finder(colors, _config.premultipliedAlpha, _config.tint);
      this._colors = colors;
    }
  };

  // tools/vendor/modern-gif/Encoder.ts
  var Encoder = class {
    constructor(options) {
      __publicField(this, "_logger");
      __publicField(this, "_palette");
      __publicField(this, "_config");
      __publicField(this, "_encodingFrames", []);
      __publicField(this, "_encodeUUID", 0);
      __publicField(this, "_worker");
      var _a;
      this._logger = new Logger(Boolean(options.debug));
      this._config = this._resolveOptions(options);
      this._palette = new Palette({
        maxColors: this._config.maxColors,
        premultipliedAlpha: this._config.premultipliedAlpha,
        tint: this._config.tint
      });
      if (this._config.workerUrl) {
        this._worker = createWorker({ workerUrl: this._config.workerUrl });
        this._worker.call("encoder:init", options);
      } else {
        (_a = this._config.frames) == null ? void 0 : _a.forEach((frame) => this.encode(frame));
      }
    }
    _resolveOptions(options) {
      ["width", "height"].forEach((key) => {
        if (typeof options[key] !== "undefined" && Math.floor(options[key]) !== options[key]) {
          console.warn(`${key} cannot be a floating point number`);
          options[key] = Math.floor(options[key]);
        }
      });
      const {
        colorTableSize = 256,
        backgroundColorIndex = colorTableSize - 1,
        maxColors = colorTableSize - 1,
        premultipliedAlpha = false,
        tint = [255, 255, 255]
      } = options;
      return __spreadProps(__spreadValues({}, options), {
        colorTableSize,
        backgroundColorIndex,
        maxColors,
        premultipliedAlpha,
        tint
      });
    }
    async encode(frame) {
      if (this._worker) {
        let transfer;
        if (ArrayBuffer.isView(frame.data)) {
          transfer = [frame.data.buffer];
        } else if (frame.data instanceof ArrayBuffer) {
          transfer = [frame.data];
        }
        return this._worker.call("encoder:encode", frame, transfer);
      }
      const id = this._encodeUUID;
      this._encodeUUID++;
      const {
        width: frameWidth = this._config.width,
        height: frameHeight = this._config.height
      } = frame;
      let { data } = frame;
      try {
        this._logger.time(`palette:sample-${id}`);
        data = typeof data === "string" ? await loadImage(data) : data;
        data = resovleSource(data, "uint8ClampedArray", {
          width: frameWidth,
          height: frameHeight
        });
        this._encodingFrames.push(__spreadProps(__spreadValues({}, frame), {
          width: frameWidth,
          height: frameHeight,
          data
        }));
        this._palette.addSample(data);
      } finally {
        this._logger.timeEnd(`palette:sample-${id}`);
      }
    }
    async flush(format) {
      if (this._worker) {
        return this._worker.call("encoder:flush", format);
      }
      this._logger.time("palette:generate");
      const colors = await this._palette.generate();
      this._logger.timeEnd("palette:generate");
      const colorTable = colors.map((color) => [color.rgb.r, color.rgb.g, color.rgb.b]);
      while (colorTable.length < this._config.colorTableSize) {
        colorTable.push([0, 0, 0]);
      }
      this._logger.debug("palette:maxColors", this._config.maxColors);
      this._logger.isDebug && console.debug(
        colors.map(() => "%c ").join(""),
        ...colors.map((color) => `margin: 1px; background: ${color.hex}`)
      );
      this._logger.time("encode");
      const output = await new Promise((resolve) => {
        new ReadableStream({
          start: (controller) => {
            this._encodingFrames.forEach((frame) => {
              controller.enqueue(frame);
            });
            controller.close();
          }
        }).pipeThrough(new FrameToIndexedFrame(this._config, colors)).pipeThrough(new CropIndexedFrame(this._config)).pipeThrough(new EncodeIndexdFrame(this._config)).pipeThrough(new EncodeGif(__spreadProps(__spreadValues({}, this._config), { colorTable }))).pipeTo(new WritableStream({ write: (chunk) => resolve(chunk) }));
      });
      this._logger.timeEnd("encode");
      this._encodingFrames = [];
      this._encodeUUID = 0;
      switch (format) {
        case "blob":
          return new Blob([output.buffer], { type: "image/gif" });
        case "arrayBuffer":
        default:
          return output.buffer;
      }
    }
  };

  // tools/vendor/modern-gif/encode.ts
  function encode(options) {
    return new Encoder(options).flush(options.format);
  }

  // tools/vendor/gif-shared.ts
  function salvageGifBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    const length = bytes.length;
    let offset = 6;
    let lastComplete = 0;
    let packed;
    let block;
    let size;
    if (length < 14 || bytes[0] !== 71 || bytes[1] !== 73 || bytes[2] !== 70)
      return false;
    packed = bytes[offset + 4];
    offset += 7;
    if (packed & 128)
      offset += Math.pow(2, (packed & 7) + 1) * 3;
    if (offset >= length)
      return false;
    while (offset < length) {
      block = bytes[offset];
      if (block === 59)
        return false;
      if (block === 33) {
        offset++;
        if (offset >= length)
          break;
        offset++;
        while (true) {
          if (offset >= length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          size = bytes[offset++];
          if (size === 0)
            break;
          if (offset + size > length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          offset += size;
        }
        continue;
      }
      if (block === 44) {
        offset++;
        if (offset + 9 > length)
          break;
        packed = bytes[offset + 8];
        offset += 9;
        if (packed & 128)
          offset += Math.pow(2, (packed & 7) + 1) * 3;
        if (offset >= length)
          break;
        offset++;
        while (true) {
          if (offset >= length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          size = bytes[offset++];
          if (size === 0) {
            lastComplete = offset;
            break;
          }
          if (offset + size > length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          offset += size;
        }
        continue;
      }
      break;
    }
    return lastComplete ? finishSalvage(bytes, lastComplete) : false;
  }
  function finishSalvage(bytes, lastComplete) {
    if (!lastComplete || lastComplete >= bytes.length)
      return false;
    const result = new Uint8Array(lastComplete + 1);
    result.set(bytes.subarray(0, lastComplete), 0);
    result[lastComplete] = 59;
    return result.buffer;
  }
  function validateGifLimits(meta, limits) {
    const count = meta && meta.frames ? meta.frames.length : 0;
    const pixels = count * (meta && meta.width || 0) * (meta && meta.height || 0);
    if (limits && limits.maxFrames && count > limits.maxFrames)
      return "frames";
    if (limits && limits.maxPixels && pixels > limits.maxPixels)
      return "pixels";
    return "";
  }

  // tools/vendor/gif-engine.ts
  var EFFECT_MAX_PIXELS = 3e7;
  var EFFECT_MAX_FRAMES = 300;
  var SAVE_MAX_PIXELS = 4e7;
  var SAVE_MAX_FRAMES = 500;
  var STATES = /* @__PURE__ */ new WeakMap();
  var sourceSeq = 0;
  var HOST = null;
  function attach(host2) {
    HOST = host2;
  }
  function host() {
    if (!HOST)
      throw new Error("GIF \u5F15\u64CE\u7F3A\u5C11\u5BBF\u4E3B\u6CE8\u5165");
    return HOST;
  }
  function stateOf(instance) {
    let state = STATES.get(instance);
    if (!state) {
      state = {
        sourceKey: null,
        sourceId: 0,
        meta: null,
        effectName: "",
        effectToken: 0,
        effectUrl: false,
        effectFrames: null,
        effectMeta: null
      };
      STATES.set(instance, state);
    }
    return state;
  }
  function releaseFrames(frames) {
    if (!frames)
      return;
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      if (frame && frame.canvas)
        frame.canvas.width = frame.canvas.height = 0;
    }
  }
  function createUrl(blob) {
    const urlApi = host().urlApi();
    return urlApi && typeof urlApi.createObjectURL === "function" ? urlApi.createObjectURL(blob) : "";
  }
  function revokeUrl(url) {
    if (!url)
      return;
    const urlApi = host().urlApi();
    if (urlApi && typeof urlApi.revokeObjectURL === "function")
      urlApi.revokeObjectURL(url);
  }
  function validateMeta(meta, limits) {
    const count = meta && meta.frames ? meta.frames.length : 0;
    const code = validateGifLimits(meta, limits);
    if (code === "frames")
      throw new Error(host().t("error.gif.tooManyFrames", { frames: count, max: limits.maxFrames }));
    if (code === "pixels")
      throw new Error(host().t("error.gif.tooLarge"));
  }
  function readBlobBuffer(blob, success, fail) {
    if (typeof FileReader === "undefined") {
      fail(new Error(host().t("error.file.unsupported")));
      return;
    }
    const reader = new FileReader();
    reader.onload = function() {
      success(reader.result);
    };
    reader.onerror = function() {
      fail(new Error(host().t("error.file.read")));
    };
    reader.readAsArrayBuffer(blob);
  }
  function readGifBuffer(instance, success, fail) {
    if (instance._gifSource) {
      readBlobBuffer(instance._gifSource, success, fail);
      return;
    }
    if (instance._gifRemoteUrl) {
      if (typeof fetch !== "function") {
        fail(new Error(host().t("error.gif.unsupported")));
        return;
      }
      fetch(instance._gifRemoteUrl).then(function(response) {
        if (!response || !response.ok)
          throw new Error(host().t("error.gif.download"));
        return response.arrayBuffer();
      }).then(success, fail);
      return;
    }
    fail(new Error(host().t("error.gif.missing")));
  }
  function sourceIdOf(instance) {
    const state = stateOf(instance);
    const key = instance._gifSource || instance._gifRemoteUrl || null;
    if (state.sourceKey !== key) {
      state.sourceKey = key;
      state.sourceId = ++sourceSeq;
      state.meta = null;
    }
    return state.sourceId;
  }
  function rawToCanvas(raw) {
    const canvas = host().createCanvas(raw.width, raw.height);
    canvas.getContext("2d").putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
    return canvas;
  }
  function framesFromRaw(rawFrames) {
    const frames = [];
    for (let i = 0; i < rawFrames.length; i++)
      frames.push({ canvas: rawToCanvas(rawFrames[i]), delay: rawFrames[i].delay });
    return frames;
  }
  function readFrameList(instance, success, fail, limits) {
    const worker = host().worker();
    if (worker && worker.supported()) {
      readGifBuffer(instance, function(buffer) {
        worker.gifDecode({
          sourceId: sourceIdOf(instance),
          buffer,
          limits
        }).then(function(res) {
          stateOf(instance).meta = res.meta || { width: res.width, height: res.height };
          success({ meta: res.meta, frames: framesFromRaw(res.frames) });
        }, function(error) {
          if (error && error.limit) {
            fail(error);
            return;
          }
          readFrameListMain(instance, success, fail, limits);
        });
      }, fail);
      return;
    }
    readFrameListMain(instance, success, fail, limits);
  }
  function readFrameListMain(instance, success, fail, limits) {
    readGifBuffer(instance, function(buffer) {
      const frameList = [];
      try {
        let meta;
        let frames;
        let current = buffer;
        try {
          meta = decode(current);
          validateMeta(meta, limits);
          frames = decodeFrames(current, { gif: meta });
          if (!frames || !frames.length)
            throw new Error(host().t("error.gif.frameRead"));
        } catch (firstError) {
          const salvaged = salvageGifBuffer(current);
          if (!salvaged)
            throw firstError;
          current = salvaged;
          meta = decode(current);
          validateMeta(meta, limits);
          frames = decodeFrames(current, { gif: meta });
          if (!frames || !frames.length)
            throw new Error(host().t("error.gif.frameRead"));
        }
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          const canvas = host().createCanvas(frame.width, frame.height);
          const ctx = canvas.getContext("2d");
          const imageData = ctx.createImageData(frame.width, frame.height);
          imageData.data.set(frame.data);
          ctx.putImageData(imageData, 0, 0);
          frameList.push({
            canvas,
            delay: typeof frame.delay === "number" && isFinite(frame.delay) ? frame.delay : 50
          });
          frames[i] = null;
        }
        stateOf(instance).meta = meta;
        success({ meta, frames: frameList });
      } catch (error) {
        releaseFrames(frameList);
        fail(/^GIF (帧数|尺寸)/.test(error && error.message || "") ? error : new Error(host().t("error.gif.corrupt")));
      }
    }, fail);
  }
  function applyFramesEffect(instance, frames, name, tokenCheck, success, fail) {
    let index = 0;
    let finished = false;
    function stop() {
      finished = true;
      releaseFrames(frames);
    }
    function next() {
      if (finished)
        return;
      if (tokenCheck && !tokenCheck()) {
        stop();
        return;
      }
      if (index >= frames.length) {
        finished = true;
        success(frames);
        return;
      }
      const item = frames[index];
      host().renderEffectCanvas(item.canvas, name, "image/png", 1, function(canvas) {
        if (finished) {
          canvas.width = canvas.height = 0;
          return;
        }
        if (tokenCheck && !tokenCheck()) {
          canvas.width = canvas.height = 0;
          stop();
          return;
        }
        if (item.canvas)
          item.canvas.width = item.canvas.height = 0;
        item.canvas = canvas;
        index++;
        next();
      }, function(error) {
        stop();
        fail(error);
      });
    }
    next();
  }
  function encodeFrameList(instance, meta, frames, width, height, success, fail, maxColors) {
    let out = [];
    const colors = maxColors > 0 ? Math.round(maxColors) : 255;
    try {
      for (let i = 0; i < frames.length; i++) {
        const item = frames[i];
        const ctx = item.canvas.getContext("2d");
        out.push({
          data: ctx.getImageData(0, 0, width, height).data,
          delay: item.delay
        });
      }
      encode({
        width,
        height,
        frames: out,
        looped: meta.looped !== false,
        loopCount: meta.loopCount || 0,
        /*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
        maxColors: Math.min(255, Math.max(2, colors))
      }).then(function(arrayBuffer) {
        out = null;
        success(arrayBuffer);
      }, function(error) {
        out = null;
        fail(error);
      });
    } catch (error) {
      out = null;
      fail(error);
    }
  }
  function compress(instance, maxEdge, maxColors, done) {
    let finished = false;
    function finish(blob) {
      if (finished)
        return;
      finished = true;
      done(blob || false);
    }
    function encodeFrames() {
      const worker = host().worker();
      if (worker && worker.supported()) {
        readGifBuffer(instance, function(buffer) {
          worker.gif({
            sourceId: sourceIdOf(instance),
            buffer,
            name: "",
            maxColors,
            scaleMaxEdge: maxEdge,
            wantFrames: false,
            limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
          }).then(function(res) {
            if (res.skipped) {
              finish(false);
              return;
            }
            finish(new Blob([res.gif], { type: "image/gif" }));
          }, function(error) {
            if (error && error.limit) {
              finish(false);
              return;
            }
            encodeFramesMain();
          });
        }, function() {
          finish(false);
        });
        return;
      }
      encodeFramesMain();
    }
    function encodeFramesMain() {
      readFrameList(instance, function(data) {
        const meta = data.meta || {};
        const frames = data.frames || [];
        const sourceW = meta.width || frames[0] && frames[0].canvas.width || 0;
        const sourceH = meta.height || frames[0] && frames[0].canvas.height || 0;
        if (!sourceW || !sourceH || !frames.length) {
          releaseFrames(frames);
          finish(false);
          return;
        }
        if (sourceW <= maxEdge && sourceH <= maxEdge) {
          releaseFrames(frames);
          finish(false);
          return;
        }
        const ratio = sourceW / sourceH;
        let outW = maxEdge;
        let outH = Math.max(1, Math.round(outW / ratio));
        if (outH > maxEdge) {
          outH = maxEdge;
          outW = Math.max(1, Math.round(outH * ratio));
        }
        const scaled = [];
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          const canvas = host().createCanvas(outW, outH);
          const ctx = canvas.getContext("2d");
          useSmoothing(ctx);
          ctx.drawImage(frame.canvas, 0, 0, frame.canvas.width, frame.canvas.height, 0, 0, outW, outH);
          scaled.push({ canvas, delay: frame.delay });
        }
        releaseFrames(frames);
        encodeFrameList(instance, meta, scaled, outW, outH, function(buffer) {
          releaseFrames(scaled);
          finish(new Blob([buffer], { type: "image/gif" }));
        }, function() {
          releaseFrames(scaled);
          finish(false);
        }, maxColors);
      }, function() {
        finish(false);
      }, { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS });
    }
    encodeFrames();
  }
  function useSmoothing(ctx) {
    if (!ctx)
      return;
    if ("imageSmoothingEnabled" in ctx)
      ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx)
      ctx.imageSmoothingQuality = "high";
  }
  function preview(instance, name, success, fail) {
    const state = stateOf(instance);
    const token = state.effectToken = state.effectToken + 1;
    function alive() {
      return token === state.effectToken && !instance._destroyed;
    }
    function abort(error) {
      if (alive())
        fail(error);
    }
    const worker = host().worker();
    if (worker && worker.supported()) {
      readGifBuffer(instance, function(buffer) {
        worker.gif({
          sourceId: sourceIdOf(instance),
          buffer,
          name,
          maxColors: 255,
          /*预览清晰度/色数：默认 0 表示不降采样、不降色，保证编辑画面质量；
            需要更快切换可配 gifPreviewMaxEdge（如 240）与 gifPreviewColors（如 216）*/
          previewMaxEdge: instance.arg.gifPreviewMaxEdge > 0 ? Math.round(instance.arg.gifPreviewMaxEdge) : 0,
          previewMaxColors: instance.arg.gifPreviewColors > 0 ? Math.round(instance.arg.gifPreviewColors) : 0,
          /*预览只编码缩小版：LZW 成本随像素量线性下降；全分辨率帧仍带回给保存复用*/
          wantFrames: true,
          limits: { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS }
        }).then(function(res) {
          if (!alive())
            return;
          const frames = res.frames && res.frames.length ? framesFromRaw(res.frames) : [];
          commit(state, name, new Blob([res.gif], { type: "image/gif" }), frames, res.meta, success);
        }, function(error) {
          if (!alive())
            return;
          if (error && error.limit) {
            fail(error);
            return;
          }
          previewMain(instance, name, token, success, fail);
        });
      }, abort);
      return;
    }
    previewMain(instance, name, token, success, fail);
  }
  function commit(state, name, blob, frames, meta, success) {
    revokeUrl(state.effectUrl);
    releaseFrames(state.effectFrames);
    const url = createUrl(blob);
    state.effectUrl = url;
    state.effectFrames = frames;
    state.effectMeta = meta;
    state.effectName = name;
    success(url);
  }
  function previewMain(instance, name, token, success, fail) {
    const state = stateOf(instance);
    function alive() {
      return token === state.effectToken && !instance._destroyed;
    }
    function abort(error) {
      if (alive())
        fail(error);
    }
    readFrameList(instance, function(data) {
      const meta = data.meta;
      const frames = data.frames;
      const width = meta.width || frames[0] && frames[0].canvas.width || 0;
      const height = meta.height || frames[0] && frames[0].canvas.height || 0;
      const pixels = frames.length * width * height;
      if (!width || !height) {
        releaseFrames(frames);
        abort(new Error(host().t("error.gif.invalidSize")));
        return;
      }
      if (frames.length > EFFECT_MAX_FRAMES) {
        releaseFrames(frames);
        abort(new Error(host().t("error.gif.tooManyFramesForEffect")));
        return;
      }
      if (pixels > EFFECT_MAX_PIXELS) {
        releaseFrames(frames);
        abort(new Error(host().t("error.gif.tooLargeForEffect")));
        return;
      }
      if (!alive()) {
        releaseFrames(frames);
        return;
      }
      applyFramesEffect(instance, frames, name, alive, function(processed) {
        if (!alive()) {
          releaseFrames(processed);
          return;
        }
        encodeFrameList(instance, meta, processed, width, height, function(buffer) {
          if (!alive()) {
            releaseFrames(processed);
            return;
          }
          commit(state, name, new Blob([buffer], { type: "image/gif" }), processed, meta, success);
        }, function(error) {
          releaseFrames(processed);
          abort(error);
        });
      }, abort);
    }, abort, { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS });
  }
  function cached(instance, name) {
    const state = instance ? STATES.get(instance) : null;
    return state && state.effectName === name && state.effectUrl ? state.effectUrl : false;
  }
  function release(instance) {
    if (!instance)
      return;
    const state = STATES.get(instance);
    if (!state)
      return;
    state.effectToken = state.effectToken + 1;
    revokeUrl(state.effectUrl);
    releaseFrames(state.effectFrames);
    state.effectUrl = false;
    state.effectFrames = null;
    state.effectMeta = null;
    state.effectName = "";
  }
  function originalUrl(instance) {
    if (instance._gifUrl)
      return instance._gifUrl;
    const urlApi = host().urlApi();
    if (instance._gifSource && urlApi && typeof urlApi.createObjectURL === "function")
      instance._gifUrl = urlApi.createObjectURL(instance._gifSource);
    else if (instance._gifRemoteUrl)
      instance._gifUrl = instance._gifRemoteUrl;
    return instance._gifUrl || false;
  }
  function parseRotation(value) {
    const degrees = parseFloat(String(value === void 0 || value === null ? "" : value));
    return (Math.round(degrees || 0) % 360 + 360) % 360;
  }
  function save(html5, SendArry, instance, limits, success, fail) {
    const sizes = limits && limits.length ? limits : [0];
    const rotation = parseRotation(SendArry.R);
    let finished = false;
    function finish(outputs) {
      if (finished)
        return;
      finished = true;
      success(outputs);
    }
    function fallback() {
      if (finished)
        return;
      finished = true;
      saveOnMain(html5, SendArry, instance, sizes, success, fail);
    }
    const readBuffer = function() {
      return new Promise(function(resolve, reject) {
        readGifBuffer(instance, resolve, reject);
      });
    };
    (async function() {
      const worker = host().worker();
      if (!worker || !worker.supported()) {
        fallback();
        return;
      }
      async function saveWithWorker(meta) {
        const previewW = instance.ImgOWidth || 0;
        const coordScale = previewW > 0 ? meta.width / previewW : 1;
        const cropX = Math.max(0, Math.round(SendArry.X * coordScale));
        const cropY = Math.max(0, Math.round(SendArry.Y * coordScale));
        const cropW = Math.max(1, Math.round(SendArry.IW * coordScale));
        const cropH = Math.max(1, Math.round(SendArry.IH * coordScale));
        const baseSize = host().getOutputSize(cropW, cropH, host().getBaseLimit(instance.arg, sizes), SendArry.P);
        const tiers = [];
        for (let i = 0; i < sizes.length; i++)
          tiers.push(host().getOutputSize(baseSize.width, baseSize.height, sizes[i], SendArry.P));
        const buffer = await readBuffer();
        const res = await worker.gifSave({
          sourceId: sourceIdOf(instance),
          buffer,
          crop: { X: cropX, Y: cropY, IW: cropW, IH: cropH },
          rotation,
          tiers,
          name: stateOf(instance).effectName || "",
          maxColors: 255,
          limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
        });
        let outputs;
        try {
          outputs = (res.outputs || []).map(function(item) {
            return {
              blob: new Blob([item.gif], { type: "image/gif" }),
              width: item.width,
              height: item.height,
              reused: false
            };
          });
          if (!outputs.length)
            throw new Error(host().t("error.gif.emptyOutput"));
        } catch (error) {
          fallback();
          return;
        }
        finish(outputs);
      }
      try {
        const state = stateOf(instance);
        sourceIdOf(instance);
        let meta = state.meta;
        if (!meta || !(meta.width > 0)) {
          const buffer = await readBuffer();
          const decoded = await worker.gifDecode({
            sourceId: sourceIdOf(instance),
            buffer,
            limits: { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS }
          });
          meta = state.meta = decoded.meta || { width: decoded.width, height: decoded.height };
        }
        if (!meta || !(meta.width > 0)) {
          fallback();
          return;
        }
        await saveWithWorker(meta);
      } catch (error) {
        fallback();
      }
    })().catch(function() {
      fallback();
    });
  }
  function saveOnMain(html5, SendArry, instance, sizes, success, fail) {
    const state = stateOf(instance);
    function start(data) {
      const meta = data.meta || {};
      let sourceFrames = data.frames;
      const ownsSource = data.ownsFrames !== false;
      const effectBaked = !!data.effectBaked;
      const effectName = state.effectName || "";
      const baseLimit = host().getBaseLimit(instance.arg, sizes);
      let baseFrames = [];
      const sourceW = meta.width || sourceFrames[0] && sourceFrames[0].canvas.width || 0;
      const sourceH = meta.height || sourceFrames[0] && sourceFrames[0].canvas.height || 0;
      const previewW = instance.ImgOWidth || 0;
      const coordScale = sourceW > 0 && previewW > 0 ? sourceW / previewW : 1;
      let cropW = SendArry.IW;
      let cropH = SendArry.IH;
      const cropSend = {};
      for (const key in SendArry) {
        if (Object.prototype.hasOwnProperty.call(SendArry, key))
          cropSend[key] = SendArry[key];
      }
      let baseWidth = 0;
      let baseHeight = 0;
      let targetCanvas = null;
      let targetCtx = null;
      if (coordScale !== 1) {
        cropW = Math.max(1, Math.round(SendArry.IW * coordScale));
        cropH = Math.max(1, Math.round(SendArry.IH * coordScale));
        cropSend.X = Math.round(SendArry.X * coordScale);
        cropSend.Y = Math.round(SendArry.Y * coordScale);
        cropSend.IW = cropW;
        cropSend.IH = cropH;
      }
      function cleanup() {
        releaseFrames(baseFrames);
        baseFrames = [];
        if (ownsSource)
          releaseFrames(sourceFrames);
        sourceFrames = [];
        host().releaseCanvas(targetCanvas);
        targetCanvas = targetCtx = null;
      }
      function cropFrame(sourceCanvas, delay) {
        cropSend.IW = cropW;
        cropSend.IH = cropH;
        let baseCanvas;
        try {
          baseCanvas = host().cropBaseCanvas(html5, instance, cropSend, sourceCanvas, sourceW, sourceH, true, baseLimit);
        } catch (error) {
          cleanup();
          fail(error);
          return false;
        }
        if (!baseWidth) {
          baseWidth = baseCanvas.width;
          baseHeight = baseCanvas.height;
          if (!(baseWidth > 0 && baseHeight > 0)) {
            host().releaseCanvas(baseCanvas);
            cleanup();
            fail(new Error(host().t("error.gif.invalidOutputSize")));
            return false;
          }
        }
        baseFrames.push({ canvas: baseCanvas, delay });
        return true;
      }
      const renderEffectAsync = function(canvas) {
        return new Promise(function(resolve, reject) {
          host().renderEffectCanvas(canvas, effectName, "image/png", 1, resolve, reject);
        });
      };
      async function prepareFrame(frameIndex) {
        while (frameIndex < sourceFrames.length) {
          const item = sourceFrames[frameIndex];
          if (!effectName || effectBaked) {
            if (!cropFrame(item.canvas, item.delay))
              return;
            frameIndex++;
            continue;
          }
          let effectFrame;
          try {
            effectFrame = await renderEffectAsync(item.canvas);
          } catch (error) {
            cleanup();
            fail(error);
            return;
          }
          if (!cropFrame(effectFrame, item.delay)) {
            host().releaseCanvas(effectFrame);
            return;
          }
          host().releaseCanvas(effectFrame);
          frameIndex++;
        }
        encodeTiers();
      }
      function encodeTiers() {
        host().runOutputLimits(sizes, baseWidth, baseHeight, SendArry.P, function(target, done) {
          const width = target.width;
          const height = target.height;
          function buildOut() {
            const out = [];
            let frameIndex = 0;
            while (frameIndex < baseFrames.length) {
              const item = baseFrames[frameIndex];
              if (width === baseWidth && height === baseHeight) {
                out.push({
                  data: item.canvas.getContext("2d").getImageData(0, 0, width, height).data,
                  delay: item.delay
                });
                frameIndex++;
                continue;
              }
              if (!targetCanvas) {
                targetCanvas = host().createCanvas(baseWidth, baseHeight);
                targetCtx = targetCanvas.getContext("2d");
              }
              const send = { X: 0, Y: 0, IW: baseWidth, IH: baseHeight, R: 0, P: SendArry.P };
              html5.CtxDrawImage(targetCtx, send, targetCanvas, instance, item.canvas, true, target.limit, baseWidth, baseHeight);
              out.push({
                data: targetCtx.getImageData(0, 0, width, height).data,
                delay: item.delay
              });
              frameIndex++;
            }
            return out;
          }
          function releaseTarget() {
            host().releaseCanvas(targetCanvas);
            targetCanvas = targetCtx = null;
          }
          function failEncode(error) {
            releaseTarget();
            cleanup();
            fail(error);
          }
          function finishEncode(buffer) {
            releaseTarget();
            done({
              blob: new Blob([buffer], { type: "image/gif" }),
              width,
              height,
              reused: false
            });
          }
          async function encodeOnMain(out) {
            const task = encode({
              width,
              height,
              frames: out,
              looped: meta.looped !== false,
              loopCount: meta.loopCount || 0,
              /*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
              maxColors: 255
            });
            if (!task || typeof task.then !== "function")
              throw new TypeError();
            return task;
          }
          async function encodeWithWorker() {
            const out = buildOut();
            const buffers = out.map(function(frame) {
              return frame.data.buffer;
            });
            const task = host().worker().gifEncode({
              width,
              height,
              looped: meta.looped !== false,
              loopCount: meta.loopCount || 0,
              maxColors: 255,
              frames: out.map(function(frame) {
                return { buffer: frame.data.buffer, delay: frame.delay };
              })
            }, buffers);
            if (!task || typeof task.then !== "function")
              throw new TypeError();
            const res = await task;
            return res.gif;
          }
          async function encodeWithBitmaps() {
            if (typeof createImageBitmap !== "function")
              return encodeWithWorker();
            const bitmaps = await Promise.all(baseFrames.map(function(frame) {
              return createImageBitmap(frame.canvas);
            }));
            const task = host().worker().gifEncodeBitmaps({
              width,
              height,
              baseWidth,
              baseHeight,
              looped: meta.looped !== false,
              loopCount: meta.loopCount || 0,
              maxColors: 255,
              frames: bitmaps.map(function(bitmap, i) {
                return { bitmap, delay: baseFrames[i].delay };
              })
            }, bitmaps);
            if (!task || typeof task.then !== "function")
              throw new TypeError();
            const res = await task;
            return res.gif;
          }
          ;
          (async function() {
            try {
              let gif;
              const worker = host().worker();
              if (worker && worker.supported()) {
                try {
                  gif = await encodeWithBitmaps();
                } catch (error) {
                  if (error && (error.limit || error.code === "EFFECT_TIMEOUT"))
                    throw error;
                  gif = await encodeOnMain(buildOut());
                }
              } else {
                gif = await encodeOnMain(buildOut());
              }
              finishEncode(gif);
            } catch (error) {
              failEncode(error);
            }
          })();
        }, function(results) {
          cleanup();
          success(results);
        });
      }
      prepareFrame(0).catch(function(error) {
        cleanup();
        fail(error);
      });
    }
    if (state.effectName && state.effectFrames && state.effectFrames.length) {
      start({
        meta: state.effectMeta,
        frames: state.effectFrames,
        ownsFrames: false,
        effectBaked: true
      });
      return;
    }
    readFrameList(instance, start, fail, { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS });
  }

  // tools/vendor/gif-entry.ts
  var api = {
    decode,
    decodeFrames,
    encode,
    salvageGifBuffer,
    validateGifLimits,
    engine: { attach, compress, preview, cached, release, originalUrl, save }
  };
  function deliver(payload) {
    const ctor = typeof CustomEvent !== "undefined" ? CustomEvent : null;
    const target = typeof document !== "undefined" && document && typeof document.dispatchEvent === "function" ? document : typeof self !== "undefined" && self && typeof self.dispatchEvent === "function" ? self : null;
    if (!target || typeof target.dispatchEvent !== "function")
      return;
    let event = null;
    if (ctor) {
      try {
        event = new ctor("shearphoto:gif", { detail: payload });
      } catch (error) {
        event = null;
      }
    }
    if (!event && typeof document !== "undefined" && document && typeof document.createEvent === "function") {
      event = document.createEvent("CustomEvent");
      event.initCustomEvent("shearphoto:gif", false, false, payload);
    }
    if (event)
      target.dispatchEvent(event);
  }
  deliver(api);
})();
