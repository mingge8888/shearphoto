(() => {
  var SIGNATURE = "GIF";
  var IMAGE_DESCRIPTOR = 44;
  var EXTENSION = 33;
  var EXTENSION_APPLICATION = 255;
  var EXTENSION_APPLICATION_BLOCK_SIZE = 11;
  var EXTENSION_COMMENT = 254;
  var EXTENSION_GRAPHIC_CONTROL = 249;
  var EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE = 4;
  var EXTENSION_PLAIN_TEXT = 1;
  var TRAILER = 59;
  function colorTableLength(packed) {
    return 1 << (packed & 7) + 1;
  }
  function toBytes(source) {
    if (ArrayBuffer.isView(source))
      return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    return new Uint8Array(source);
  }
  function toDataView(source) {
    if (ArrayBuffer.isView(source))
      return new DataView(source.buffer, source.byteOffset, source.byteLength);
    return new DataView(source);
  }

  var Reader = class {
    constructor(source) {
      this._view = toDataView(source);
      this.offset = 0;
    }
    readByte() {
      return this._view.getUint8(this.offset++);
    }
    readString(length) {
      let value = "";
      for (let i = 0; i < length; i++)
        value += String.fromCharCode(this._view.getUint8(this.offset++));
      return value;
    }
    readUnsigned() {
      const value = this._view.getUint16(this.offset, true);
      this.offset += 2;
      return value;
    }
    readColorTable(length) {
      const table = new Array(length);
      for (let i = 0; i < length; i++) {
        const offset = this.offset;
        table[i] = [
          this._view.getUint8(offset),
          this._view.getUint8(offset + 1),
          this._view.getUint8(offset + 2)
        ];
        this.offset = offset + 3;
      }
      return table;
    }
    skipSubBlocks() {
      while (true) {
        const length = this.readByte();
        if (length === 0)
          return;
        this.offset += length;
      }
    }
  };

  function skipBlock(reader, blockSize) {
    reader.offset += blockSize;
    reader.skipSubBlocks();
  }
  function createFrame() {
    return {
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      interlaced: false,
      lzwMinCodeSize: 0,
      dataPositions: [],
      delay: 100,
      disposal: 0,
      transparent: false,
      transparentIndex: 0
    };
  }
  function decode(source) {
    const reader = new Reader(source);
    if (reader.readString(3) !== SIGNATURE) {
      throw new Error("This is not a 87a/89a GIF data.");
    }
    const version = reader.readString(3);
    if (version !== "87a" && version !== "89a") {
      throw new Error("This is not a 87a/89a GIF data.");
    }
    const gif = {
      width: reader.readUnsigned(),
      height: reader.readUnsigned(),
      frames: []
    };
    if (!(gif.width > 0) || !(gif.height > 0))
      throw new Error("Invalid GIF size.");
    const screenPacked = reader.readByte();
    const colorTableSize = colorTableLength(screenPacked);
    reader.readByte();
    reader.readByte();
    if (screenPacked & 128) {
      gif.colorTable = reader.readColorTable(colorTableSize);
    }
    let frame = createFrame();
    while (true) {
      const flag = reader.readByte();
      if (flag === IMAGE_DESCRIPTOR) {
        frame.left = reader.readUnsigned();
        frame.top = reader.readUnsigned();
        frame.width = reader.readUnsigned();
        frame.height = reader.readUnsigned();
        const packed = reader.readByte();
        frame.interlaced = Boolean(packed & 64);
        if (packed & 128) {
          frame.colorTable = reader.readColorTable(colorTableLength(packed));
        } else {
          frame.colorTable = gif.colorTable;
        }
        frame.lzwMinCodeSize = reader.readByte();
        const positions = frame.dataPositions;
        while (true) {
          const length = reader.readByte();
          if (length === 0)
            break;
          positions.push(reader.offset, length);
          reader.offset += length;
        }
        gif.frames.push(frame);
        frame = createFrame();
        continue;
      }
      if (flag === EXTENSION) {
        const extensionFlag = reader.readByte();
        if (extensionFlag === EXTENSION_APPLICATION) {
          const blockSize = reader.readByte();
          if (blockSize !== EXTENSION_APPLICATION_BLOCK_SIZE) {
            skipBlock(reader, blockSize);
            continue;
          }
          const identifier = reader.readString(EXTENSION_APPLICATION_BLOCK_SIZE);
          const subBlockSize = reader.readByte();
          if (subBlockSize === 3) {
            const id = reader.readByte();
            const loopCount = reader.readUnsigned();
            if (identifier === "NETSCAPE2.0") {
              gif.looped = Boolean(id);
              gif.loopCount = loopCount;
            }
          } else if (subBlockSize !== 0) {
            reader.offset += subBlockSize;
          }
          if (subBlockSize !== 0)
            reader.skipSubBlocks();
          continue;
        }
        if (extensionFlag === EXTENSION_COMMENT) {
          reader.skipSubBlocks();
          continue;
        }
        if (extensionFlag === EXTENSION_GRAPHIC_CONTROL) {
          const blockSize = reader.readByte();
          if (blockSize !== EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE) {
            skipBlock(reader, blockSize);
            continue;
          }
          const packed = reader.readByte();
          const disposal = packed >> 2 & 7;
          const transparent = Boolean(packed & 1);
          const delayTime = reader.readUnsigned();
          const transparentIndex = reader.readByte();
          reader.skipSubBlocks();
          frame.disposal = disposal;
          frame.transparent = transparent;
          frame.transparentIndex = transparentIndex;
          frame.delay = (delayTime || 10) * 10;
          continue;
        }
        if (extensionFlag === EXTENSION_PLAIN_TEXT) {
          skipBlock(reader, reader.readByte());
          continue;
        }
        reader.skipSubBlocks();
        continue;
      }
      if (flag === TRAILER)
        break;
    }
    return gif;
  }

  var OFFSETS = [0, 4, 2, 1];
  var STEPS = [8, 8, 4, 2];
  function deinterlace(pixels, width) {
    const newPixels = new Uint8Array(pixels.length);
    const rows = pixels.length / width;
    let fromRow = 0;
    for (let pass = 0; pass < 4; pass++) {
      for (let toRow = OFFSETS[pass]; toRow < rows; toRow += STEPS[pass]) {
        newPixels.set(
          pixels.subarray(fromRow * width, (fromRow + 1) * width),
          toRow * width
        );
        fromRow++;
      }
    }
    return newPixels;
  }

  var MAX_STACK_SIZE = 4096;
  var prefix = new Uint16Array(MAX_STACK_SIZE);
  var suffix = new Uint8Array(MAX_STACK_SIZE);
  var pixelStack = new Uint8Array(MAX_STACK_SIZE + 1);
  function lzwDecode(minCodeSize, data, pixelCount, dstPixels) {
    const nullCode = -1;
    const dataSize = minCodeSize;
    const clear = 1 << dataSize;
    const endOfInformation = clear + 1;
    let available = clear + 2;
    let oldCode = nullCode;
    let codeSize = dataSize + 1;
    let codeMask = (1 << codeSize) - 1;
    for (let code = 0; code < clear; code++) {
      prefix[code] = 0;
      suffix[code] = code;
    }
    let datum = 0;
    let bits = 0;
    let first = 0;
    let top = 0;
    let pi = 0;
    let bi = 0;
    for (let i = 0; i < pixelCount; ) {
      if (top === 0) {
        if (bits < codeSize) {
          datum += data[bi] << bits;
          bits += 8;
          bi++;
          continue;
        }
        let code = datum & codeMask;
        datum >>= codeSize;
        bits -= codeSize;
        if (code > available || code === endOfInformation)
          break;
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
        const inCode = code;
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
    if (pi < pixelCount)
      dstPixels.fill(0, pi, pixelCount);
    return dstPixels.subarray(0, pixelCount);
  }

  function readFrameData(source, positions, data) {
    let total = 0;
    for (let i = 1; i < positions.length; i += 2)
      total += positions[i];
    let offset = 0;
    for (let i = 0; i < positions.length; i += 2) {
      const length = positions[i + 1];
      data.set(source.subarray(positions[i], positions[i] + length), offset);
      offset += length;
    }
    return data.subarray(0, total);
  }
  function decodeFrames(source, options) {
    const bytes = toBytes(source);
    const gif = options && options.gif ? options.gif : decode(source);
    const frames = gif.frames;
    if (!frames.length)
      return [];
    const globalWidth = gif.width;
    const globalHeight = gif.height;
    let hasDisposal3 = false;
    let maxPixels = 0;
    let maxCompressed = 0;
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      if (frame.disposal === 3)
        hasDisposal3 = true;
      const pixelCount = frame.width * frame.height;
      if (pixelCount > maxPixels)
        maxPixels = pixelCount;
      let compressed = 0;
      for (let j = 1; j < frame.dataPositions.length; j += 2)
        compressed += frame.dataPositions[j];
      if (compressed > maxCompressed)
        maxCompressed = compressed;
    }
    const frameData = new Uint8Array(maxCompressed);
    const indexBuffer = new Uint8Array(maxPixels);
    let pixels = new Uint8ClampedArray(globalWidth * globalHeight * 4);
    let previousPixels = null;
    let previousFrame = null;
    const result = [];
    for (let frameIndex = 0; frameIndex < frames.length; frameIndex++) {
      const frame = frames[frameIndex];
      const {
        left,
        top,
        width,
        height,
        interlaced,
        colorTable: palette,
        lzwMinCodeSize,
        dataPositions,
        delay,
        disposal
      } = frame;
      if (!(width > 0) || !(height > 0))
        throw new Error("Invalid frame size.");
      if (lzwMinCodeSize < 2 || lzwMinCodeSize > 8)
        throw new Error("Invalid LZW minimum code size.");
      let colorIndexes = lzwDecode(lzwMinCodeSize, readFrameData(bytes, dataPositions, frameData), width * height, indexBuffer);
      if (interlaced) {
        colorIndexes = deinterlace(colorIndexes, width);
      }
      let restored = false;
      if (previousFrame) {
        if (previousFrame.disposal === 3) {
          pixels = previousPixels.slice();
          restored = true;
        } else if (previousFrame.disposal === 2) {
          const clearLeft = Math.max(0, previousFrame.left);
          const clearTop = Math.max(0, previousFrame.top);
          const clearRight = Math.min(globalWidth, previousFrame.left + previousFrame.width);
          const clearBottom = Math.min(globalHeight, previousFrame.top + previousFrame.height);
          const clearWidth = clearRight - clearLeft;
          for (let y = clearTop; y < clearBottom && clearWidth > 0; y++) {
            const start = (y * globalWidth + clearLeft) * 4;
            pixels.fill(0, start, start + clearWidth * 4);
          }
        }
      }
      if (hasDisposal3 && disposal === 3 && !restored) {
        previousPixels = pixels.slice();
      }
      const transparentIndex = frame.transparent ? frame.transparentIndex : -1;
      const drawLeft = Math.max(0, left);
      const drawTop = Math.max(0, top);
      const drawRight = Math.min(globalWidth, left + width);
      const drawBottom = Math.min(globalHeight, top + height);
      for (let y = drawTop; y < drawBottom; y++) {
        const localRow = (y - top) * width;
        let pixelIndex = (y * globalWidth + drawLeft) * 4;
        for (let x = drawLeft; x < drawRight; x++) {
          const colorIndex = colorIndexes[localRow + x - left];
          if (colorIndex !== transparentIndex) {
            const color = palette ? palette[colorIndex] : void 0;
            if (color) {
              pixels[pixelIndex] = color[0];
              pixels[pixelIndex + 1] = color[1];
              pixels[pixelIndex + 2] = color[2];
            } else {
              pixels[pixelIndex] = 0;
              pixels[pixelIndex + 1] = 0;
              pixels[pixelIndex + 2] = 0;
            }
            pixels[pixelIndex + 3] = 255;
          }
          pixelIndex += 4;
        }
      }
      previousFrame = frame;
      result.push({
        width: globalWidth,
        height: globalHeight,
        delay,
        data: pixels.slice()
      });
    }
    return result;
  }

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
  function blendOnWhiteRgbInt(r, g, b, a) {
    const alpha = a / 255;
    const rest = 1 - alpha;
    return (r * alpha + rest * 255 & 255) << 16 | (g * alpha + rest * 255 & 255) << 8 | b * alpha + rest * 255 & 255;
  }
  function rgbToRgbInt(r, g, b) {
    return r << 16 | g << 8 | b;
  }
  function rgbToOklab(rgbInt) {
    const r = gammaToLinear[rgbInt >> 16 & 255];
    const g = gammaToLinear[rgbInt >> 8 & 255];
    const b = gammaToLinear[rgbInt & 255];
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

  var FINDER_CACHE_LIMIT = 1 << 16;
  function getNextColor(setup, minMax) {
    const { colors, ignored } = setup;
    const min = [65535, 65535, 65535];
    const max = [-65535, -65535, -65535];
    const candidates = [];
    for (let len = colors.length, i = 0; i < len; i++) {
      if (ignored.has(i))
        continue;
      const lab = colors[i].lab;
      if (lab.l < minMax.min[0] || lab.a < minMax.min[1] || lab.b < minMax.min[2] || lab.l > minMax.max[0] || lab.a > minMax.max[1] || lab.b > minMax.max[2]) continue;
      if (lab.l < min[0]) min[0] = lab.l;
      if (lab.a < min[1]) min[1] = lab.a;
      if (lab.b < min[2]) min[2] = lab.b;
      if (lab.l > max[0]) max[0] = lab.l;
      if (lab.a > max[1]) max[1] = lab.a;
      if (lab.b > max[2]) max[2] = lab.b;
      candidates.push(i);
    }
    if (!candidates.length)
      return { index: -1, longest: "l", longestIndex: 0 };
    const wL = max[0] - min[0];
    const wA = max[1] - min[1];
    const wB = max[2] - min[2];
    let longest = "l";
    let longestIndex = 0;
    if (wL >= wA && wL >= wB) {
      longest = "l";
      longestIndex = 0;
    } else if (wA >= wB) {
      longest = "a";
      longestIndex = 1;
    } else {
      longest = "b";
      longestIndex = 2;
    }
    candidates.sort((a, b) => colors[a].lab[longest] - colors[b].lab[longest]);
    return {
      index: candidates[candidates.length >> 1],
      longest,
      longestIndex
    };
  }
  function colormapInsert(setup, minMax) {
    const { colors, ignored, colorMap } = setup;
    const { index, longest, longestIndex } = getNextColor(setup, minMax);
    if (index < 0)
      return -1;
    ignored.add(index);
    const lab = colors[index].lab;
    const node = {
      left: -1,
      right: -1,
      longest,
      lab,
      index
    };
    const newIndex = colorMap.push(node) - 1;
    const minMaxLeft = { min: minMax.min.slice(), max: minMax.max.slice() };
    const minMaxRight = { min: minMax.min.slice(), max: minMax.max.slice() };
    minMaxLeft.max[longestIndex] = lab[longest];
    minMaxRight.min[longestIndex] = Math.min(lab[longest] + 1, 65535);
    node.left = colormapInsert(setup, minMaxLeft);
    if (minMaxRight.min[longestIndex] <= minMaxRight.max[longestIndex])
      node.right = colormapInsert(setup, minMaxRight);
    return newIndex;
  }
  var Finder = class {
    constructor(colors) {
      this._cache = /* @__PURE__ */ new Map();
      this._colorMap = [];
      const ignored = /* @__PURE__ */ new Set();
      for (let prev = -1, len = colors.length, i = 0; i < len; i++) {
        const rgbInt = colors[i].rgbInt;
        if (rgbInt === prev) {
          ignored.add(i);
          continue;
        }
        prev = rgbInt;
      }
      if (colors.length) {
        const setup = { colors, ignored, colorMap: this._colorMap };
        colormapInsert(setup, {
          min: [-65535, -65535, -65535],
          max: [65535, 65535, 65535]
        });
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
      if (left !== -1 || right !== -1) {
        const dx = target[longest] - lab[longest];
        let nearer;
        let further;
        if (dx <= 0) {
          nearer = left;
          further = right;
        } else {
          nearer = right;
          further = left;
        }
        if (nearer !== -1)
          this._colormapNearestNode(nearer, target, output);
        if (further !== -1 && dx * dx < output.dist)
          this._colormapNearestNode(further, target, output);
      }
    }
    findNearestIndex(r, g, b, a = 255) {
      const rgbInt = a === 255 ? rgbToRgbInt(r, g, b) : blendOnWhiteRgbInt(r, g, b, a);
      const cached = this._cache.get(rgbInt);
      if (cached !== void 0)
        return cached;
      const output = {
        dist: Number.MAX_SAFE_INTEGER,
        index: -1
      };
      this._colormapNearestNode(0, rgbToOklab(rgbInt), output);
      if (this._cache.size >= FINDER_CACHE_LIMIT)
        this._cache.delete(this._cache.keys().next().value);
      this._cache.set(rgbInt, output.index);
      return output.index;
    }
  };

  function collectColors(samples) {
    const colors = [];
    const cache = /* @__PURE__ */ new Map();
    const transparent = new Array(samples.length);
    for (let s = 0; s < samples.length; s++) {
      const pixels = samples[s];
      let hasTransparent = false;
      for (let i = 0, len = pixels.length; i < len; i += 4) {
        const a = pixels[i + 3];
        if (a === 0)
          hasTransparent = true;
        const rgbInt = a === 255 ? rgbToRgbInt(pixels[i], pixels[i + 1], pixels[i + 2]) : blendOnWhiteRgbInt(pixels[i], pixels[i + 1], pixels[i + 2], a);
        const index = cache.get(rgbInt);
        if (index !== void 0) {
          colors[index].count++;
          continue;
        }
        cache.set(rgbInt, colors.length);
        colors.push({
          rgbInt,
          lab: rgbToOklab(rgbInt),
          count: 1
        });
      }
      transparent[s] = hasTransparent;
    }
    return { colors, transparent };
  }

  var SORTER_CACHE = /* @__PURE__ */ new Map();
  function createSorter(sort) {
    let sorter = SORTER_CACHE.get(sort);
    if (!sorter) {
      const k0 = sort[0];
      const k1 = sort[1];
      const k2 = sort[2];
      sorter = (a, b) => {
        return a.lab[k0] - b.lab[k0] || a.lab[k1] - b.lab[k1] || a.lab[k2] - b.lab[k2];
      };
      SORTER_CACHE.set(sort, sorter);
    }
    return sorter;
  }
  function sort3id(x, y, z) {
    if (x >= y) {
      if (y >= z) return "lab";
      if (x >= z) return "lba";
      return "bla";
    }
    if (x >= z) return "alb";
    if (y >= z) return "abl";
    return "bal";
  }
  function medianCut(colors, maxColors) {
    const boxes = [];
    let boxesLength = 0;
    const update = (box2) => {
      const { start, end } = box2;
      box2.count = end - start + 1;
      let weight = 0;
      let l = 0;
      let a = 0;
      let b = 0;
      for (let i = start; i <= end; i++) {
        const color = colors[i];
        const count = color.count;
        l += color.lab.l * count;
        a += color.lab.a * count;
        b += color.lab.b * count;
        weight += count;
      }
      box2.weight = weight;
      const avg = box2.avg;
      avg.l = l / weight;
      avg.a = a / weight;
      avg.b = b / weight;
      let dl2 = 0;
      let da2 = 0;
      let db2 = 0;
      for (let i = start; i <= end; i++) {
        const color = colors[i];
        const count = color.count;
        const dl = color.lab.l - avg.l;
        const da = color.lab.a - avg.a;
        const db = color.lab.b - avg.b;
        dl2 += dl * dl * count;
        da2 += da * da * count;
        db2 += db * db * count;
      }
      box2.sort = sort3id(dl2, da2, db2);
      box2.score = Math.max(dl2, da2, db2);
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
      box2.end = position;
      update(box2);
      boxes.push(newBox);
      boxesLength++;
    };
    const next = () => {
      if (boxesLength === maxColors)
        return -1;
      let bestIndex = -1;
      let maxScore = -1;
      for (let i = 0; i < boxesLength; i++) {
        const box2 = boxes[i];
        if (box2.count >= 2 && box2.score > maxScore) {
          bestIndex = i;
          maxScore = box2.score;
        }
      }
      return bestIndex;
    };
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
    boxes.push(box);
    boxesLength = 1;
    update(box);
    while (box && box.count > 1) {
      const { start, end, sort, sorted } = box;
      if (sort !== sorted) {
        const array = colors.slice(start, end + 1).sort(createSorter(sort));
        for (let len = array.length, i = 0; i < len; i++)
          colors[start + i] = array[i];
        box.sorted = sort;
      }
      const medianWeight = box.weight + 1 >> 1;
      let index = start;
      let weight = 0;
      for (; index < end - 1; index++) {
        weight += colors[index].count;
        if (weight > medianWeight)
          break;
      }
      split(box, index);
      const nextIndex = next();
      box = nextIndex >= 0 ? boxes[nextIndex] : null;
    }
    const quantized = boxes.map((box2) => {
      const rgb = oklabToRgb(box2.avg);
      return {
        rgbInt: rgbToRgbInt(rgb.r, rgb.g, rgb.b),
        r: rgb.r,
        g: rgb.g,
        b: rgb.b,
        lab: box2.avg
      };
    });
    quantized.sort((a, b) => a.rgbInt - b.rgbInt);
    return quantized;
  }

  function buildPalette(samples, maxColors) {
    const collected = collectColors(samples);
    return {
      colors: medianCut(collected.colors, maxColors),
      transparent: collected.transparent
    };
  }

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
    let subblockPos = writer.length;
    writer.writeByte(0);
    const clearCode = 1 << minCodeSize;
    const codeMask = clearCode - 1;
    const eoiCode = clearCode + 1;
    let nextCode = eoiCode + 1;
    let curCodeSize = minCodeSize + 1;
    let curShift = 0;
    let cur = 0;
    function emitBytes(bitBlockSize) {
      while (curShift >= bitBlockSize) {
        writer.writeByte(cur & 255);
        cur >>= 8;
        curShift -= 8;
        if (writer.length - subblockPos === 256) {
          writer.setByte(subblockPos, 255);
          subblockPos = writer.length;
          writer.writeByte(0);
        }
      }
    }
    function emitCode(code) {
      cur |= code << curShift;
      curShift += curCodeSize;
      emitBytes(8);
    }
    resetCodeTable();
    let ibCode = data[0] & codeMask;
    emitCode(clearCode);
    for (let i = 1, len = data.length; i < len; i++) {
      const k = data[i] & codeMask;
      const curKey = ibCode << 8 | k;
      const curCode = codeTable[curKey];
      if (curCode === 0) {
        cur |= ibCode << curShift;
        curShift += curCodeSize;
        emitBytes(8);
        if (nextCode === 4096) {
          emitCode(clearCode);
          nextCode = eoiCode + 1;
          curCodeSize = minCodeSize + 1;
          resetCodeTable();
        } else {
          if (nextCode >= 1 << curCodeSize)
            curCodeSize++;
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
    emitBytes(1);
    const dataLength = writer.length - subblockPos - 1;
    if (dataLength > 0) {
      writer.setByte(subblockPos, dataLength);
      writer.writeByte(0);
    }
  }

  var Writer = class {
    constructor() {
      this._bytes = new Uint8Array(4096);
      this.length = 0;
    }
    _grow(extra) {
      let size = this._bytes.length;
      while (size < this.length + extra)
        size *= 2;
      const bytes = new Uint8Array(size);
      bytes.set(this._bytes.subarray(0, this.length));
      this._bytes = bytes;
    }
    writeByte(value) {
      if (this.length === this._bytes.length)
        this._grow(1);
      this._bytes[this.length++] = value;
    }
    setByte(offset, value) {
      this._bytes[offset] = value;
    }
    writeUnsigned(value) {
      this.writeByte(value & 255);
      this.writeByte(value >> 8 & 255);
    }
    writeString(value) {
      for (let i = 0; i < value.length; i++)
        this.writeByte(value.charCodeAt(i));
    }
    toArrayBuffer() {
      return this._bytes.buffer.slice(0, this.length);
    }
  };

  var COLOR_TABLE_SIZE = 256;
  var MAX_COLORS_DEFAULT = COLOR_TABLE_SIZE - 1;
  var MIN_COLORS = 2;
  var TRANSPARENT_INDEX = COLOR_TABLE_SIZE - 1;
  var DEFAULT_DELAY = 100;
  var GLOBAL_COLOR_TABLE_PACKED = 247;
  function toPixels(data) {
    if (data instanceof Uint8ClampedArray)
      return data;
    if (ArrayBuffer.isView(data))
      return new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
    if (data instanceof ArrayBuffer)
      return new Uint8ClampedArray(data);
    throw new TypeError("GIF frame data must be an ArrayBuffer or ArrayBufferView");
  }
  function writeHeader(writer, width, height, looped, loopCount, colors) {
    writer.writeString("GIF89a");
    writer.writeUnsigned(width);
    writer.writeUnsigned(height);
    writer.writeByte(GLOBAL_COLOR_TABLE_PACKED);
    writer.writeByte(TRANSPARENT_INDEX);
    writer.writeByte(0);
    for (let i = 0; i < colors.length; i++) {
      const color = colors[i];
      writer.writeByte(color.r);
      writer.writeByte(color.g);
      writer.writeByte(color.b);
    }
    for (let i = colors.length; i < COLOR_TABLE_SIZE; i++) {
      writer.writeByte(0);
      writer.writeByte(0);
      writer.writeByte(0);
    }
    if (looped) {
      writer.writeByte(EXTENSION);
      writer.writeByte(EXTENSION_APPLICATION);
      writer.writeByte(EXTENSION_APPLICATION_BLOCK_SIZE);
      writer.writeString("NETSCAPE2.0");
      writer.writeByte(3);
      writer.writeByte(1);
      writer.writeUnsigned(loopCount);
      writer.writeByte(0);
    }
  }
  function indexFrame(pixels, finder, transparent, width, height, delay) {
    const indexes = new Uint8Array(pixels.length >>> 2);
    for (let i = 0, j = 0, len = indexes.length; j < len; i += 4, j++) {
      const a = pixels[i + 3];
      indexes[j] = a === 0 ? TRANSPARENT_INDEX : finder.findNearestIndex(pixels[i], pixels[i + 1], pixels[i + 2], a);
    }
    return {
      indexes,
      width,
      height,
      delay,
      transparent
    };
  }
  function cropFrame(frame, nextTransparent, state, transparentIndex) {
    const width = frame.width;
    const height = frame.height;
    const indexes = frame.indexes;
    const transparent = frame.transparent || nextTransparent;
    let left = 0;
    let top = 0;
    let right = width - 1;
    let bottom = height - 1;
    let prevIndexes = null;
    if (transparent) {
      state.lastIndexes = null;
      while (top < bottom) {
        let isTransparent = true;
        for (let x = 0; x < width; x++) {
          if (indexes[width * top + x] !== transparentIndex) {
            isTransparent = false;
            break;
          }
        }
        if (!isTransparent)
          break;
        top++;
      }
      while (bottom > top) {
        let isTransparent = true;
        for (let x = 0; x < width; x++) {
          if (indexes[width * bottom + x] !== transparentIndex) {
            isTransparent = false;
            break;
          }
        }
        if (!isTransparent)
          break;
        bottom--;
      }
      while (left < right) {
        let isTransparent = true;
        for (let y = top; y <= bottom; y++) {
          if (indexes[width * y + left] !== transparentIndex) {
            isTransparent = false;
            break;
          }
        }
        if (!isTransparent)
          break;
        left++;
      }
      while (right > left) {
        let isTransparent = true;
        for (let y = top; y <= bottom; y++) {
          if (indexes[width * y + right] !== transparentIndex) {
            isTransparent = false;
            break;
          }
        }
        if (!isTransparent)
          break;
        right--;
      }
    } else {
      const lastIndexes = state.lastIndexes && state.lastWidth === width && state.lastHeight === height ? state.lastIndexes : null;
      if (lastIndexes) {
        while (top < bottom) {
          let sameLine = true;
          for (let x = 0; x < width; x++) {
            const index = width * top + x;
            if (indexes[index] !== lastIndexes[index]) {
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
            const index = width * bottom + x;
            if (indexes[index] !== lastIndexes[index]) {
              sameLine = false;
              break;
            }
          }
          if (!sameLine)
            break;
          bottom--;
        }
        while (left < right) {
          let sameColumn = true;
          for (let y = top; y <= bottom; y++) {
            const index = y * width + left;
            if (indexes[index] !== lastIndexes[index]) {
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
            const index = y * width + right;
            if (indexes[index] !== lastIndexes[index]) {
              sameColumn = false;
              break;
            }
          }
          if (!sameColumn)
            break;
          right--;
        }
      }
      prevIndexes = lastIndexes;
      state.lastIndexes = indexes;
      state.lastWidth = width;
      state.lastHeight = height;
    }
    const newWidth = right + 1 - left;
    const newHeight = bottom + 1 - top;
    const cropped = new Uint8Array(newWidth * newHeight);
    for (let y = 0; y < newHeight; y++) {
      for (let x = 0; x < newWidth; x++) {
        const index = y * newWidth + x;
        const rawIndex = (top + y) * width + (left + x);
        cropped[index] = !transparent && prevIndexes && indexes[rawIndex] === prevIndexes[rawIndex] ? transparentIndex : indexes[rawIndex];
      }
    }
    return {
      left,
      top,
      width: newWidth,
      height: newHeight,
      indexes: cropped,
      delay: frame.delay,
      disposal: transparent ? 2 : 1
    };
  }
  function writeFrame(writer, frame, transparentIndex) {
    const delay = frame.delay === void 0 ? DEFAULT_DELAY : frame.delay;
    writer.writeByte(EXTENSION);
    writer.writeByte(EXTENSION_GRAPHIC_CONTROL);
    writer.writeByte(EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE);
    writer.writeByte((frame.disposal & 7) << 2 | 1);
    writer.writeUnsigned(delay / 10);
    writer.writeByte(transparentIndex);
    writer.writeByte(0);
    writer.writeByte(IMAGE_DESCRIPTOR);
    writer.writeUnsigned(frame.left);
    writer.writeUnsigned(frame.top);
    writer.writeUnsigned(frame.width);
    writer.writeUnsigned(frame.height);
    writer.writeByte(0);
    lzwEncode(8, frame.indexes, writer);
  }
  async function encode(options) {
    const width = Math.floor(options.width);
    const height = Math.floor(options.height);
    if (!(width > 0) || width > 65535)
      throw new Error("Width invalid.");
    if (!(height > 0) || height > 65535)
      throw new Error("Height invalid.");
    const frames = options.frames;
    if (!frames.length)
      throw new Error("GIF frames cannot be empty.");
    const maxColors = options.maxColors === void 0 ? MAX_COLORS_DEFAULT : options.maxColors;
    if (!Number.isInteger(maxColors) || maxColors < MIN_COLORS || maxColors > MAX_COLORS_DEFAULT)
      throw new RangeError("maxColors must be an integer between 2 and 255.");
    const samples = new Array(frames.length);
    const frameWidths = new Array(frames.length);
    const frameHeights = new Array(frames.length);
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      const frameWidth = frame.width === void 0 ? width : frame.width;
      const frameHeight = frame.height === void 0 ? height : frame.height;
      if (!Number.isInteger(frameWidth) || frameWidth <= 0 || frameWidth > 65535)
        throw new Error("Width invalid.");
      if (!Number.isInteger(frameHeight) || frameHeight <= 0 || frameHeight > 65535)
        throw new Error("Height invalid.");
      const pixels = toPixels(frame.data);
      if (pixels.length !== frameWidth * frameHeight * 4)
        throw new Error("Frame data length invalid.");
      samples[i] = pixels;
      frameWidths[i] = frameWidth;
      frameHeights[i] = frameHeight;
    }
    const palette = buildPalette(samples, maxColors);
    const colors = palette.colors;
    const looped = options.looped === void 0 ? true : options.looped;
    const loopCount = options.loopCount === void 0 ? 0 : options.loopCount;
    const writer = new Writer();
    writeHeader(writer, width, height, looped, loopCount, colors);
    const finder = new Finder(colors);
    const cropState = { lastIndexes: null, lastWidth: 0, lastHeight: 0 };
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      const indexed = indexFrame(
        samples[i],
        finder,
        palette.transparent[i],
        frameWidths[i],
        frameHeights[i],
        frame.delay
      );
      const nextTransparent = i + 1 < frames.length ? palette.transparent[i + 1] : false;
      const cropped = cropFrame(indexed, nextTransparent, cropState, TRANSPARENT_INDEX);
      writeFrame(writer, cropped, TRANSPARENT_INDEX);
    }
    writer.writeByte(TRAILER);
    return writer.toArrayBuffer();
  }

  function skipSubBlocks(bytes, offset) {
    const length = bytes.length;
    while (true) {
      if (offset >= length)
        return -1;
      const size = bytes[offset++];
      if (size === 0)
        return offset;
      offset += size;
      if (offset > length)
        return -1;
    }
  }
  function salvageGifBuffer(buffer) {
    const bytes = toBytes(buffer);
    const length = bytes.length;
    if (length < 14 || bytes[0] !== 71 || bytes[1] !== 73 || bytes[2] !== 70)
      return false;
    const packed = bytes[10];
    let offset = 13;
    let lastComplete = 0;
    if (packed & 128)
      offset += colorTableLength(packed) * 3;
    if (offset >= length)
      return false;
    while (offset < length) {
      const block = bytes[offset];
      if (block === TRAILER)
        return false;
      if (block === EXTENSION) {
        if (offset + 2 > length)
          break;
        offset += 2;
        const next = skipSubBlocks(bytes, offset);
        if (next < 0)
          return lastComplete ? finishSalvage(bytes, lastComplete) : false;
        offset = next;
        continue;
      }
      if (block === IMAGE_DESCRIPTOR) {
        if (offset + 10 > length)
          break;
        const framePacked = bytes[offset + 9];
        offset += 10;
        if (framePacked & 128)
          offset += colorTableLength(framePacked) * 3;
        if (offset >= length)
          break;
        offset++;
        const next = skipSubBlocks(bytes, offset);
        if (next < 0)
          return lastComplete ? finishSalvage(bytes, lastComplete) : false;
        lastComplete = next;
        offset = next;
        continue;
      }
      break;
    }
    return lastComplete ? finishSalvage(bytes, lastComplete) : false;
  }
  function finishSalvage(bytes, lastComplete) {
    const result = new Uint8Array(lastComplete + 1);
    result.set(bytes.subarray(0, lastComplete), 0);
    result[lastComplete] = TRAILER;
    return result.buffer;
  }
  function normalizeGifColors(maxColors) {
    const colors = Math.round(maxColors);
    if (!Number.isFinite(colors) || colors <= 0)
      return 255;
    return Math.min(255, Math.max(2, colors));
  }
  function decodeGifSafe(codec, buffer, limits, createError) {
    const decodeOnce = function(bytes) {
      const meta = codec.decode(bytes);
      const code = codec.validateGifLimits(meta, limits);
      if (code) throw createError(code, meta);
      const frames = codec.decodeFrames(bytes, { gif: meta });
      if (!frames.length) throw createError("read", meta);
      return { meta, frames };
    };
    try {
      return decodeOnce(buffer);
    } catch (firstError) {
      if (firstError && firstError.limit) throw firstError;
      const salvaged = codec.salvageGifBuffer(buffer);
      if (!salvaged) throw firstError;
      return decodeOnce(salvaged);
    }
  }
  function buildGifEncodeOptions(meta, frames, width, height, maxColors) {
    return {
      width,
      height,
      frames,
      looped: meta.looped !== false,
      loopCount: meta.loopCount || 0,
      /*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
      maxColors: normalizeGifColors(maxColors)
    };
  }
  function validateGifLimits(meta, limits) {
    const frames = meta.frames;
    const count = frames.length;
    const pixels = count * meta.width * meta.height;
    if (limits && limits.maxFrames && count > limits.maxFrames)
      return "frames";
    if (limits && limits.maxPixels) {
      if (pixels > limits.maxPixels)
        return "pixels";
      for (let i = 0; i < count; i++) {
        const frame = frames[i];
        if (frame.width * frame.height > limits.maxPixels)
          return "pixels";
      }
    }
    return "";
  }

  var api = {
    decode,
    decodeFrames,
    encode,
    salvageGifBuffer,
    validateGifLimits,
    normalizeGifColors,
    buildGifEncodeOptions,
    decodeGifSafe: safeDecode
  };
  function safeDecode(buffer, limits, createError) {
    return decodeGifSafe(api, buffer, limits, createError);
  }
  function publish(payload) {
    const root = typeof self !== "undefined" ? self : null;
    const utils = root && root.shearphotos && root.shearphotos.utils;
    if (!utils || typeof utils.publish !== "function")
      throw new Error("shearphoto \u6838\u5FC3\u672A\u52A0\u8F7D");
    utils.publish("gifCodec", payload);
  }
  publish(api);
})();
