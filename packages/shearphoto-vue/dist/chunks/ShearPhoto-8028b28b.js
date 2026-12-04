/*!
 * ShearPhoto 3.0
 * 开发：明哥（大头仔），2026 年
 * 联系方式：QQ 399195513
 * 许可证：MIT
 * 二次开发请保留本版权注释。
 */
(function(window2) {
  var shearPhotoUID = 0;
  var MOBILE_EFFECTS_WIDTH = 104;
  function shearClone(source) {
    var target = {}, key;
    for (key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        target[key] = source[key];
      }
    }
    return target;
  }
  function resolveUrl(base, url) {
    url = String(url || "");
    if (/^(https?:)?\/\//i.test(url) || url.charAt(0) === "/" || /^(data|blob):/i.test(url)) {
      return url;
    }
    return base + url;
  }
  function getContainerWidth(container) {
    var el = container, width = 0;
    if (typeof el === "string") {
      el = document.getElementById(el);
    } else if (el && el.jquery) {
      el = el[0];
    }
    if (el && el.clientWidth) {
      width = el.clientWidth;
      var cs = window2.getComputedStyle ? window2.getComputedStyle(el, null) : null;
      if (cs) {
        width -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      }
    }
    if (!width) {
      width = (document.documentElement.clientWidth || window2.innerWidth || 0) - 32;
    }
    return Math.max(0, width);
  }
  function hasClass(el, name) {
    return !!el && typeof el.className === "string" && (" " + el.className + " ").indexOf(" " + name + " ") > -1;
  }
  function addClass(el, name) {
    if (el && typeof el.className === "string" && !hasClass(el, name)) {
      el.className = el.className ? el.className + " " + name : name;
    }
  }
  function removeClass(el, name) {
    if (hasClass(el, name)) {
      el.className = (" " + el.className + " ").replace(" " + name + " ", " ").replace(/^\s+|\s+$/g, "");
    }
  }
  function isMobileLayout(arg, containerWidth) {
    var breakpoint = arg.mobileBreakpoint > 0 ? arg.mobileBreakpoint : 760, viewport = document.documentElement.clientWidth || window2.innerWidth || 0, width;
    if (arg.mobile === false)
      return false;
    width = containerWidth > 0 && viewport > 0 ? Math.min(containerWidth, viewport) : containerWidth || viewport;
    return width > 0 && width <= breakpoint;
  }
  function effectsVisible(arg) {
    var effects = arg.Effects;
    if (arg.HTML5Effects === false || !effects || !effects.ownerDocument)
      return false;
    return window2.getComputedStyle(effects, null).display !== "none";
  }
  function syncMobileRowWidth(arg, widget) {
    var width;
    if (!arg || !widget)
      return;
    if (!arg.mobileUI) {
      widget.style.removeProperty("--sp-mobile-row-width");
      return;
    }
    width = (effectsVisible(arg) ? MOBILE_EFFECTS_WIDTH : 0) + (parseFloat(arg.scopeWidth) || 0);
    if (width > 0)
      widget.style.setProperty("--sp-mobile-row-width", Math.round(width) + "px");
  }
  function syncMobileSelectSize(arg, widget) {
    var width = parseFloat(arg.mobileScopeWidth) || 0, height = parseFloat(arg.mobileEffectsHeight) || 0;
    if (!arg || !widget)
      return;
    if (!arg.mobileUI) {
      widget.style.removeProperty("--sp-mobile-select-width");
      widget.style.removeProperty("--sp-mobile-select-height");
      return;
    }
    width > 0 ? widget.style.setProperty("--sp-mobile-select-width", Math.round(width) + "px") : widget.style.removeProperty("--sp-mobile-select-width");
    height > 0 ? widget.style.setProperty("--sp-mobile-select-height", Math.round(height) + "px") : widget.style.removeProperty("--sp-mobile-select-height");
  }
  function pluginChromeWidth(arg) {
    var chrome = 0, preview = arg.preview, i;
    if (arg.HTML5Effects !== false)
      chrome += 125;
    if (Object.prototype.toString.call(preview) === "[object Array]") {
      chrome += 8;
      for (i = 0; i < preview.length; i++) {
        chrome += (parseFloat(preview[i]) || 0) + 20;
      }
    } else if (arg.HTML5Effects !== false) {
      chrome += 8;
    }
    return chrome + 4;
  }
  function resolveScopeSize(arg) {
    var width = NaN, height = NaN, containerWidth = 0;
    if (typeof arg.scopeWidth === "string" && arg.scopeWidth.indexOf("%") > -1) {
      containerWidth = getContainerWidth(arg.container);
      width = containerWidth * (parseFloat(arg.scopeWidth) || 0) / 100;
    } else if (arg.scopeWidth !== void 0 && arg.scopeWidth !== null && arg.scopeWidth !== "") {
      width = parseFloat(arg.scopeWidth);
    }
    if (!isNaN(width) && width > 0) {
      if (!containerWidth)
        containerWidth = getContainerWidth(arg.container);
      if (!isMobileLayout(arg, containerWidth)) {
        width = Math.min(width, containerWidth - pluginChromeWidth(arg));
      }
      arg.scopeWidth = Math.max(140, Math.round(width));
    }
    if (typeof arg.scopeHeight === "string" && arg.scopeHeight.indexOf("%") > -1) {
      height = arg.scopeWidth * (parseFloat(arg.scopeHeight) || 0) / 100;
    } else if (arg.scopeHeight !== void 0 && arg.scopeHeight !== null && arg.scopeHeight !== "") {
      height = parseFloat(arg.scopeHeight);
    }
    if (!isNaN(height) && height > 0) {
      arg.scopeHeight = Math.round(height);
    }
  }
  function fitViewport(arg) {
    var containerWidth = getContainerWidth(arg.container), maxWidth, ratio, i;
    if (!isMobileLayout(arg, containerWidth))
      return false;
    maxWidth = Math.max(140, containerWidth - (effectsVisible(arg) ? MOBILE_EFFECTS_WIDTH : 0));
    if (arg.mobileScopeWidth > 0 && maxWidth > arg.mobileScopeWidth) {
      maxWidth = arg.mobileScopeWidth;
    }
    maxWidth = Math.round(maxWidth);
    if (maxWidth !== arg.scopeWidth) {
      ratio = arg.scopeHeight / arg.scopeWidth;
      arg.scopeWidth = maxWidth;
      arg.scopeHeight = Math.max(1, Math.round(maxWidth * ratio));
    }
    if (Object.prototype.toString.call(arg.preview) === "[object Array]") {
      arg.preview = arg.preview.slice(0);
      for (i = 0; i < arg.preview.length; i++) {
        if (arg.preview[i] > arg.scopeWidth - 20) {
          arg.preview[i] = arg.scopeWidth - 20;
        }
      }
    }
    return true;
  }
  window2.ShearPhoto = function() {
    this.transform = this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = false;
    this.pinchActive = false;
    this.pinchState = false;
    this.DivDownEVe = {};
    this._events = {};
    this.uid = ++shearPhotoUID;
    this.idPrefix = "shearphoto" + this.uid + "_" + Math.random().toString(36).slice(2, 7) + "_";
    this.transformFun();
    this.selectionempty = function() {
      window2.getSelection().removeAllRanges();
    };
    this.MyAjax = new window2.ShearPhoto.MyAjax();
    this.HTML5 = shearClone(window2.ShearPhoto.prototype.HTML5);
    this.HTML5.canvas = false;
    this.HTML5.Images = false;
    this.HTML5.ImagesType = "image/jpeg";
    this.HTML5.HTML5MAX = false;
    this.HTML5.lock = false;
    this.HTML5.PhotoHTML5True = false;
    this.HTML5.BOLBID = false;
    this.HTML5.Aclick = false;
    this.HTML5.artwork = false;
    this.HTML5.effectCache = {};
    this.preview = shearClone(window2.ShearPhoto.prototype.preview);
    this.preview.isW = [];
    this.preview.isH = [];
    this.preview.dom = false;
    this.preview.domWidth = 0;
    this.preview.domimg = false;
    this.preview.WH = [];
    this.preview.parentNodes = false;
    this.preview.arg = false;
    this.preview.EffTrue = false;
  };
  window2.ShearPhoto.defaults = {
    relativeUrl: "",
    traverse: true,
    translate3d: false,
    mobile: true,
    mobileBreakpoint: 760,
    mobileScopeWidth: 500,
    mobileEffectsHeight: 500,
    mobilePreview: false,
    HTML5MAX: 800,
    HTML5Quality: 1,
    HTML5FilesSize: 50,
    HTML5Effects: true,
    selectImage: true,
    camera: true,
    HTML5ZIP: [800, 1],
    preview: [150],
    scopeWidth: 500,
    scopeHeight: 500,
    proportional: [1, 130, 130],
    Min: 50,
    Max: 500,
    backgroundColor: "#000",
    backgroundOpacity: 0.6,
    Border: 0,
    BorderStyle: "solid",
    BorderColor: "#09F",
    album: false,
    uploadUrl: "",
    extraParams: false,
    beforeSubmit: false,
    complete: false
  };
  window2.ShearPhoto.prototype = {
    transformFun: function() {
      var Imgstyle = document.body.style, arr = new Array("MsTransform", "MozTransform", "WebkitTransform", "msTransform", "OTransform", "transform");
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] in Imgstyle) {
          this.transform = arr[i];
          break;
        }
      }
    },
    HTML5: {
      Reg: new RegExp("translate3d\\((.*?)\\)", "i"),
      HTML5LT: function(Transform) {
        if (Transform) {
          this.getLT = function(dom) {
            var domstyleTransform = this.Reg.exec(dom.style[Transform]);
            if (domstyleTransform) {
              return domstyleTransform[1].split(",", 2);
            } else {
              return [0, 0];
            }
          };
          this.setLT = function(dom, L, T) {
            var domstyle = dom.style, RegTrue = true, domstyleTransform = domstyle[Transform], txt = "translate3d(" + L + "," + T + ",0)", str = domstyleTransform.replace(this.Reg, function(a) {
              RegTrue = false;
              return txt;
            });
            domstyle[Transform] = RegTrue ? domstyleTransform + " " + txt : str;
          };
          this.setL = function(dom, L) {
            var domstyle = dom.style, RegTrue = true, domstyleTransform = domstyle[Transform], str = domstyleTransform.replace(this.Reg, function(a, b) {
              RegTrue = false;
              var T = b.split(",", 2)[1];
              return "translate3d(" + L + "," + T + ",0)";
            });
            domstyle[Transform] = RegTrue ? domstyleTransform + " translate3d(" + L + ",0,0)" : str;
          };
          this.setT = function(dom, T) {
            var domstyle = dom.style, RegTrue = true, domstyleTransform = domstyle[Transform], str = domstyleTransform.replace(this.Reg, function(a, b) {
              RegTrue = false;
              var L = b.split(",", 2)[0];
              return "translate3d(" + L + "," + T + ",0)";
            });
            domstyle[Transform] = RegTrue ? domstyleTransform + " translate3d(0," + T + ",0)" : str;
          };
        } else {
          this.getLT = function(dom) {
            var domstyle = dom.style;
            return [domstyle.left || 0, domstyle.top || 0];
          };
          this.setLT = function(dom, L, T) {
            var domstyle = dom.style;
            domstyle.left = L, domstyle.top = T;
          };
          this.setL = function(dom, L) {
            dom.style.left = L;
          };
          this.setT = function(dom, T) {
            dom.style.top = T;
          };
        }
      },
      URL: window2.URL || window2.webkitURL || window2.mozURL || window2.msURL || false,
      canvas: false,
      Images: false,
      ImagesType: "image/jpeg",
      HTML5MAX: false,
      HandleRotation: function(this_2, MyR, SendArry, newcanvas, ctx, p, W, H) {
        var ImgH = this_2.ImgOHeight, ImgW = this_2.ImgOWidth, ImgRW, ImgRH, ImgslateX, ImgslateY, imgData, arrIMGWH = [Math.ceil(ImgW * p), Math.ceil(ImgH * p)];
        switch (MyR) {
          case 90:
            ImgRW = arrIMGWH[1];
            ImgRH = arrIMGWH[0];
            ImgslateX = 0;
            ImgslateY = ImgRH;
            break;
          case 180:
            ImgRW = arrIMGWH[0];
            ImgRH = arrIMGWH[1];
            ImgslateX = ImgRW;
            ImgslateY = ImgRH;
            break;
          case 270:
            ImgRW = arrIMGWH[1];
            ImgRH = arrIMGWH[0];
            ImgslateX = ImgRW;
            ImgslateY = 0;
            break;
        }
        newcanvas.width = ImgRW;
        newcanvas.height = ImgRH;
        ctx.translate(ImgslateX, ImgslateY);
        ctx.rotate((360 - MyR) * Math.PI / 180);
        ctx.drawImage(this_2.arg.ImgMain, 0, 0, ImgW, ImgH, 0, 0, arrIMGWH[0], arrIMGWH[1]);
        imgData = ctx.getImageData(0, 0, ImgRW, ImgRH);
        ctx.clearRect(0, 0, arrIMGWH[0], arrIMGWH[1]);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, arrIMGWH[0], arrIMGWH[1]);
        newcanvas.width = SendArry.IW = W;
        newcanvas.height = SendArry.IH = H;
        ctx.putImageData(imgData, -SendArry.X * p, -SendArry.Y * p);
        imgData = null;
      },
      zipImg: function(DataUrl, maxs, type, functions) {
        var Image64 = new Image(), this_2 = this;
        Image64.onload = function() {
          var newcanvas = document.createElement("canvas");
          newcanvas.style.display = "none";
          var bodys = document.body;
          bodys.appendChild(newcanvas);
          var ctx = newcanvas.getContext("2d"), width = this.width, height = this.height;
          if (maxs) {
            var P = width / height;
            if (width > maxs[0]) {
              width = maxs[0];
              height = Math.round(maxs[0] / P);
            }
            if (height > maxs[0]) {
              height = maxs[0];
              width = Math.round(maxs[0] * P);
              if (width > maxs[0]) {
                width = maxs[0];
                height = Math.round(maxs[0] / P);
              }
            }
          }
          newcanvas.width = width;
          newcanvas.height = height;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(Image64, 0, 0, this.width, this.height, 0, 0, width, height);
          var DATA64 = newcanvas.toDataURL(type, maxs ? maxs[1] : 0.85);
          if (this_2.URL) {
            this_2.BOLBID && this_2.URL.revokeObjectURL(this_2.BOLBID);
            this_2.BOLBID = this_2.URL.createObjectURL(this_2.FormBlob(DATA64));
            typeof functions === "function" && functions(this_2.BOLBID);
          } else {
            typeof functions === "function" && functions(DATA64);
          }
          ctx.clearRect(0, 0, width, height);
          bodys.removeChild(newcanvas);
          DATA64 = null;
          Image64 = null;
        };
        Image64.src = DataUrl;
        DataUrl = null;
      },
      CtxDrawImage: function(ctx, SendArry, newcanvas, this_2) {
        var MyR = SendArry.R, arg = this_2.arg;
        if (this.HTML5MAX) {
          var W = SendArry.IW, WW = W, H = SendArry.IH, p = W / H;
          W > this.HTML5MAX ? (W = this.HTML5MAX, H = Math.round(W / p), H > this.HTML5MAX && (H = this.HTML5MAX, W = Math.round(H * p))) : H > this.HTML5MAX && (H = this.HTML5MAX, W = Math.round(H * p), W > this.HTML5MAX && (W = this.HTML5MAX, H = Math.round(W / p)));
          p = W / WW;
          if (MyR === 0) {
            var twx = this_2.ImgOWidth - SendArry.X, twy = this_2.ImgOHeight - SendArry.Y, IMGWx = twx * p, IMGHy = twy * p;
            newcanvas.width = SendArry.IW = W;
            newcanvas.height = SendArry.IH = H;
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, IMGWx, IMGHy);
            ctx.drawImage(arg.ImgMain, SendArry.X, SendArry.Y, twx, twy, 0, 0, IMGWx, IMGHy);
          } else {
            this.HandleRotation(this_2, MyR, SendArry, newcanvas, ctx, p, W, H);
          }
        } else {
          if (MyR === 0) {
            newcanvas.width = SendArry.IW;
            newcanvas.height = SendArry.IH;
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, SendArry.IW, SendArry.IH);
            ctx.drawImage(arg.ImgMain, -SendArry.X, -SendArry.Y);
          } else {
            this.HandleRotation(this_2, MyR, SendArry, newcanvas, ctx, 1, SendArry.IW, SendArry.IH);
          }
        }
      },
      lock: false,
      PhotoHTML5True: false,
      SetSrc: function(newsrc, ImgMain, ImgDom, domimg) {
        ImgMain.src = ImgDom.src = newsrc;
        for (var i = 0; i < domimg[1]; i++) {
          domimg[0][i].src = newsrc;
        }
        newsrc = null;
      },
      BOLBID: false,
      Aclick: false,
      artwork: false,
      EffectsReturn: function() {
        this.Aclick && (this.Aclick.className = "");
        this.Aclick = this.artwork;
        this.artwork && (this.artwork.className = "Aclick");
      },
      Effects: function(StrEvent, HTML5) {
        var ImgMain = this.arg.ImgMain, ImgDom = this.arg.ImgDom, preview = this.preview, this_2 = this;
        return function() {
          if (HTML5.lock)
            return;
          if (HTML5.Aclick === this) {
            this_2.pointhandle(1500, 1, "\u5DF2\u7ECF\u662F" + StrEvent + "\u6548\u679C", 2, "#307ff6", "#fff");
            return;
          }
          var effectNode = this, cache = HTML5.effectCache || (HTML5.effectCache = {}), cached = cache[StrEvent];
          HTML5.lock = true;
          HTML5.Aclick && (HTML5.Aclick.className = "");
          HTML5.Aclick = effectNode;
          effectNode.className = "Aclick";
          function apply(result) {
            var domimg = preview.domimg, url = result, isBlob = result && typeof result !== "string";
            if (HTML5.URL) {
              HTML5.BOLBID && HTML5.URL.revokeObjectURL(HTML5.BOLBID);
              HTML5.BOLBID = HTML5.URL.createObjectURL(isBlob ? result : HTML5.FormBlob(result));
              url = HTML5.BOLBID;
            } else if (isBlob) {
              HTML5.lock = false;
              this_2.pointhandle(3e3, 1, "\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u8BE5\u7279\u6548", 2, "#f00", "#fff");
              return;
            }
            HTML5.SetSrc(url, ImgMain, ImgDom, domimg);
            this_2.runImgUrl = [url, true, true];
            this_2.pointhandle(1500, 1, StrEvent + "\u6548\u679C\u5DF2\u5E94\u7528", 1, "#307ff6", "#fff");
            HTML5.PhotoHTML5True = true;
            HTML5.lock = false;
          }
          if (cached) {
            apply(cached);
            return;
          }
          var sourceImage = HTML5.Images;
          this_2.pointhandle(0, 1, "\u6B63\u5728\u5E94\u7528" + StrEvent + "\u6548\u679C\u2026", 2, "#fbeb61", "#3a414c", function() {
            var worker = window2.ShearPhoto.effectWorker, workerTask = false, task = null, fail = function() {
              HTML5.lock = false;
              this_2.pointhandle(3e3, 1, "\u7279\u6548\u52A0\u8F7D\u5931\u8D25", 2, "#f00", "#fff");
            }, fallback = function() {
              var loader, ready, main = function() {
                if (HTML5.Images !== sourceImage) {
                  HTML5.lock = false;
                  return;
                }
                var AP = window2.ShearPhoto.psLib(sourceImage), DATA64 = StrEvent === "\u539F\u56FE" ? AP.save(false, HTML5.ImagesType) : AP.ps(StrEvent).save(false, HTML5.ImagesType);
                cache[StrEvent] = DATA64;
                apply(DATA64);
                DATA64 = null;
              };
              if (typeof Promise !== "function") {
                main();
                return null;
              }
              loader = window2.ShearPhoto.loadEffects;
              ready = loader ? loader(this_2.arg.relativeUrl) : null;
              return Promise.resolve(ready).then(function() {
                return new Promise(function(resolve) {
                  setTimeout(resolve, 16);
                });
              }).then(main);
            };
            if (worker && worker.supported()) {
              try {
                workerTask = worker.apply(sourceImage, StrEvent, HTML5.ImagesType, 0.9, this_2.arg.relativeUrl);
              } catch (error) {
                workerTask = false;
              }
            }
            if (workerTask) {
              workerTask.then(function(blob) {
                if (HTML5.Images !== sourceImage) {
                  HTML5.lock = false;
                  return;
                }
                cache[StrEvent] = blob;
                apply(blob);
              }, fallback).then(null, fail);
            } else {
              try {
                task = fallback();
                if (task && typeof task.then === "function")
                  task.then(null, fail);
              } catch (error) {
                fail();
              }
            }
          });
        };
      },
      BlobRegExp: new RegExp("^data:.*base64,"),
      FormBlob: function(dataURI) {
        var byteString, splits = false, splits1 = dataURI.replace(this.BlobRegExp, function() {
          splits = true;
          return "";
        });
        if (splits)
          byteString = atob(splits1);
        else
          byteString = unescape(splits1);
        var byteStringlength = byteString.length, ia = new Uint8Array(byteStringlength);
        for (var i = 0; i < byteStringlength; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        return new Blob([ia], {
          type: this.ImagesType
        });
      },
      IfHTML5: function(transform, H5True, HTML5MAX) {
        try {
          new Blob(["1"], {
            type: "text/plain"
          });
        } catch (e) {
          H5True = false;
        }
        transform && H5True && (this.canvas = true, this.HTML5MAX = HTML5MAX);
      },
      CanvasBlob: function(SendArry, this_2) {
        var newcanvas = document.createElement("canvas"), bodys = document.body, ctx, blob;
        newcanvas.style.display = "none";
        bodys.appendChild(newcanvas);
        ctx = newcanvas.getContext("2d");
        this.CtxDrawImage(ctx, SendArry, newcanvas, this_2);
        blob = this.FormBlob(newcanvas.toDataURL(this.ImagesType, this_2.arg.HTML5Quality));
        ctx.clearRect(0, 0, SendArry.IW, SendArry.IH);
        bodys.removeChild(newcanvas);
        return blob;
      },
      CanvasImg: function(SendArry, postArgs, this_2, blob) {
        var builtin = {
          ShearPhotoIW: 1,
          ShearPhotoIH: 1,
          ShearPhotoFW: 1,
          ShearPhotoFH: 1,
          ShearPhotoP: 1,
          UpFile: 1
        }, isObject = Object.prototype.toString.call(postArgs) === "[object Object]", key;
        blob || (blob = this.CanvasBlob(SendArry, this_2));
        var readerForm = new FormData();
        readerForm.append("ShearPhotoIW", SendArry.IW);
        readerForm.append("ShearPhotoIH", SendArry.IH);
        readerForm.append("ShearPhotoFW", SendArry.FW);
        readerForm.append("ShearPhotoFH", SendArry.FH);
        readerForm.append("ShearPhotoP", SendArry.P);
        if (isObject) {
          for (key in postArgs) {
            if (Object.prototype.hasOwnProperty.call(postArgs, key) && !builtin[key]) {
              readerForm.append(key, postArgs[key]);
            }
          }
        }
        readerForm.append("UpFile", blob);
        return readerForm;
      }
    },
    _ieexchange_: function() {
      var this_2 = this;
      function e(a, b) {
        var exchange = new Array(this_2[a], this_2[b]);
        this_2[a] = exchange[1];
        this_2[b] = exchange[0];
      }
      e("ImgWidth", "ImgHeight");
    },
    SetRote: {
      ROReg: new RegExp("rotate\\((.*?)\\)", "i"),
      SLReg: new RegExp("translate\\((.*?)\\)", "i"),
      run: function(DOM, Transform, RO, SL) {
        var domstyle = DOM.style, RegTrue = true, domstyleTransform = domstyle[Transform], ROstr = domstyleTransform.replace(this.ROReg, function() {
          RegTrue = false;
          return RO;
        }), txt = RegTrue ? domstyleTransform + " " + RO : ROstr, RegTrue = true, SLstr = txt.replace(this.SLReg, function() {
          RegTrue = false;
          return SL;
        }), txt = RegTrue ? txt + " " + SL : SLstr;
        return txt;
      },
      runSL: function(DOM, Transform, SL) {
        var domstyle = DOM.style, RegTrue = true, domstyleTransform = domstyle[Transform], SLstr = domstyleTransform.replace(this.SLReg, function() {
          RegTrue = false;
          return SL;
        });
        return RegTrue ? domstyleTransform + " " + SL : SLstr;
      }
    },
    _exchange_: function() {
      var this_2 = this;
      this._ieexchange_();
      var IfRotate = this.rotate;
      if (IfRotate === 90 || IfRotate === 270) {
        var consts = {
          90: -1,
          270: 1
        }[IfRotate];
        this.ImgRotateFun = function(W, H) {
          var ImgRotateLT = consts * Math.round((H - W) * 0.5) + "px", arg = this.arg, str = "translate(" + ImgRotateLT + "," + ImgRotateLT + ")";
          arg.ImgMain.style[this_2.transform] = this_2.SetRote.runSL(arg.ImgMain, this_2.transform, str);
          arg.ImgDom.style[this_2.transform] = this_2.SetRote.runSL(arg.ImgDom, this_2.transform, str);
          return [H, W];
        };
        return function(ImgMain, ImgDom, rotate) {
          var slate = consts * Math.round((this_2.ImgWidth - this_2.ImgHeight) * 0.5), str = "translate(" + slate + "px," + slate + "px)";
          ImgMain.style[this_2.transform] = this_2.SetRote.run(ImgMain, this_2.transform, rotate, str);
          ImgDom.style[this_2.transform] = this_2.SetRote.run(ImgDom, this_2.transform, rotate, str);
          return slate;
        };
      } else {
        this.preview.WH = [this_2.ImgWidth, this_2.ImgHeight];
        this.ImgRotateFun = function(W, H) {
          return [W, H];
        };
        return function(ImgMain, ImgDom, rotate) {
          ImgMain.style[this_2.transform] = this_2.SetRote.run(ImgMain, this_2.transform, rotate, "translate(0,0)");
          ImgDom.style[this_2.transform] = this_2.SetRote.run(ImgDom, this_2.transform, rotate, "translate(0,0)");
          return 0;
        };
      }
    },
    preview: {
      isW: new Array(),
      isH: new Array(),
      run: function(arg, thisMain) {
        var _this = this;
        if (Object.prototype.toString.call(arg.preview) === "[object Array]") {
          var leng = arg.preview.length, EmptyFun = function() {
          }, srcDefault = arg.relativeUrl + "images/default.gif";
          if (leng > 0) {
            var previewDom = document.createElement("div");
            previewDom.className = "sp-preview";
            previewDom.style.display = "none";
            previewDom.style.marginLeft = "8px";
            arg.scope.parentNode.insertBefore(previewDom, arg.scope.nextSibling);
            var HTML = "", proportionFun = EmptyFun, p = false;
            arg.proportional[0] ? p = arg.proportional[0] : proportionFun = function(d, w, i2, pro2) {
              d[1][i2].style.height = Math.round(w[i2] / pro2[0] * pro2[1]) + "px";
            };
            var margin_right = 10, borderW = 5, MBall = margin_right + borderW * 2;
            for (var i = 0; i < leng; i++) {
              this.domWidth += arg.preview[i] + MBall;
              HTML += '<a href="javascript:;" style="width:' + arg.preview[i] + "px;height:" + (p ? Math.round(arg.preview[i] / p) + "px;" : "auto;") + "margin-right:" + margin_right + "px;background-color: #F5F5F5;border: " + borderW + 'px solid #F5F5F5;"><img src="' + srcDefault + '"/></a>';
            }
            this.dom = previewDom;
            this.dom.innerHTML = HTML;
            this.dom.parentNode.style.width = arg.scopeWidth + 2 + "px";
            var domimg = [this.dom.getElementsByTagName("img"), this.dom.getElementsByTagName("a")], imgUrlFun = function(d, u) {
              d.src = u;
            }, imgWHFun = function(d, WH, pro2, i2) {
              var W = Math.round(WH[0] * pro2), H = Math.round(WH[1] * pro2), True = false;
              _this.isW[i2] === W || (d.style.width = W + "px", _this.isW[i2] = W, True = true);
              _this.isH[i2] === H || (d.style.height = H + "px", _this.isH[i2] = H, True = true);
              if (True && thisMain.rotate > 10 && thisMain.rotate !== 180) {
                var mylt = (_this.isW[i2] - _this.isH[i2]) / (thisMain.rotate === 270 ? -2 : 2) + "px";
                d.style[thisMain.transform] = thisMain.SetRote.runSL(d, thisMain.transform, "translate(" + mylt + "," + mylt + ")");
              }
            }, RFun = function(d, styleR, R, pro2) {
              if (thisMain.transform) {
                var SL = R[1] * pro2 + "px";
                d.style[styleR] = thisMain.SetRote.run(d, styleR, R[0], "translate(" + SL + "," + SL + ")");
              } else {
                d.style[styleR] = R;
              }
            }, funone, funtwo, funthree, domimgA = domimg[0], pro, leftBorder, topBorder, domimgi;
            this.domimg = [domimg[0], leng], this.close_ = function() {
              for (var i2 = 0; i2 < leng; i2++) {
                domimgi = domimgA[i2];
                domimgi.src = srcDefault;
                domimgi.style.cssText = "";
              }
              this.dom.style.display = "none";
              arg.Effects && (arg.Effects.style.display = "none");
              arg._spInstance && arg._spInstance.syncEffectsLayout();
              this.dom.parentNode.style.width = arg.scopeWidth + 2 + "px";
              this.dom.parentNode.parentNode.style.width = arg.scopeWidth + 2 + "px";
            };
            this.SetPreview = function(p2) {
              if (p2) {
                for (var i2 = 0; i2 < leng; i2++)
                  domimg[1][i2].style.height = Math.round(arg.preview[i2] / p2) + "px";
                proportionFun = EmptyFun;
              } else
                proportionFun = function(d, w, i3, pro2) {
                  d[1][i3].style.height = Math.round(w[i3] / pro2[0] * pro2[1]) + "px";
                };
            };
            this.handle = function(argarr, True, TrueHTML5, args) {
              True && this.open_(args || arg, TrueHTML5);
              var left = argarr.left, top = argarr.top, formAllW = argarr.formAllW, imgUrl = argarr.imgUrl, TF = argarr.TF, styleR = argarr.styleR, R = argarr.R, formAllH = argarr.formAllH, HTML3D = argarr.HTML3D;
              typeof imgUrl === "boolean" ? funone = EmptyFun : funone = imgUrlFun;
              TF ? funtwo = imgWHFun : funtwo = EmptyFun;
              typeof R === "boolean" ? funthree = EmptyFun : funthree = RFun;
              typeof left === "boolean" ? left = EmptyFun : (leftBorder = left + arg.Border, topBorder = top + arg.Border, left = function(pro2) {
                HTML3D.setLT(domimgi, Math.round(leftBorder * pro2) + "px", Math.round(topBorder * pro2) + "px");
              });
              for (var i2 = 0; i2 < leng; i2++) {
                domimgi = domimgA[i2];
                pro = arg.preview[i2] / formAllW;
                left(pro);
                proportionFun(domimg, arg.preview, i2, [formAllW, formAllH]);
                funone(domimgi, imgUrl);
                funtwo(domimgi, this.WH, pro, i2);
                funthree(domimgi, styleR, R, pro);
              }
            };
          }
        }
      },
      dom: false,
      domWidth: 0,
      domimg: false,
      WH: new Array(2),
      parentNodes: false,
      SetPreview: function() {
      },
      EffTrue: false,
      handle: function(argarr, True, arg) {
        True && this.open_(arg);
      },
      close_: function() {
        if (this.arg && this.arg.Effects)
          this.arg.Effects.style.display = "none";
        if (this.arg && this.arg._spInstance)
          this.arg._spInstance.syncEffectsLayout();
        if (this.dom && this.arg) {
          this.dom.parentNode.style.width = this.arg.scopeWidth + 2 + "px";
          this.dom.parentNode.parentNode.style.width = this.arg.scopeWidth + 2 + "px";
        } else if (this.parentNodes && this.arg) {
          this.parentNodes.style.width = this.arg.scopeWidth + 2 + "px";
        }
        if (this.arg && this.arg.Shearbar) {
          this.arg.Shearbar.style.width = this.arg.scopeWidth + 2 + "px";
        }
      },
      open_: function(arg) {
        var efffwidth = 0, primary, root, parentWidth;
        this.arg = arg;
        if (this.EffTrue) {
          arg.Effects.style.display = "block";
          arg.Effects.scrollTop = 0;
          arg.Effects.style.height = arg.scopeHeight + "px";
          efffwidth = arg.Effects.offsetWidth;
        } else {
          arg.Effects && (arg.Effects.parentNode.removeChild(arg.Effects), arg.Effects = false);
        }
        if (this.dom) {
          this.dom.style.display = "block";
          primary = this.dom.parentNode;
          root = primary.parentNode;
          parentWidth = arg.scopeWidth + this.domWidth + 10;
          primary.style.width = parentWidth + "px";
          root.style.width = parentWidth + efffwidth + 2 + "px";
          this.parentNodes = root;
        } else if (arg.Effects) {
          arg.Effects.parentNode.style.width = arg.scopeWidth + this.domWidth + efffwidth + 2 + "px";
        }
        if (arg.Shearbar) {
          arg.Shearbar.style.width = efffwidth + arg.scopeWidth + 2 + "px";
        }
        arg._spInstance && arg._spInstance.syncEffectsLayout();
      }
    },
    Rotate: function(arg) {
      var rotate;
      this.saveL = this.formLeft + this.relatL;
      this.saveT = this.formTop + this.relatT;
      if (this.transform) {
        arg === "left" ? this.rotate -= 90 : this.rotate += 90;
        this.rotate = {
          "-90": 270,
          0: 0,
          "-270": 90,
          360: 0,
          180: 180,
          90: 90,
          270: 270,
          "-360": 0,
          "-180": 180
        }[this.rotate] || 0;
        rotate = "rotate(" + this.rotate + "deg)";
        var fun = this._exchange_();
        this.setinitial(this.arg, true);
        var SL = fun(this.arg.ImgMain, this.arg.ImgDom, rotate);
        this.preview.handle({
          left: this.ImgDomL,
          top: this.ImgDomT,
          formAllW: this.formAllW,
          formAllH: this.formAllH,
          imgUrl: false,
          styleR: this.transform,
          R: [rotate, SL],
          HTML3D: this.HTML5
        });
      }
    },
    pointhandle: function(residencetime, speed, txt, Position, backgroundColor, color, functions) {
      var point = this.arg.scope.children[0];
      point.className === "point" && this.arg.scope.removeChild(point);
      if (residencetime === -1)
        return;
      point = document.createElement("div");
      point.className = "point";
      this.arg.scope.insertBefore(point, this.arg.scope.childNodes[0]);
      var this_2 = this, num = -35, HTML53D = this.HTML5;
      function show(begin, end, speed2, cmd) {
        begin += cmd;
        if (begin > end && 0 < cmd) {
          HTML53D.setT(point, end + "px");
          if (residencetime) {
            setTimeout(function() {
              show(end, num, speed2, -1);
            }, residencetime);
          } else {
            typeof functions === "function" && functions();
          }
          return;
        } else {
          if (end > begin && 0 > cmd) {
            try {
              this_2.arg.scope.removeChild(point);
            } catch (e) {
            }
            return;
          }
        }
        HTML53D.setT(point, begin + "px");
        setTimeout(function() {
          show(begin, end, speed2, cmd);
        }, speed2);
      }
      point.style.color = color;
      point.style.backgroundColor = backgroundColor;
      point.innerHTML = "<i></i>" + txt;
      var pointI = point.getElementsByTagName("i")[0];
      switch (Position) {
        case 0:
          pointI.style.backgroundPosition = "-16px 0";
          break;
        case 1:
          pointI.style.backgroundPosition = "0 0";
          break;
        case 2:
          pointI.style.backgroundPosition = "-31px 0";
          break;
      }
      show(num, 0, speed, 1);
    },
    setinitial: function(arg, TF) {
      var cl = 0, ct = 0, TrueTraverse = !arg.traverse, HTML53D = this.HTML5, RL, BL, RT, BT;
      if (this.BoxW > this.ImgWidth) {
        this.relatW = this.ImgWidth;
        arg.relat.style.width = this.ImgWidth + "px";
        var BiW = Math.round((this.BoxW - this.ImgWidth) * 0.5);
        RL = (this.relatL = BiW) + "px";
        BL = -BiW + "px";
      } else {
        arg.relat.style.width = this.BoxW + "px";
        this.relatW = this.BoxW;
        RL = BL = this.relatL = 0;
        TrueTraverse && (cl = (this.BoxW - this.ImgWidth) * 0.5);
      }
      if (this.BoxH > this.ImgHeight) {
        this.relatH = this.ImgHeight;
        arg.relat.style.height = this.ImgHeight + "px";
        var BiH = Math.round((this.BoxH - this.ImgHeight) * 0.5);
        this.relatT = BiH;
        RT = BiH + "px";
        BT = -BiH + "px";
      } else {
        this.relatH = this.BoxH;
        arg.relat.style.height = this.BoxH + "px";
        RT = BT = this.relatT = 0;
        TrueTraverse && (ct = (this.BoxH - this.ImgHeight) * 0.5);
      }
      HTML53D.setLT(arg.relat, RL, RT);
      HTML53D.setLT(arg.black, BL, BT);
      this.AmendOffset();
      this.MovePhoto(TF, cl, ct, TrueTraverse);
    },
    MovePhoto: function(TF, cl, ct, True) {
      var arg = this.arg, ImgDom = arg.ImgDom, ImgMain = arg.ImgMain, also, scale, ImgMainL, ImgMainT, ImgDomL, ImgDomT, previewArg, HTML3D = this.HTML5;
      if (arg.traverse && this.BoxW < this.ImgWidth) {
        var MinusImgWBoxW = this.ImgWidth - this.BoxW;
        also = this.BoxW - this.formAllW;
        scale = also && MinusImgWBoxW / also;
        var L = Math.round(-this.formLeft * scale);
        ImgMainL = L;
        ImgDomL = L - this.formLeft - this.Border;
      } else {
        ImgMainL = cl = arg.traverse ? 0 : True ? cl : this.ImgMainL;
        ImgDomL = cl - this.formLeft - this.Border;
      }
      if (arg.traverse && this.BoxH < this.ImgHeight) {
        var MinusImgHBoxH = this.ImgHeight - this.BoxH;
        also = this.BoxH - this.formAllH;
        scale = also && MinusImgHBoxH / also;
        var T = Math.round(-this.formTop * scale);
        ImgMainT = T;
        ImgDomT = T - this.formTop - this.Border;
      } else {
        ImgMainT = ct = arg.traverse ? 0 : True ? ct : this.ImgMainT;
        ImgDomT = ct - this.formTop - this.Border;
      }
      this.ImgMainT = ImgMainT, this.ImgMainL = ImgMainL;
      this.ImgDomL = ImgDomL, this.ImgDomT = ImgDomT;
      HTML3D.setLT(ImgMain, ImgMainL + "px", ImgMainT + "px");
      HTML3D.setLT(ImgDom, ImgDomL + "px", ImgDomT + "px");
      previewArg = this._previewArg || (this._previewArg = {});
      previewArg.left = ImgDomL;
      previewArg.top = ImgDomT;
      previewArg.formAllW = this.formAllW;
      previewArg.formAllH = this.formAllH;
      previewArg.imgUrl = false;
      previewArg.TF = TF;
      previewArg.styleR = false;
      previewArg.R = false;
      previewArg.HTML3D = HTML3D;
      this.preview.handle(previewArg);
    },
    AmendOffset: function() {
      var HTML53D = this.HTML5, LT3D;
      if (this.saveL) {
        this.formLeft = this.saveL - this.relatL;
        this.formTop = this.saveT - this.relatT;
      } else {
        LT3D = HTML53D.getLT(this.formParent);
        typeof this.formLeft === "boolean" && (this.formLeft = parseFloat(LT3D[0]));
        typeof this.formTop === "boolean" && (this.formTop = parseFloat(LT3D[1]));
        this.formLeft -= this.relatL;
        this.formTop -= this.relatT;
      }
      this.formLeft < 0 && (this.formLeft = 0, this.saveL = this.relatL);
      this.formTop < 0 && (this.formTop = 0, this.saveT = this.relatT);
      var formWL = this.formLeft + this.formAllW, formHT = this.formTop + this.formAllH;
      if (formWL > this.relatW) {
        var FrL = formWL - this.relatW;
        if (FrL > this.formLeft) {
          this.formW = this.formW - (FrL - this.formLeft);
          this.formLeft = 0;
          this.saveL = this.relatL;
          this.formAllW = this.formW + this.Mdouble;
        } else {
          this.formLeft -= FrL;
          this.saveL = this.formLeft + this.relatL;
        }
      }
      if (formHT > this.relatH) {
        var FrT = formHT - this.relatH;
        if (FrT > this.formTop) {
          this.formH = this.formH - (FrT - this.formTop);
          this.formTop = 0;
          this.saveT = this.relatT;
          this.formAllH = this.formH + this.Mdouble;
        } else {
          this.formTop -= FrT;
          this.saveT = this.formTop + this.relatT;
        }
      }
      HTML53D.setLT(this.formParent, this.formLeft + "px", this.formTop + "px");
      if (this.arg.proportional[0]) {
        var H = Math.round(this.formAllW / this.arg.proportional[0]);
        if (H > this.formAllH) {
          this.formAllW = Math.round(this.formAllH * this.arg.proportional[0]);
          this.formW = this.formAllW - this.Mdouble;
        } else {
          this.formAllH = H;
          this.formH = H - this.Mdouble;
        }
      }
      this.arg.form.style.width = this.formW + "px", this.arg.form.style.height = this.formH + "px";
    },
    MaxMinLimit: function(this_2) {
      this_2.ImgWidth = this_2.ImgOWidth = this.width;
      this_2.ImgHeight = this_2.ImgOHeight = this.height;
      if (typeof this_2.arg.Max === "number") {
        this_2.ImgWidth > this_2.arg.Max && (this_2.ImgWidth = this_2.arg.Max, this_2.ImgHeight = Math.round(this_2.ImgWidth / this_2.ImgScales));
        this_2.ImgHeight > this_2.arg.Max && (this_2.ImgHeight = this_2.arg.Max, this_2.ImgWidth = Math.round(this_2.ImgHeight * this_2.ImgScales));
      }
      var MH, MW;
      if (this_2.arg.proportional[0]) {
        MH = this_2.Min;
        MW = Math.round(MH * this_2.arg.proportional[0]);
        if (MW < this_2.Min) {
          MW = this_2.Min;
          MH = Math.round(MW / this_2.arg.proportional[0]);
        }
      } else {
        MW = MH = this_2.Min;
      }
      this_2.ImgWidth < MW && (this_2.ImgWidth = MW, this_2.ImgHeight = Math.round(this_2.ImgWidth / this_2.ImgScales));
      this_2.ImgHeight < MH && (this_2.ImgHeight = MH, this_2.ImgWidth = Math.round(this_2.ImgHeight * this_2.ImgScales));
      this_2.artworkW = this_2.ImgWidth, this_2.artworkH = this_2.ImgHeight;
    },
    SetProportional: function(pro) {
      if (pro != this.arg.proportional[0]) {
        this.arg.proportional[0] = pro;
        if (!this.runImgUrl) {
          return;
        }
        var Type = this.HTML5.ImagesType, this_2 = this, runImgUrl = this.runImgUrl;
        this.preview.close_();
        this.pointhandle(0, 1, "\u6B63\u5728\u66F4\u6362\u622A\u6846\u6BD4\u4F8B......", 2, "#fbeb61", "#3a414c", function() {
          this_2.again();
          this_2.run.apply(this_2, runImgUrl);
          this_2.HTML5.ImagesType = Type;
          this_2.preview.SetPreview(pro);
        });
      }
    },
    run: function(ImgUrl, Trues, SetPro) {
      this.runImgUrl = [ImgUrl, Trues, true];
      var this_2 = this, arg = this.arg, relatImgUrl = Trues ? ImgUrl : resolveUrl(arg.relativeUrl, ImgUrl), image = new Image();
      SetPro || (this.HTML5.Images = image, this.HTML5.effectCache = {});
      this.defaultShear();
      this.arg = arg;
      Trues || (this.ImgUrl = ImgUrl);
      image.onload = function() {
        if (!(this.width = Math.round(this.width)) > 0 || !(this.height = Math.round(this.height)) > 0) {
          this_2.pointhandle(3e3, 10, "\u8BF7\u9009\u62E9\u6B63\u786E\u56FE\u7247", 0, "#f82373", "#fff");
          return;
        }
        arg.ImgMain.src = arg.ImgDom.src = relatImgUrl;
        arg.black.style.zIndex = 99;
        this_2.ImgScales = this.width / this.height;
        this_2.Min = arg.Min;
        this_2.MaxMinLimit.call(this, this_2);
        arg.ImgMain.style.width = arg.ImgDom.style.width = this_2.artworkW + "px", arg.ImgMain.style.height = arg.ImgDom.style.height = this_2.artworkH + "px";
        this_2.BoxW = arg.scope.offsetWidth - 2;
        this_2.BoxH = arg.scope.offsetHeight - 2;
        this_2.Border = arg.Border;
        this_2.Mdouble = arg.Border * 2;
        var W, H;
        if (arg.proportional[0]) {
          W = arg.proportional[1] - this_2.Mdouble;
          H = arg.proportional[1] / arg.proportional[0] - this_2.Mdouble;
        } else {
          W = arg.proportional[1] - this_2.Mdouble;
          H = arg.proportional[2] - this_2.Mdouble;
        }
        this_2.formW = W = Math.round(W);
        this_2.formH = H = Math.round(H);
        this_2.formAllW = W + this_2.Mdouble;
        this_2.formAllH = H + this_2.Mdouble;
        this_2.preview.WH = [this_2.artworkW, this_2.artworkH];
        this_2.formParent = arg.form.offsetParent;
        this_2.et();
        this_2.setinitial(arg);
        this_2.preview.handle({
          left: false,
          top: false,
          formAllW: this_2.formAllW,
          formAllH: this_2.formAllH,
          TF: true,
          imgUrl: relatImgUrl,
          styleR: false,
          R: false,
          HTML3D: this_2.HTML5
        }, true, arg);
        var str = this_2.MoveDiv = new window2.ShearPhoto.MoveDiv();
        str.reckon(arg.relat, false);
        str.selectionempty = this_2.selectionempty;
        str.HTML5 = this_2.HTML5;
        str.run({
          to: new Array(arg.form),
          form: this_2.formParent,
          MoveWidth: this_2.relatW,
          MoveHeight: this_2.relatH,
          shifting: new Array(),
          center: 1,
          centerFront: function() {
            return [this_2.relatW, this_2.relatH];
          },
          DivDownFun: function(t) {
            t.arg.MoveWidth = this_2.relatW;
            t.arg.MoveHeight = this_2.relatH;
            t.DivW = this_2.formW + this_2.Mdouble;
            t.DivH = this_2.formH + this_2.Mdouble;
          },
          centerfun: function(l, t, tt) {
            this_2.formLeft = l;
            this_2.formTop = t;
            this_2.MovePhoto(false, 0, 0);
            tt.arg.MoveWidth = this_2.relatW;
            tt.arg.MoveHeight = this_2.relatH;
            tt.DivW = this_2.formW + this_2.Mdouble;
            tt.DivH = this_2.formH + this_2.Mdouble;
          },
          zIndex: 100,
          MoveFun: function(iL, iT, MoveScale) {
            this_2.formLeft = iL;
            this_2.formTop = iT;
            this_2.MovePhoto(true, 0, 0);
          }
        });
        this_2.MoveDivEve = function() {
          str.delDownEve();
        };
        arg.Shearbar.style.display = "";
        arg.SelectBox.style.visibility = "hidden";
        this_2.zoom();
        this_2.pointhandle(2e3, 10, "\u53EF\u4EE5\u62D6\u52A8\u6216\u62C9\u4F38\u84DD\u8FB9\u6846\u8FDB\u884C\u622A\u56FE", 1, "#fbeb61", "#3a414c");
        relatImgUrl = null;
        ImgUrl = null;
      };
      image.onerror = function() {
        this_2.pointhandle(0, 10, "\u65E0\u6CD5\u8BFB\u53D6\u56FE\u7247\u3002\u56FE\u7247\u7C7B\u578B\u6216\u8DEF\u5F84\u4E0D\u6B63\u786E \u6216 relativeUrl\u53C2\u6570\u662F\u5426\u5B58\u5728\u95EE\u9898", 0, "#f82373", "#fff");
      };
      this.pointhandle(0, 1, "\u56FE\u7247\u5DF2\u52A0\u8F7D\uFF0C\u6B63\u5728\u521B\u5EFA\u622A\u56FE\u73AF\u5883\uFF0C\u8BF7\u7A0D\u7B49........", 2, "#fbeb61", "#3a414c", function() {
        image.src = relatImgUrl;
      });
    },
    on: function(name, fun) {
      if (typeof fun === "function") {
        (this._events[name] || (this._events[name] = [])).push(fun);
      }
      return this;
    },
    emit: function(name, data) {
      var list = this._events[name], i;
      if (Object.prototype.toString.call(list) === "[object Array]") {
        for (i = 0; i < list.length; i++) {
          list[i].call(this, data);
        }
      }
      return this;
    },
    getImageType: function(url) {
      var type = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/jpeg",
        ".png": "image/png"
      }[String(url).match(/\.[^.]+$/)];
      return type || "image/jpeg";
    },
    closeCamera: function() {
      if (this.camera) {
        this.camera.close();
        this.camera = null;
      }
      if (this.dom && this.dom.CamFlash)
        this.dom.CamFlash.innerHTML = "";
      if (this.dom && this.dom.CamBox)
        this.dom.CamBox.style.display = "none";
    },
    buildDOM: function(arg) {
      var p = this.idPrefix, rel = arg.relativeUrl || "", container = arg.container, html, wrap, q, dom, i, album = arg.album, effectsOn = arg.HTML5Effects !== false, effectList = [
        ["\u539F\u56FE", "\u539F\u56FE"],
        ["\u7F8E\u80A4", "\u7F8E\u80A4\u6548\u679C"],
        ["\u7D20\u63CF", "\u7D20\u63CF\u6548\u679C"],
        ["\u81EA\u7136\u589E\u5F3A", "\u81EA\u7136\u589E\u5F3A"],
        ["\u7D2B\u8C03", "\u7D2B\u8C03\u6548\u679C"],
        ["\u67D4\u7126", "\u67D4\u7126\u6548\u679C"],
        ["\u590D\u53E4", "\u590D\u53E4\u6548\u679C"],
        ["\u9ED1\u767D", "\u9ED1\u767D\u6548\u679C"],
        ["\u4EFFlomo", "\u4EFFlomo"],
        ["\u4EAE\u767D\u589E\u5F3A", "\u4EAE\u767D\u589E\u5F3A"],
        ["\u7070\u767D", "\u7070\u767D\u6548\u679C"],
        ["\u7070\u8272", "\u7070\u8272\u6548\u679C"],
        ["\u6696\u79CB", "\u6696\u79CB\u6548\u679C"],
        ["\u6728\u96D5", "\u6728\u96D5\u6548\u679C"],
        ["\u7C97\u7CD9", "\u7C97\u7CD9\u6548\u679C"]
      ], effectsHTML = "", albumHTML = "", item, albumSrc, albumUrl;
      if (typeof container === "string")
        container = document.getElementById(container) || document.querySelector(container);
      else if (container && container.jquery)
        container = container[0];
      if (!container)
        throw new Error("ShearPhoto: \u8BF7\u4E3A init \u63D0\u4F9B\u6709\u6548\u7684 container");
      arg.container = container;
      for (i = 0; i < effectList.length; i++) {
        effectsHTML += '<a href="javascript:;" StrEvent="' + effectList[i][0] + '"' + (i === 0 ? ' class="Aclick"' : "") + ">" + effectList[i][1] + "</a>";
      }
      if (Object.prototype.toString.call(album) === "[object Array]") {
        for (i = 0; i < album.length; i++) {
          item = album[i];
          albumSrc = typeof item === "string" ? item : item.src;
          albumUrl = typeof item === "string" ? item : item.url;
          albumHTML += '<li><img src="' + albumSrc + '" serveUrl="' + albumUrl + '" /></li>';
        }
      }
      html = '<div class="sp-loading" id="' + p + 'loading">\u7A0B\u5E8F\u52A0\u8F7D\u4E2D......</div><div class="sp-root" id="' + p + 'root"><div class="Effects sp-effects" id="' + p + 'Effects" autocomplete="off"><strong class="EffectsStrong sp-effects-strong">\u622A\u56FE\u6548\u679C</strong>' + effectsHTML + '</div><div class="primary sp-primary"><div class="sp-scope" id="' + p + 'main"><div class="point"></div><div class="sp-selectbox" id="' + p + 'SelectBox"><form id="' + p + 'ShearPhotoForm" enctype="multipart/form-data" method="post"><input name="shearphoto" type="hidden" value="\u6211\u8981\u4F20\u53C2\u6570" autocomplete="off"><a href="javascript:;" class="sp-selectimage" id="' + p + 'selectImage"><input type="file" name="UpFile" autocomplete="off" /></a></form><a href="javascript:;" class="sp-photoloading" id="' + p + 'PhotoLoading"></a><a href="javascript:;" class="sp-camerasimage" id="' + p + 'camerasImage"></a></div><div class="sp-relat" id="' + p + 'relat"><div class="sp-black" id="' + p + 'black"></div><div class="sp-movebox" id="' + p + 'movebox"><div class="sp-smallbox" id="' + p + 'smallbox"><img src="' + rel + 'images/default.gif" class="MoveImg sp-moveimg" /></div><i class="sp-border sp-border-top" id="' + p + 'borderTop"></i><i class="sp-border sp-border-left" id="' + p + 'borderLeft"></i><i class="sp-border sp-border-right" id="' + p + 'borderRight"></i><i class="sp-border sp-border-bottom" id="' + p + 'borderBottom"></i><i class="sp-handle sp-h-br" id="' + p + 'BottomRight"></i><i class="sp-handle sp-h-tr" id="' + p + 'TopRight"></i><i class="sp-handle sp-h-bl" id="' + p + 'Bottomleft"></i><i class="sp-handle sp-h-tl" id="' + p + 'Topleft"></i><i class="sp-handle sp-h-tm" id="' + p + 'Topmiddle"></i><i class="sp-handle sp-h-lm" id="' + p + 'leftmiddle"></i><i class="sp-handle sp-h-rm" id="' + p + 'Rightmiddle"></i><i class="sp-handle sp-h-bm" id="' + p + 'Bottommiddle"></i></div><img src="' + rel + 'images/default.gif" class="BigImg sp-bigimg" /></div></div><div style="clear: both"></div><div class="sp-shearbar" id="' + p + 'Shearbar"><a class="sp-leftrotate" id="' + p + 'LeftRotate" href="javascript:;"><em></em> \u5411\u5DE6\u65CB\u8F6C</a><em class="hint L sp-hint-l"></em><div class="ZoomDist sp-zoomdist" id="' + p + 'ZoomDist"><div class="sp-zoomcentre" id="' + p + 'Zoomcentre"></div><div class="sp-zoombar" id="' + p + 'ZoomBar"></div><span class="progress sp-progress"></span></div><em class="hint R sp-hint-r"></em><a class="sp-rightrotate" id="' + p + 'RightRotate" href="javascript:;">\u5411\u53F3\u65CB\u8F6C<em></em></a><p class="Psava sp-psava"><a class="sp-againimg" id="' + p + 'againIMG" href="javascript:;">\u91CD\u65B0\u9009\u62E9</a><a class="sp-saveshear" id="' + p + 'saveShear" href="javascript:;">\u4FDD\u5B58\u622A\u56FE</a></p></div></div><div style="clear: both"></div></div><div class="sp-photoalbum" id="' + p + 'photoalbum"><h1>\u70B9\u51FB\u56FE\u7247\u5373\u53EF\u8F7D\u5165\u622A\u56FE</h1><i class="sp-close" id="' + p + 'close"></i><ul>' + albumHTML + '</ul></div><div class="sp-cambox" id="' + p + 'CamBox"><div class="sp-cam-head"><strong class="sp-cam-title">\u62CD\u7167</strong><a href="javascript:;" class="sp-camclose" id="' + p + 'camClose" title="\u5173\u95ED">\xD7</a></div><div class="sp-cam-stage"><div class="sp-camflash" id="' + p + 'CamFlash"></div></div><div class="sp-cambar"><a href="javascript:;" class="sp-setcam" id="' + p + 'setCam">\u5207\u6362\u6444\u50CF\u5934</a><a href="javascript:;" class="sp-camok" id="' + p + 'CamOk" title="\u62CD\u7167"><span class="sp-camok-inner"></span></a><span class="sp-cam-spacer"></span></div></div>';
      wrap = document.createElement("div");
      wrap.className = "sp-widget";
      wrap.innerHTML = html;
      container.appendChild(wrap);
      q = function(name) {
        return document.getElementById(p + name);
      };
      dom = this.dom = {
        root: q("root"),
        loading: q("loading"),
        Effects: q("Effects"),
        SelectBox: q("SelectBox"),
        form: q("ShearPhotoForm"),
        selectImage: q("selectImage"),
        photoalbum: q("photoalbum"),
        PhotoLoading: q("PhotoLoading"),
        camerasImage: q("camerasImage"),
        scope: q("main"),
        black: q("black"),
        relat: q("relat"),
        movebox: q("movebox"),
        smallbox: q("smallbox"),
        Shearbar: q("Shearbar"),
        LeftRotate: q("LeftRotate"),
        RightRotate: q("RightRotate"),
        ZoomDist: q("ZoomDist"),
        ZoomBar: q("ZoomBar"),
        againIMG: q("againIMG"),
        saveShear: q("saveShear"),
        CamBox: q("CamBox"),
        CamFlash: q("CamFlash"),
        CamOk: q("CamOk"),
        setCam: q("setCam"),
        camClose: q("camClose"),
        close: q("close"),
        to: {
          BottomRight: q("BottomRight"),
          TopRight: q("TopRight"),
          Bottomleft: q("Bottomleft"),
          Topleft: q("Topleft"),
          Topmiddle: q("Topmiddle"),
          leftmiddle: q("leftmiddle"),
          Rightmiddle: q("Rightmiddle"),
          Bottommiddle: q("Bottommiddle")
        },
        DynamicBorder: [q("borderTop"), q("borderLeft"), q("borderRight"), q("borderBottom")]
      };
      dom.ImgDom = dom.smallbox.getElementsByTagName("img")[0];
      dom.ImgMain = dom.relat.getElementsByTagName("img")[1];
      arg.scope = dom.scope;
      arg.black = dom.black;
      arg.relat = dom.relat;
      arg.form = dom.smallbox;
      arg.ImgDom = dom.ImgDom;
      arg.ImgMain = dom.ImgMain;
      arg.ZoomDist = dom.ZoomDist;
      arg.ZoomBar = dom.ZoomBar;
      arg.to = dom.to;
      arg.DynamicBorder = dom.DynamicBorder;
      arg.SelectBox = dom.SelectBox;
      arg.Shearbar = dom.Shearbar;
      arg.Effects = effectsOn ? dom.Effects : false;
    },
    bindUI: function() {
      var this_2 = this, arg = this.arg, dom = this.dom, up, albumLis, i, entries, tops;
      arg.UpFun || (arg.UpFun = function() {
        this_2.MoveDiv && this_2.MoveDiv.DivWHFun();
      });
      this.addEvent(dom.saveShear, "click", function() {
        this_2.SendPHP(arg.extraParams);
      });
      this.addEvent(dom.LeftRotate, "click", function() {
        this_2.Rotate("left");
      });
      this.addEvent(dom.RightRotate, "click", function() {
        this_2.Rotate("right");
      });
      this.addEvent(dom.againIMG, "click", function() {
        this_2.preview.close_();
        this_2.again();
        this_2.HTML5.EffectsReturn();
        this_2.HTML5.BOLBID && this_2.HTML5.URL.revokeObjectURL(this_2.HTML5.BOLBID);
        this_2.pointhandle(3e3, 10, "\u5DF2\u53D6\u6D88\uFF01\u91CD\u65B0\u9009\u62E9", 2, "#fbeb61", "#3a414c");
      });
      up = this.up = new window2.ShearPhoto.frameUpImg({
        FORM: dom.form,
        UpType: arg.UpType || ["jpg", "jpeg", "png", "gif"],
        HTML5: this.HTML5,
        HTML5FilesSize: arg.HTML5FilesSize || 50,
        HTML5ZIP: arg.HTML5ZIP,
        erro: function(msg) {
          this_2.pointhandle(3e3, 10, msg, 0, "#f82373", "#fff");
        },
        fileClick: function() {
          this_2.pointhandle(-1);
        },
        preced: function(fun) {
          dom.photoalbum.style.display = "none";
          this_2.closeCamera();
          this_2.pointhandle(0, 10, "\u6B63\u5728\u4E3A\u4F60\u52A0\u8F7D\u56FE\u7247\uFF0C\u8BF7\u4F60\u7A0D\u7B49\u54E6......", 2, "#307ff6", "#fff", fun);
        }
      });
      up.run(function(data, True) {
        True || (data = window2.ShearPhoto.JsonString.StringToJson(data));
        if (data === false) {
          this_2.SendUserMsg("\u9519\u8BEF\uFF1A\u8BF7\u4FDD\u8BC1\u540E\u7AEF\u73AF\u5883\u8FD0\u884C\u6B63\u5E38", 5e3, 0, "#f4102b", "#fff", true, true);
          return;
        }
        if (data["erro"]) {
          this_2.SendUserMsg("\u9519\u8BEF\uFF1A" + data["erro"], 5e3, 0, "#f4102b", "#fff", true, true);
          return;
        }
        this_2.run(data["success"], true);
      });
      var noCamera = window2.isSecureContext === false || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia, isTouch = "ontouchstart" in window2 || (navigator.maxTouchPoints || 0) > 0;
      if (arg.camera === false) {
        dom.camerasImage.style.display = "none";
      } else if (noCamera && isTouch) {
        var camInput = document.createElement("input");
        camInput.type = "file";
        camInput.accept = "image/*";
        camInput.setAttribute("capture", "environment");
        camInput.setAttribute("name", "CamFile");
        camInput.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:3;";
        camInput.onclick = function(e) {
          e.stopPropagation && e.stopPropagation();
        };
        camInput.onchange = function() {
          if (camInput.files && camInput.files.length) {
            up.Upsubmit(camInput);
          }
          camInput.value = "";
        };
        dom.camerasImage.appendChild(camInput);
        this.camInput = camInput;
      } else if (noCamera) {
        dom.camerasImage.style.display = "none";
      }
      if (arg.selectImage === false) {
        dom.selectImage.style.display = "none";
      }
      albumLis = dom.photoalbum.getElementsByTagName("li");
      for (i = 0; i < albumLis.length; i++) {
        albumLis[i].onclick = function() {
          var serveUrl = this.getElementsByTagName("img")[0].getAttribute("serveUrl");
          this_2.HTML5.ImagesType = this_2.getImageType(serveUrl);
          this_2.run(serveUrl);
          dom.photoalbum.style.display = "none";
        };
      }
      if (!albumLis.length)
        dom.PhotoLoading.style.display = "none";
      entries = [];
      if (dom.selectImage.style.display !== "none")
        entries.push(dom.selectImage);
      if (albumLis.length)
        entries.push(dom.PhotoLoading);
      if (dom.camerasImage.style.display !== "none")
        entries.push(dom.camerasImage);
      if (!arg.mobileUI) {
        tops = entries.length === 3 ? ["25%", "52%", "79%"] : entries.length === 2 ? ["37%", "63%"] : ["50%"];
        for (i = 0; i < entries.length; i++) {
          entries[i].style.top = tops[i];
        }
      }
      if (!entries.length)
        dom.SelectBox.style.display = "none";
      dom.PhotoLoading.onclick = function() {
        dom.photoalbum.style.display = "block";
      };
      dom.close.onclick = function() {
        dom.photoalbum.style.display = "none";
      };
      dom.camerasImage.onclick = function() {
        if (noCamera) {
          if (this_2.camInput) {
            this_2.camInput.click();
          } else {
            this_2.SendUserMsg("\u5F53\u524D\u4F7F\u7528 HTTP \u8BBF\u95EE\uFF0C\u6D4F\u89C8\u5668\u7981\u6B62\u8C03\u7528\u6444\u50CF\u5934\uFF0C\u8BF7\u6539\u7528 http://localhost \u6216 HTTPS \u5730\u5740\u6253\u5F00", 6e3, 0, "#f4102b", "#fff", true, true);
          }
          return;
        }
        dom.CamBox.style.display = "block";
        this_2.camera = new window2.ShearPhoto.Camera(dom.CamFlash, {
          width: 1920,
          height: 1440,
          facingMode: "user",
          snapMax: 0,
          quality: 0.95
        });
        this_2.camera.open(function(err) {
          if (err) {
            this_2.closeCamera();
            this_2.SendUserMsg("\u65E0\u6CD5\u6253\u5F00\u6444\u50CF\u5934\uFF1A" + (err.message || err), 5e3, 0, "#f4102b", "#fff", true, true);
          }
        });
      };
      dom.CamOk.onclick = function() {
        var shot;
        if (!this_2.camera)
          return;
        shot = this_2.camera.snap();
        this_2.closeCamera();
        if (!shot) {
          this_2.SendUserMsg("\u62CD\u7167\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5", 3e3, 0, "#f4102b", "#fff", false);
          return;
        }
        this_2.HTML5.ImagesType = "image/jpeg";
        this_2.run(shot.dataURL, true);
      };
      dom.setCam.onclick = function() {
        if (!this_2.camera)
          return;
        this_2.camera.switchCamera(function(err) {
          if (err) {
            this_2.SendUserMsg("\u5207\u6362\u6444\u50CF\u5934\u5931\u8D25\uFF1A" + (err.message || err), 3e3, 0, "#f4102b", "#fff", false);
          }
        });
      };
      dom.camClose.onclick = function() {
        this_2.closeCamera();
      };
    },
    init: function(arg) {
      var relativeUrl, mobileUI, selectBoxRoot, defaults = window2.ShearPhoto.defaults, key;
      if (typeof arg !== "object" || arg === null)
        throw new Error("ShearPhoto: init \u53C2\u6570\u65E0\u6548");
      for (key in defaults) {
        if (Object.prototype.hasOwnProperty.call(defaults, key) && arg[key] === void 0) {
          arg[key] = defaults[key];
        }
      }
      if (Object.prototype.toString.call(arg.proportional) === "[object Array]") {
        arg.proportional = arg.proportional.slice(0);
      }
      if (arg._spBaseWidth === void 0) {
        arg._spBaseWidth = arg.scopeWidth;
        arg._spBaseHeight = arg.scopeHeight;
        arg._spBasePreview = Object.prototype.toString.call(arg.preview) === "[object Array]" ? arg.preview.slice(0) : arg.preview;
      }
      resolveScopeSize(arg);
      mobileUI = fitViewport(arg);
      arg.mobileUI = mobileUI;
      relativeUrl = typeof arg.relativeUrl === "string" ? arg.relativeUrl.replace(/^\s+|\s+$/g, "") : "";
      if (!relativeUrl)
        throw new Error('ShearPhoto: relativeUrl \u4E3A\u5FC5\u586B\u9879\uFF0C\u8BF7\u4F20\u5165\u9759\u6001\u8D44\u6E90\u76EE\u5F55\uFF0C\u4F8B\u5982 "shearphoto_common/"');
      arg.relativeUrl = relativeUrl.charAt(relativeUrl.length - 1) === "/" ? relativeUrl : relativeUrl + "/";
      arg.uploadUrl = typeof arg.uploadUrl === "string" ? arg.uploadUrl.replace(/^\s+|\s+$/g, "") : "";
      this.HTML5.IfHTML5(this.transform, true, arg.HTML5MAX);
      if (!this.HTML5.canvas)
        throw new Error("ShearPhoto: \u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301 HTML5 \u4E0A\u4F20\uFF0C\u8BF7\u5347\u7EA7\u6D4F\u89C8\u5668");
      if (arg.container)
        this.buildDOM(arg);
      if (arg.Shearbar && arg.Shearbar.parentNode && arg.Shearbar.parentNode.parentNode) {
        arg.Shearbar.parentNode.parentNode.appendChild(arg.Shearbar);
      }
      selectBoxRoot = mobileUI && arg.SelectBox && arg.SelectBox.parentNode && arg.SelectBox.parentNode.parentNode && arg.SelectBox.parentNode.parentNode.parentNode;
      if (selectBoxRoot)
        selectBoxRoot.appendChild(arg.SelectBox);
      if (mobileUI && this.dom && this.dom.root) {
        var widget = this.dom.root.parentNode;
        addClass(widget, "sp-widget");
        addClass(widget, "sp-mobile");
        if (effectsVisible(arg))
          addClass(widget, "sp-mobile-effects");
        if (arg.mobilePreview)
          addClass(widget, "sp-mobile-preview");
        if (widget && arg.mobileEffectsHeight > 0) {
          widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
        }
        syncMobileRowWidth(arg, widget);
        syncMobileSelectSize(arg, widget);
      }
      if (!arg.scope)
        throw new Error("ShearPhoto: \u7F3A\u5C11 container \u6216 scope \u5BF9\u8C61");
      this.arg = arg;
      arg._spInstance = this;
      if (typeof arg.complete === "function")
        this.complete = arg.complete;
      arg.Shearbar.style.display = "none";
      arg.scope.style.width = arg.black.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
      arg.scope.style.height = arg.black.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
      var scopeparentNode = arg.scope.parentNode;
      scopeparentNode.style.width = scopeparentNode.parentNode.style.width = arg.scopeWidth + 2 + "px";
      var opacityFun = function(t, n) {
        t.style.opacity = n;
      };
      this.HTML5.HTML5LT(arg.translate3d && this.transform);
      if (arg.Border > 0) {
        arg.DynamicBorder[0].style.display = arg.DynamicBorder[1].style.display = arg.DynamicBorder[2].style.display = arg.DynamicBorder[3].style.display = "none";
        arg.DynamicBorder[0].style.background = arg.DynamicBorder[1].style.background = arg.DynamicBorder[2].style.background = arg.DynamicBorder[3].style.background = "#FFF";
        for (var a in arg.to) {
          arg.to[a].style.border = "1px solid " + arg.BorderColor;
          arg.to[a].style.background = arg.BorderColor;
          opacityFun(arg.to[a], 1);
        }
        arg.form.style.border = arg.Border + "px  " + arg.BorderStyle + "  " + arg.BorderColor;
      }
      arg.black.style.background = arg.backgroundColor;
      opacityFun(arg.black, arg.backgroundOpacity);
      this.preview.run(arg, this);
      this.preview.arg = arg;
      arg.Shearbar.style.width = "100%";
      arg.Shearbar.style.marginLeft = "0";
      arg.Shearbar.style.marginRight = "0";
      arg.scope.ondragstart = function() {
        return false;
      };
      if (this.preview.EffTrue = arg.HTML5Effects !== false && this.HTML5.canvas && arg.Effects) {
        var EffectsA = arg.Effects.getElementsByTagName("a"), EffectsAi, EffectsAiclick = this.HTML5.Effects;
        this.HTML5.artwork = this.HTML5.Aclick = EffectsA[0];
        for (var i = 0; i < EffectsA.length; i++) {
          EffectsAi = EffectsA[i];
          EffectsAi.onclick = EffectsAiclick.call(this, EffectsAi.getAttribute("StrEvent"), this.HTML5);
        }
      }
      if (this.dom) {
        this.bindUI();
        this.bindPinch();
        if (this.dom.loading && this.dom.loading.parentNode)
          this.dom.loading.parentNode.removeChild(this.dom.loading);
        this.dom.root.style.visibility = "visible";
      }
      this.bindResponsive();
      this.pointhandle(3e3, 10, "\u8BF7\u9009\u62E9\u672C\u5730\u7167\u7247\u3001\u76F8\u518C\u3001\u62CD\u7167\uFF0C\u8FDB\u884C\u622A\u53D6\u5934\u50CF", 2, "#307ff6", "#fff");
    },
    bindResponsive: function() {
      var this_2 = this, later;
      if (this._responsiveBound)
        return;
      this._responsiveBound = true;
      later = function() {
        if (this_2._responsiveTimer)
          clearTimeout(this_2._responsiveTimer);
        this_2._responsiveTimer = setTimeout(function() {
          this_2._responsiveTimer = null;
          this_2.ResponsiveLayout();
        }, 160);
      };
      this.addEvent(window2, "resize", later);
      this.addEvent(window2, "orientationchange", later);
      if (typeof window2.ResizeObserver === "function" && this.arg && this.arg.container) {
        this._resizeObserver = new window2.ResizeObserver(later);
        this._resizeObserver.observe(this.arg.container);
      }
    },
    ResponsiveLayout: function() {
      var arg = this.arg, next;
      if (!arg || !arg.scope || arg._spBaseWidth === void 0)
        return;
      if (hasClass(this.dom && this.dom.root && this.dom.root.parentNode, "sp-completed"))
        return;
      next = {
        scopeWidth: arg._spBaseWidth,
        scopeHeight: arg._spBaseHeight,
        preview: Object.prototype.toString.call(arg._spBasePreview) === "[object Array]" ? arg._spBasePreview.slice(0) : arg._spBasePreview,
        container: arg.container,
        mobile: arg.mobile,
        mobileBreakpoint: arg.mobileBreakpoint,
        mobileScopeWidth: arg.mobileScopeWidth,
        HTML5Effects: arg.HTML5Effects,
        Effects: arg.Effects
      };
      resolveScopeSize(next);
      next.mobileUI = fitViewport(next);
      if (next.scopeWidth === arg.scopeWidth && next.scopeHeight === arg.scopeHeight && next.mobileUI === arg.mobileUI) {
        syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
        syncMobileSelectSize(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
        return;
      }
      arg.scopeWidth = next.scopeWidth;
      arg.scopeHeight = next.scopeHeight;
      arg.preview = next.preview;
      if (next.mobileUI !== arg.mobileUI) {
        arg.mobileUI = next.mobileUI;
        this.applyMobile(next.mobileUI);
      }
      syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
      this.resizeLayout();
    },
    applyMobile: function(mobile) {
      var arg = this.arg, widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
      if (!widget)
        return;
      if (mobile) {
        addClass(widget, "sp-mobile");
        effectsVisible(arg) ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
        arg.mobilePreview ? addClass(widget, "sp-mobile-preview") : removeClass(widget, "sp-mobile-preview");
        if (arg.mobileEffectsHeight > 0) {
          widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
        }
        syncMobileRowWidth(arg, widget);
        syncMobileSelectSize(arg, widget);
        if (arg.SelectBox && arg.SelectBox.parentNode !== this.dom.root) {
          this.dom.root.appendChild(arg.SelectBox);
        }
      } else {
        removeClass(widget, "sp-mobile");
        removeClass(widget, "sp-mobile-effects");
        removeClass(widget, "sp-mobile-preview");
        widget.style.removeProperty("--sp-mobile-row-width");
        syncMobileSelectSize(arg, widget);
        if (arg.SelectBox && arg.SelectBox.parentNode !== arg.scope) {
          arg.scope.insertBefore(arg.SelectBox, arg.relat);
        }
      }
    },
    syncEffectsLayout: function() {
      var arg = this.arg, widget = this.dom && this.dom.root ? this.dom.root.parentNode : false, this_2 = this;
      if (!arg || !widget || !arg.mobileUI)
        return;
      effectsVisible(arg) ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
      if (this._syncTimer)
        clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(function() {
        this_2._syncTimer = null;
        this_2.ResponsiveLayout();
      }, 0);
    },
    resizeLayout: function() {
      var arg = this.arg, scope = arg.scope, primary, root, scale, previewShown;
      scope.style.width = arg.black.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
      scope.style.height = arg.black.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
      if (arg.Effects)
        arg.Effects.style.height = arg.scopeHeight + "px";
      this.syncPreviewSize(arg);
      previewShown = this.preview.dom && this.preview.dom.style.display !== "none";
      if (previewShown && typeof this.preview.open_ === "function") {
        this.preview.open_(arg);
      } else {
        primary = scope.parentNode;
        root = primary.parentNode;
        var effw = arg.Effects && arg.Effects.style.display !== "none" ? arg.Effects.offsetWidth : 0;
        primary.style.width = arg.scopeWidth + 2 + "px";
        root.style.width = arg.scopeWidth + (effw ? effw + 12 : 2) + "px";
        if (arg.Shearbar)
          arg.Shearbar.style.width = effw + arg.scopeWidth + 2 + "px";
      }
      if (!this.ImgWidth)
        return;
      this.BoxW = scope.offsetWidth - 2;
      this.BoxH = scope.offsetHeight - 2;
      this.saveL = this.saveT = false;
      this.formLeft = this.formTop = false;
      this.setinitial(arg, true);
      if (this.MoveDiv) {
        this.MoveDiv.reckon(arg.relat, false);
        this.MoveDiv.arg.MoveWidth = this.relatW;
        this.MoveDiv.arg.MoveHeight = this.relatH;
        this.MoveDiv.DivW = this.formW + this.Mdouble;
        this.MoveDiv.DivH = this.formH + this.Mdouble;
        this.MoveDiv.SetCenter(this.MoveDiv.arg);
      }
      scale = this.rotate && this.rotate % 180 ? this.ImgHeight / this.artworkH : this.ImgWidth / this.artworkW;
      if (typeof this.zoomEve === "function")
        this.zoomEve();
      this.zoom();
      this.restoreZoom(scale);
      this.layoutComplete();
    },
    layoutComplete: function() {
      var arg = this.arg, scope, root, complete, target;
      if (!arg)
        return;
      scope = arg.scope;
      root = scope.parentNode && scope.parentNode.parentNode;
      if (!root)
        return;
      complete = scope.querySelector(".sp-complete") || root.querySelector(".sp-complete");
      if (!complete)
        return;
      target = arg.mobileUI ? root : scope;
      if (complete.parentNode !== target) {
        if (arg.mobileUI)
          root.appendChild(complete);
        else
          scope.insertBefore(complete, scope.childNodes[0]);
      }
      complete.style.height = arg.scopeHeight + "px";
      complete.style.minHeight = arg.scopeHeight + "px";
    },
    syncPreviewSize: function(arg) {
      var preview = this.preview, widths = arg.preview, proportional = arg.proportional[0], nodes, width, i;
      if (!preview.dom || Object.prototype.toString.call(widths) !== "[object Array]")
        return;
      nodes = preview.dom.getElementsByTagName("a");
      if (!nodes.length)
        return;
      preview.domWidth = 0;
      for (i = 0; i < nodes.length && i < widths.length; i++) {
        width = widths[i];
        nodes[i].style.width = width + "px";
        nodes[i].style.height = proportional > 0 ? Math.round(width / proportional) + "px" : "auto";
        preview.domWidth += width + 20;
      }
    },
    restoreZoom: function(scale) {
      var arg = this.arg, track = arg.ZoomDist, bar = arg.ZoomBar, maxL, bisect, L, top;
      if (!track || !bar || !track.clientWidth)
        return;
      maxL = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, track.clientWidth - bar.offsetWidth);
      bisect = this._zoomBisect > 0 ? this._zoomBisect : maxL / 2;
      if (!(scale > 0))
        scale = 1;
      L = scale <= 1 ? (scale * 100 - 10) * bisect / 90 : (scale + 1) * bisect / 2;
      L = Math.max(0, Math.min(maxL, L));
      top = Math.max(0, Math.round((track.clientHeight - bar.offsetHeight) / 2));
      this.HTML5.setLT(bar, L + "px", top + "px");
    },
    zoom: function() {
      var this_2 = this, zoom = new window2.ShearPhoto.MoveDiv(), zoomMoveFun;
      zoom.reckon(this_2.arg.ZoomDist, false);
      zoom.selectionempty = this_2.selectionempty;
      zoom.HTML5 = this.HTML5;
      var Draggable = this_2.arg.ZoomBar, MH, MW;
      function SetMHW(PRO) {
        if (PRO) {
          MH = this_2.Min;
          MW = Math.round(MH * PRO);
          if (MW < this_2.Min) {
            MW = this_2.Min;
            MH = Math.round(MW / PRO);
          }
        } else {
          MW = MH = this_2.Min;
        }
      }
      SetMHW(this_2.arg.proportional[0]);
      zoomMoveFun = function(L) {
        var schedule;
        if (L < bisect)
          schedule = Math.round(Zoomout * L + 10) / 100;
        else
          schedule = Math.round(L * magnify - 100) / 100;
        var W = Math.round(this_2.artworkW * schedule), H = Math.round(this_2.artworkH * schedule);
        W < MW && (W = MW, H = Math.round(W / this_2.ImgScales));
        H < MH && (H = MH, W = Math.round(H * this_2.ImgScales));
        var IMGWH = this_2.ImgRotateFun(W, H);
        this_2.ImgWidth = IMGWH[0];
        this_2.ImgHeight = IMGWH[1];
        this_2.arg.ImgMain.style.width = this_2.arg.ImgDom.style.width = W + "px";
        this_2.arg.ImgMain.style.height = this_2.arg.ImgDom.style.height = H + "px";
        this_2.preview.WH = [W, H];
        this_2.setinitial(this_2.arg, true);
      };
      zoom.run({
        to: [Draggable],
        form: Draggable,
        MoveWidth: zoom.ReckonWH.W,
        MoveHeight: zoom.ReckonWH.H,
        shifting: new Array(),
        center: 1,
        zIndex: 100,
        DivDownFun: function() {
          this_2.saveL = this_2.formLeft + this_2.relatL;
          this_2.saveT = this_2.formTop + this_2.relatT;
        },
        cursor: "pointer",
        MoveFun: zoomMoveFun
      });
      this_2.zoomEve = function() {
        zoom.delDownEve();
      };
      var zoomMAx = zoom.ReckonWH.W - zoom.DivW, bisect = zoomMAx * 0.5, magnify = 200 / bisect, Zoomout = 90 / bisect;
      this._zoomMaxL = zoomMAx;
      this._zoomBisect = bisect;
      var zoomTrackJump = function(event) {
        event = event || window2.event;
        var target = event.target || event.srcElement, point = event.touches && event.touches[0] ? event.touches[0] : event, rect, L, maxL;
        if (target === Draggable)
          return;
        event.preventDefault && event.preventDefault();
        rect = this_2.arg.ZoomDist.getBoundingClientRect();
        maxL = zoom.ReckonWH.W - zoom.DivW;
        L = point.clientX - rect.left - zoom.DivW / 2;
        L = L < 0 ? 0 : L > maxL ? maxL : L;
        zoom.HTML5.setLT(Draggable, L + "px", "0px");
        zoomMoveFun(L, 0, [maxL, 0]);
      };
      this_2.arg.ZoomDist.onmousedown = zoomTrackJump;
      this_2.arg.ZoomDist.ontouchstart = zoomTrackJump;
    },
    PointerShape: function(Shape) {
      this.arg.scope.style.cursor = this.arg.form.style.cursor = Shape;
    },
    DelPointerShape: function() {
      this.arg.scope.style.cursor = "";
      this.arg.form.style.cursor = "move";
    },
    ShearPhotoDown: function(obj, fun) {
      this.addEvent(obj, "mousedown", fun);
      this.addEvent(obj, "touchstart", fun);
    },
    delShearPhotoDown: function(obj, fun) {
      this.delEvent(obj, "mousedown", fun);
      this.delEvent(obj, "touchstart", fun);
    },
    et: function() {
      for (var a in this.arg.to) {
        if (!Object.prototype.hasOwnProperty.call(this.arg.to, a))
          continue;
        if (typeof this.DivDownEVe[a] !== "function") {
          this.DivDownEVe[a] = this.DivDown(a);
        } else {
          this.delShearPhotoDown(this.arg.to[a], this.DivDownEVe[a]);
        }
        this.ShearPhotoDown(this.arg.to[a], this.DivDownEVe[a]);
      }
    },
    bindPinch: function() {
      var this_2 = this, scope = this.arg.scope, state = this.pinchState = {
        active: false,
        dist: 0,
        w: 0,
        h: 0,
        cx: 0,
        cy: 0,
        min: 0,
        max: 0
      };
      if (!scope || !scope.addEventListener)
        return;
      function distance(touches) {
        var dx = touches[0].clientX - touches[1].clientX, dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy) || 1;
      }
      function start(e) {
        if (!this_2.formAllW || !e.touches || e.touches.length !== 2)
          return;
        e.cancelable && e.preventDefault();
        e.stopPropagation && e.stopPropagation();
        this_2.pinchActive = true;
        if (this_2.MoveDiv)
          this_2.MoveDiv.pinchActive = true;
        state.active = true;
        state.dist = distance(e.touches);
        state.w = this_2.formAllW;
        state.h = this_2.formAllH;
        state.cx = this_2.formLeft + state.w / 2;
        state.cy = this_2.formTop + state.h / 2;
        state.min = Math.max(this_2.Min / state.w, this_2.Min / state.h);
        state.max = Math.min(Math.min(state.cx, this_2.relatW - state.cx) * 2 / state.w, Math.min(state.cy, this_2.relatH - state.cy) * 2 / state.h);
        if (!(state.max > state.min))
          state.max = state.min;
      }
      function move(e) {
        if (!state.active || !e.touches || e.touches.length !== 2)
          return;
        e.cancelable && e.preventDefault();
        var scale = distance(e.touches) / state.dist, iW, iH, maxW, maxH, L, T, k;
        scale < state.min && (scale = state.min);
        scale > state.max && (scale = state.max);
        iW = Math.round(state.w * scale);
        iH = Math.round(state.h * scale);
        if (this_2.arg.proportional[0])
          iH = Math.round(iW / this_2.arg.proportional[0]);
        iW < this_2.Min && (iW = this_2.Min);
        iH < this_2.Min && (iH = this_2.Min);
        maxW = Math.min(state.cx, this_2.relatW - state.cx) * 2;
        maxH = Math.min(state.cy, this_2.relatH - state.cy) * 2;
        if (iW > maxW || iH > maxH) {
          k = Math.min(maxW / iW, maxH / iH);
          iW = Math.floor(iW * k);
          iH = Math.floor(iH * k);
        }
        L = Math.round(state.cx - iW / 2);
        T = Math.round(state.cy - iH / 2);
        L < 0 && (L = 0);
        T < 0 && (T = 0);
        L > this_2.relatW - iW && (L = this_2.relatW - iW);
        T > this_2.relatH - iH && (T = this_2.relatH - iH);
        this_2.formAllW = iW;
        this_2.formAllH = iH;
        this_2.formW = iW - this_2.Mdouble;
        this_2.formH = iH - this_2.Mdouble;
        this_2.formLeft = L;
        this_2.formTop = T;
        this_2.HTML5.setLT(this_2.formParent, L + "px", T + "px");
        this_2.arg.form.style.width = this_2.formW + "px";
        this_2.arg.form.style.height = this_2.formH + "px";
        var traverse = this_2.arg.traverse;
        this_2.arg.traverse = false;
        this_2.MovePhoto(true, 0, 0);
        this_2.arg.traverse = traverse;
      }
      function end(e) {
        if (!state.active)
          return;
        if (e.touches && e.touches.length > 1)
          return;
        state.active = false;
        this_2.pinchActive = false;
        if (this_2.MoveDiv)
          this_2.MoveDiv.pinchActive = false;
        if (this_2.DomMoveEve)
          this_2.DomUp(this_2)();
        if (this_2.MoveDiv && this_2.MoveDiv.DomMoveEve)
          this_2.MoveDiv.DomUp(this_2.MoveDiv)();
        typeof this_2.arg.UpFun === "function" && this_2.arg.UpFun();
      }
      scope.addEventListener("touchstart", start, true);
      scope.addEventListener("touchmove", move, { passive: false });
      scope.addEventListener("touchend", end, false);
      scope.addEventListener("touchcancel", end, false);
      scope.addEventListener("gesturestart", function(e) {
        if (this_2.formAllW && e.cancelable)
          e.preventDefault();
      }, false);
      scope.addEventListener("gesturechange", function(e) {
        if (this_2.formAllW && e.cancelable)
          e.preventDefault();
      }, false);
    },
    addEvent: function(obj, evetype, fun) {
      if (evetype === "touchmove" || evetype === "touchstart") {
        try {
          obj.addEventListener(evetype, fun, { passive: false });
          return;
        } catch (e) {
        }
      }
      obj.addEventListener(evetype, fun, false);
    },
    delEvent: function(obj, evetype, fun) {
      obj.removeEventListener(evetype, fun, false);
    },
    DomUp: function(dom) {
      var this_2 = this;
      return function() {
        typeof this_2.arg.UpFun === "function" && this_2.arg.UpFun();
        this_2.DelPointerShape();
        typeof this_2.DomMoveEve === "function" && this_2.delEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
        if (typeof this_2.DomUpEve === "function") {
          this_2.delEvent(document, this_2.eveMold[2], this_2.DomUpEve);
          this_2.delEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
          this_2.delEvent(window2, "blur", this_2.DomUpEve);
        }
        return false;
      };
    },
    setWHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
      iW > MaxW && (iW = MaxW);
      iH > MaxH && (iH = MaxH);
      iW < this.Min && (iW = this.Min);
      iH < this.Min && (iH = this.Min);
      return [iW, iH];
    },
    setWfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
      iW > MaxW && (iW = MaxW);
      iW < this.Min && (iW = this.Min);
      return [iW, this.formAllH];
    },
    setHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
      iH > MaxH && (iH = MaxH);
      iH < this.Min && (iH = this.Min);
      return [this.formAllW, iH];
    },
    CycleCalculation: function(iW, iH, proportional, MaxW, MaxH) {
      if (!proportional) {
        iW > MaxW && (iW = MaxW);
        iH > MaxH && (iH = MaxH);
        iW < this.Min && (iW = this.Min);
        iH < this.Min && (iH = this.Min);
        return [iW, iH];
      }
      for (var guard = 0; guard < 20; guard++) {
        if (iH > MaxH) {
          iH = MaxH;
          iW = Math.round(iH * proportional);
        } else if (iW > MaxW) {
          iW = MaxW;
          iH = Math.round(iW / proportional);
        } else if (iH < this.Min) {
          iH = this.Min;
          iW = Math.round(iH * proportional);
        } else if (iW < this.Min) {
          iW = this.Min;
          iH = Math.round(iW / proportional);
        } else {
          return [iW, iH];
        }
      }
      iW > MaxW && (iW = MaxW);
      iH > MaxH && (iH = MaxH);
      iW < this.Min && (iW = this.Min);
      iH < this.Min && (iH = this.Min);
      return [iW, iH];
    },
    setHtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
      iW = Math.round(iH * proportional);
      return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
    },
    setWtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
      iH = Math.round(iW / proportional);
      return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
    },
    amend: function(iW, iH, formParent, strLL, strTT) {
      var L = iW - this.formAllW, T = iH - this.formAllH, Left, Top, this_2 = this, HTML5 = this.HTML5, fun = {
        LL: function() {
          Left = Math.round(this_2.formLeft - L);
          this_2.formLeft = Left;
          HTML5.setL(formParent, Left + "px");
        },
        TT: function() {
          Top = Math.round(this_2.formTop - T);
          this_2.formTop = Top;
          HTML5.setT(formParent, Top + "px");
        },
        ML: function() {
          L *= 0.5;
          Left = this_2.formLeft - L;
          this_2.formLeft = Left;
          HTML5.setL(formParent, Left + "px");
        },
        MT: function() {
          T *= 0.5;
          Top = this_2.formTop - T;
          this_2.formTop = Top;
          HTML5.setT(formParent, Top + "px");
        },
        NO: function() {
        }
      };
      fun[strLL](), fun[strTT]();
    },
    DomMove: function(this_2, dom, disX, disY, PNW, PNH, formParent, MaxW, MaxH, strLL, strTT) {
      var eveclientX, eveclientY, drawWH, iW, iH, argform;
      this_2.arg.ImgMain;
      this_2.arg.ImgDom;
      var lastMove = 0, now;
      if (typeof this_2.DomUpEve === "function") {
        this_2.delEvent(document, this_2.eveMold[2], this_2.DomUpEve);
        this_2.delEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
        this_2.delEvent(window2, "blur", this_2.DomUpEve);
      }
      this_2.DomUpEve = this_2.DomUp(dom);
      this_2.addEvent(document, this_2.eveMold[2], this_2.DomUpEve);
      this_2.addEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
      this_2.addEvent(window2, "blur", this_2.DomUpEve);
      return function(eve) {
        if (this_2.pinchActive)
          return false;
        if (eve.button > 1) {
          this_2.DomUp(this)();
          return false;
        }
        eveclientX = this_2.eveMold[3](eve, "clientX"), eveclientY = this_2.eveMold[3](eve, "clientY");
        if (eve.touches) {
          eve.cancelable && eve.preventDefault && eve.preventDefault();
          now = Date.now();
          if (now - lastMove < 15)
            return false;
          lastMove = now;
        } else {
          this_2.selectionempty();
        }
        argform = this_2.arg.form;
        iW = PNW * (eveclientX - disX);
        iH = PNH * (eveclientY - disY);
        drawWH = this_2.drawfun(argform, iW, iH, this_2.arg.proportional[0], MaxW, MaxH);
        iW = drawWH[0];
        iH = drawWH[1];
        this_2.amend(iW, iH, formParent, strLL, strTT);
        this_2.formAllW = iW;
        this_2.formAllH = iH;
        iW = this_2.formW = iW - this_2.Mdouble;
        iH = this_2.formH = iH - this_2.Mdouble;
        argform.style.width = iW + "px", argform.style.height = iH + "px";
        this_2.MovePhoto(true, 0, 0);
        return false;
      };
    },
    defaultShear: function() {
      this.arg.Shearbar.style.display = "none";
      typeof this.MoveDivEve === "function" && this.MoveDivEve();
      typeof this.zoomEve === "function" && this.zoomEve();
      this.arg.ImgMain.style.cssText = this.arg.ImgDom.style.cssText = "";
      this.arg = this.ImgUrl = this.formW = this.formH = this.formAllW = this.formAllH = this.drawfun = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.Border = this.Mdouble = this.ImgScales = this.Min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = this.HTML5.PhotoHTML5True = false;
      this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0;
      this.preview.isW = [];
      this.preview.isH = [];
      this.ImgRotateFun = function(W, H) {
        return [W, H];
      };
    },
    SendUserMsg: function(msg, n, p, b, c, i, k, f) {
      this.arg.black.style.zIndex = i ? 199 : 99;
      this.pointhandle(n, 5, msg, p, b, c, f);
      k ? this.arg.Shearbar.style.display = "none" : this.arg.Shearbar.style.display = "";
    },
    again: function() {
      this.arg.SelectBox.style.visibility = "visible";
      this.arg.Shearbar.style.display = "none";
      this.runImgUrl = false;
      this.HTML5.effectCache = {};
      this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = false;
      this.arg.ImgDom.src = this.arg.ImgMain.src = this.arg.relativeUrl + "images/default.gif";
    },
    destroy: function() {
      if (this._destroyed)
        return;
      this._destroyed = true;
      var root = this.dom && this.dom.root, wrap;
      if (this.preview && typeof this.preview.close_ === "function") {
        this.preview.close_();
      }
      if (typeof this.closeCamera === "function") {
        this.closeCamera();
      }
      if (this.HTML5 && this.HTML5.BOLBID && this.HTML5.URL) {
        this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
        this.HTML5.BOLBID = false;
      }
      if (root) {
        wrap = root.parentNode;
        if (wrap && wrap.parentNode && hasClass(wrap, "sp-widget")) {
          wrap.parentNode.removeChild(wrap);
        }
      }
      this._events = {};
    },
    renderComplete: function(serverdata) {
      var scope = this.arg.scope, point = scope.childNodes[0], complete = document.createElement("div"), length = serverdata.length, creatImg, completeA, mobileRoot, widget, this_2 = this, i;
      point && point.className === "point" && scope.removeChild(point);
      complete.className = "sp-complete";
      complete.style.height = this.arg.scopeHeight + "px";
      complete.style.minHeight = this.arg.scopeHeight + "px";
      if (this.arg.mobileUI) {
        mobileRoot = scope.parentNode.parentNode;
        widget = mobileRoot && mobileRoot.parentNode;
        mobileRoot.appendChild(complete);
        addClass(widget, "sp-completed");
      } else {
        scope.insertBefore(complete, scope.childNodes[0]);
      }
      for (i = 0; i < length; i++) {
        creatImg = document.createElement("img");
        complete.appendChild(creatImg);
        creatImg.src = resolveUrl(this.arg.relativeUrl, serverdata[i]["ImgUrl"]);
      }
      this.HTML5.EffectsReturn();
      this.HTML5.BOLBID && this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
      creatImg = document.createElement("DIV");
      creatImg.className = "sp-complete-txt";
      creatImg.innerHTML = "<strong><i></i>\u606D\u559C\u4F60\uFF01\u622A\u56FE\u6210\u529F</strong><p>\u4EE5\u4E0A\u662F\u4F60\u56FE\u7247\u7684" + length + '\u79CD\u5C3A\u5BF8</p><a href="javascript:;" class="sp-complete-a">\u5B8C\u6210</a>';
      complete.appendChild(creatImg);
      completeA = complete.getElementsByTagName("a")[0];
      this.preview.close_();
      completeA.onclick = function() {
        completeA.onclick = null;
        complete.parentNode.removeChild(complete);
        if (this_2.arg.mobileUI && this_2.dom && this_2.dom.root) {
          removeClass(this_2.dom.root.parentNode, "sp-completed");
        }
        this_2.again();
        this_2.pointhandle(3e3, 10, "\u622A\u56FE\u5B8C\u6210\uFF01\u5DF2\u8FD4\u56DE\uFF01", 2, "#fbeb61", "#3a414c");
      };
    },
    CoordinateData: function() {
      var SendPHPSmaller = function(W, H, P2) {
        if (W < 1) {
          W = 1;
          H = Math.round(1 / P2);
        }
        if (H < 1) {
          H = 1;
          W = Math.round(P2);
        }
        return [W, H];
      }, SendArry = {}, R = {
        1: 270,
        2: 180,
        3: 90,
        "90": 270,
        "180": 180,
        "270": 90
      }[this.rotate] || (R = this.rotate), XYWHP = this.ImgOWidth / (R % 180 === 0 ? this.ImgWidth : this.ImgHeight), imgRect, formRect, scaleX, scaleY, P, Smaller;
      SendArry.R = R;
      SendArry.X = Math.round((Math.abs(this.ImgDomL) - this.Border) * XYWHP);
      SendArry.Y = Math.round((Math.abs(this.ImgDomT) - this.Border) * XYWHP);
      if (R === 0 && this.arg.ImgMain && this.arg.form && this.arg.ImgMain.getBoundingClientRect && this.arg.form.getBoundingClientRect) {
        imgRect = this.arg.ImgMain.getBoundingClientRect();
        formRect = this.arg.form.getBoundingClientRect();
        if (imgRect.width > 0 && imgRect.height > 0 && formRect.width > 0 && formRect.height > 0) {
          scaleX = this.ImgOWidth / imgRect.width;
          scaleY = this.ImgOHeight / imgRect.height;
          SendArry.X = Math.round((formRect.left - imgRect.left) * scaleX);
          SendArry.Y = Math.round((formRect.top - imgRect.top) * scaleY);
          SendArry.IW = Math.round(formRect.width * scaleX);
          SendArry.IH = Math.round(formRect.height * scaleY);
        }
      }
      SendArry.P = this.arg.proportional[0];
      P = this.formAllW / this.formAllH;
      Smaller = SendPHPSmaller(SendArry.IW || Math.round(this.formAllW * XYWHP), SendArry.IH || Math.round(this.formAllH * XYWHP), P);
      SendArry.IW = Smaller[0];
      SendArry.IH = Smaller[1];
      Smaller = SendPHPSmaller(this.formAllW, this.formAllH, P);
      SendArry.FW = Smaller[0];
      SendArry.FH = Smaller[1];
      return SendArry;
    },
    ExtendSubmitData: function(postArgs, SendArry, photoBlob) {
      var data = {}, key;
      if (Object.prototype.toString.call(postArgs) === "[object Object]") {
        for (key in postArgs) {
          if (Object.prototype.hasOwnProperty.call(postArgs, key)) {
            data[key] = postArgs[key];
          }
        }
      }
      data.ShearPhotoIW = SendArry.IW;
      data.ShearPhotoIH = SendArry.IH;
      data.ShearPhotoFW = SendArry.FW;
      data.ShearPhotoFH = SendArry.FH;
      data.ShearPhotoP = SendArry.P;
      data.UpFile = photoBlob;
      return data;
    },
    ApplySubmitData: function(submitData, SendArry) {
      var fields = {
        ShearPhotoIW: "IW",
        ShearPhotoIH: "IH",
        ShearPhotoFW: "FW",
        ShearPhotoFH: "FH",
        ShearPhotoP: "P"
      }, key, value;
      if (Object.prototype.toString.call(submitData) !== "[object Object]")
        return;
      for (key in fields) {
        if (Object.prototype.hasOwnProperty.call(fields, key) && submitData[key] !== void 0) {
          value = parseFloat(submitData[key]);
          if (!isNaN(value))
            SendArry[fields[key]] = value;
        }
      }
      SendArry.IW = Math.max(1, Math.round(SendArry.IW));
      SendArry.IH = Math.max(1, Math.round(SendArry.IH));
      SendArry.FW = Math.max(1, Math.round(SendArry.FW));
      SendArry.FH = Math.max(1, Math.round(SendArry.FH));
    },
    SendPHP: function(postArgs) {
      if (!this.arg.uploadUrl) {
        this.SendUserMsg("\u8BF7\u5148\u5728 init \u7684 uploadUrl \u4E2D\u914D\u7F6E\u622A\u56FE\u63A5\u53E3\u5730\u5740", 3e3, 1, "#fbeb61", "#3a414c", false);
        return;
      }
      if (this.HTML5.lock) {
        this.SendUserMsg("\u7279\u6548\u5904\u7406\u4E2D\uFF0C\u8BF7\u7A0D\u7B49...", 1500, 1, "#fbeb61", "#3a414c", false);
        return;
      }
      var this_2 = this, SendArry, HTML5 = this.HTML5, ResultData, submitData;
      this.SendUserMsg("\u6B63\u5728\u4E3A\u4F60\u5904\u7406\u622A\u56FE\uFF0C\u7A0D\u7B49...", 0, 2, "#fbeb61", "#3a414c", true, true, function() {
        try {
          HTML5.BOLBID && HTML5.URL.revokeObjectURL(HTML5.BOLBID);
          SendArry = this_2.CoordinateData();
          var photoBlob = HTML5.CanvasBlob(SendArry, this_2);
          submitData = this_2.ExtendSubmitData(postArgs, SendArry, photoBlob);
          if (typeof this_2.arg.beforeSubmit === "function") {
            var hookResult = this_2.arg.beforeSubmit(submitData, this_2);
            if (hookResult === false) {
              this_2.SendUserMsg("\u5DF2\u53D6\u6D88\u63D0\u4EA4", 1500, 1, "#fbeb61", "#3a414c", false);
              return;
            }
            if (hookResult && typeof hookResult === "object") {
              submitData = hookResult;
            }
          }
          this_2.ApplySubmitData(submitData, SendArry);
          var finalBlob = null;
          if (submitData.UpFile && submitData.UpFile !== photoBlob && Object.prototype.toString.call(submitData.UpFile) === "[object Blob]") {
            finalBlob = submitData.UpFile;
          }
          ResultData = HTML5.CanvasImg(SendArry, submitData, this_2, finalBlob);
        } catch (e) {
          this_2.SendUserMsg("\u9519\u8BEF\uFF1A\u5207\u5272\u56FE\u7247\u65F6\u4E25\u91CD\u62A5\u9519,\u8BF7\u66F4\u6362\u6D4F\u89C8\u5668\u8BD5\u8BD5\uFF0C\u6216\u8005\u6362\u5F20\u56FE\u7247", 5e3, 0, "#f4102b", "#fff", false);
          return;
        }
        this_2.MyAjax.carry({
          url: this_2.arg.uploadUrl,
          data: ResultData,
          type: "POST",
          timeout: 9e4,
          async: true,
          lock: true,
          complete: false,
          success: function(serverdata) {
            serverdata = window2.ShearPhoto.JsonString.StringToJson(serverdata);
            if (serverdata === false) {
              this_2.SendUserMsg("\u9519\u8BEF\uFF1A\u8BF7\u4FDD\u8BC1\u540E\u7AEF\u73AF\u5883\u8FD0\u884C\u6B63\u5E38", 5e3, 0, "#f4102b", "#fff", false);
              return;
            }
            if (serverdata["erro"]) {
              this_2.SendUserMsg("\u9519\u8BEF\uFF1A" + serverdata["erro"], 5e3, 0, "#f4102b", "#fff", false);
              return;
            }
            this_2.runImgUrl = false;
            if (typeof this_2.complete === "function") {
              this_2.complete(serverdata);
            } else {
              this_2.renderComplete(serverdata);
            }
            this_2.emit("complete", serverdata);
            delete this_2.HTML5.Images;
          },
          error: function(ErroMsg) {
            this_2.SendUserMsg("\u9519\u8BEF\uFF1A\u8FDE\u63A5\u540E\u7AEF\u5931\u8D25\uFF0C\u53EF\u80FD\u539F\u56E0\uFF0C\u8D85\u65F6\uFF01\u6216\u8005\u540E\u7AEF\u73AF\u5883\u65E0\u6CD5\u8FD0\u884C", 5e3, 0, "#f4102b", "#fff", false);
          },
          cache: false
        });
      });
    },
    DivDown: function(a) {
      var this_2 = this, PNW = 1, PNH = 1, strLL = "NO", strTT = "NO", MaxW, MaxH, W, H, formParentoffsetLeft, formParent, formParentoffsetTop;
      return function(event) {
        var eventbutton = event.button, typebutton = typeof eventbutton, clientX, clientY;
        event.preventDefault && event.preventDefault();
        if (typebutton !== "number") {
          this_2.eveMold = ["touchstart", "touchmove", "touchend", function(events, clientXY) {
            return events.touches[0][clientXY];
          }];
          clientX = event.touches[0].clientX;
          clientY = event.touches[0].clientY;
        } else {
          this_2.eveMold = ["mousedown", "mousemove", "mouseup", function(events, clientXY) {
            return events[clientXY];
          }];
          clientX = event.clientX;
          clientY = event.clientY;
        }
        if (eventbutton < 2 || typebutton !== "number") {
          W = this_2.formAllW, H = this_2.formAllH, formParent = this_2.formParent, formParentoffsetLeft = this_2.formLeft, formParentoffsetTop = this_2.formTop;
          switch (a) {
            case "BottomRight":
              MaxW = this_2.relatW - formParentoffsetLeft, MaxH = this_2.relatH - formParentoffsetTop;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setWHfalse;
              this_2.PointerShape("nw-resize");
              break;
            case "TopRight":
              PNH = -1;
              strTT = "TT";
              MaxW = this_2.relatW - formParentoffsetLeft, MaxH = formParentoffsetTop + this_2.formAllH;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setWHfalse;
              this_2.PointerShape("ne-resize");
              break;
            case "Bottomleft":
              PNW = -1;
              strLL = "LL";
              MaxW = formParentoffsetLeft + this_2.formAllW;
              MaxH = this_2.relatH - formParentoffsetTop;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setWHfalse;
              this_2.PointerShape("ne-resize");
              break;
            case "Topleft":
              PNH = PNW = -1;
              strLL = "LL";
              strTT = "TT";
              MaxW = formParentoffsetLeft + this_2.formAllW;
              MaxH = formParentoffsetTop + this_2.formAllH;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setWHfalse;
              this_2.PointerShape("nw-resize");
              break;
            case "Topmiddle":
              strLL = "ML";
              var MaxWA = formParentoffsetLeft, MaxWB = this_2.relatW - MaxWA - this_2.formAllW;
              MaxW = Math.min(MaxWA, MaxWB) * 2 + this_2.formAllW;
              strTT = "TT";
              MaxH = formParentoffsetTop + this_2.formAllH;
              PNH = -1;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setHfalse;
              this_2.PointerShape("n-resize");
              break;
            case "leftmiddle":
              PNH = PNW = -1;
              MaxW = formParentoffsetLeft + this_2.formAllW;
              var MaxHA = formParentoffsetTop, MaxHB = this_2.relatH - MaxHA - this_2.formAllH;
              MaxH = Math.min(MaxHA, MaxHB) * 2 + this_2.formAllH;
              strTT = "MT";
              strLL = "LL";
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setWtrue : this_2.drawfun = this_2.setWfalse;
              this_2.PointerShape("e-resize");
              break;
            case "Rightmiddle":
              MaxW = this_2.relatW - formParentoffsetLeft;
              var MaxHA = formParentoffsetTop, MaxHB = this_2.relatH - MaxHA - this_2.formAllH;
              MaxH = Math.min(MaxHA, MaxHB) * 2 + this_2.formAllH;
              strTT = "MT";
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setWtrue : this_2.drawfun = this_2.setWfalse;
              this_2.PointerShape("e-resize");
              break;
            case "Bottommiddle":
              var MaxWA = formParentoffsetLeft, MaxWB = this_2.relatW - MaxWA - this_2.formAllW;
              MaxW = Math.min(MaxWA, MaxWB) * 2 + this_2.formAllW;
              MaxH = this_2.relatH - formParentoffsetTop;
              this_2.arg.proportional[0] ? this_2.drawfun = this_2.setHtrue : this_2.drawfun = this_2.setHfalse;
              strLL = "ML";
              this_2.PointerShape("n-resize");
              break;
          }
          var disX = clientX - PNW * W, disY = clientY - PNH * H;
          typeof this_2.DomMoveEve === "function" && this_2.delEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
          this_2.DomMoveEve = this_2.DomMove(this_2, this, disX, disY, PNW, PNH, formParent, MaxW, MaxH, strLL, strTT);
          this_2.addEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
        } else {
          this_2.DomUp(this)();
        }
        return false;
      };
    }
  };
  window2.ShearPhoto.MINGGE = function(a) {
    if (typeof a !== "function")
      return;
    if (document.readyState !== "loading") {
      a();
      return;
    }
    var c = function() {
      document.removeEventListener("DOMContentLoaded", c, false);
      a();
    };
    document.addEventListener("DOMContentLoaded", c, false);
  };
  window2.ShearPhoto.MoveDiv = function() {
    this.arg = new Array(), this.ReckonWH = this.DivW = this.DivH = this.selectionempty = this.DivDownEVe = this.DomMoveEve = this.DomUpEve = this.eveMold = false;
  };
  window2.ShearPhoto.MoveDiv.prototype = {
    ZeroSetting: function() {
      var getLT = this.HTML5.getLT(this.arg.form), left = parseFloat(getLT[0]), top = parseFloat(getLT[1]), size = this._size_(window2, true), leftfun = function() {
      }, topfun = function() {
      }, tf = false;
      if (!isNaN(left)) {
        tf = true;
        this.HTML5.setL(this.arg.form, 0);
        leftfun = function(a, b) {
          a < 0 && (a = 0);
          this_.HTML5.setL(b, left - a + "px");
        };
      }
      if (!isNaN(top)) {
        tf = true;
        this.HTML5.setT(this.arg.form, 0);
        topfun = function(a, b) {
          a < 0 && (a = 0);
          this_.HTML5.setT(b, top - a + "px");
        };
      }
      if (tf === true) {
        var size2 = this._size_(window2, true);
        leftfun(size.W - size2.W, this.arg.form);
        topfun(size.H - size2.H, this.arg.form);
      }
    },
    reckon: function(obj, se) {
      this._size_(obj);
      var this_2 = this;
      if (se === true) {
        var addfun = function() {
          this_2.ZeroSetting();
          this_2._size_(obj);
          this_2.arg.MoveWidth = this_2.ReckonWH.W;
          this_2.arg.MoveHeight = this_2.ReckonWH.H;
          this_2.SetCenter(this_2.arg);
        };
        this.addEvent(window2, "resize", addfun);
      }
    },
    _size_: function(obj, t) {
      var w, h, ReckonWH;
      if (obj === window2) {
        var DE = document.documentElement;
        w = DE.clientWidth;
        h = DE.clientHeight;
        ReckonWH = {
          W: Math.max(DE.scrollWidth, w),
          H: Math.max(DE.scrollHeight, h),
          CW: w,
          CH: h
        };
      } else {
        w = obj.offsetWidth;
        h = obj.offsetHeight;
        ReckonWH = {
          W: w,
          H: h,
          CW: w,
          CH: h
        };
      }
      if (t === true)
        return ReckonWH;
      this.ReckonWH = ReckonWH;
    },
    DomUp: function(dom) {
      var this_2 = this;
      return function() {
        typeof this_2.DomMoveEve === "function" && this_2.delEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
        if (typeof this_2.DomUpEve === "function") {
          this_2.delEvent(document, this_2.eveMold[2], this_2.DomUpEve);
          this_2.delEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
          this_2.delEvent(window2, "blur", this_2.DomUpEve);
        }
        return false;
      };
    },
    DivWHFun: function() {
      this.DivW = this.arg.form.offsetWidth;
      this.DivH = this.arg.form.offsetHeight;
    },
    DomMove: function(this_2, dom, disX, disY, formLeft, formTop) {
      var argform = this_2.arg.form, DivW = this_2.DivW, DivH = this_2.DivH, MoveScale, MoveFun = function() {
      }, shifting = this_2.arg.shifting = Object.prototype.toString.call(this_2.arg.shifting) === "[object Array]" && this_2.arg.shifting.length > 1 ? this_2.arg.shifting : new Array(0, 0), argMoveWidth = this_2.arg.MoveWidth - shifting[0], argMoveHeight = this_2.arg.MoveHeight - shifting[1];
      if (typeof this_2.DomUpEve === "function") {
        this_2.delEvent(document, this_2.eveMold[2], this_2.DomUpEve);
        this_2.delEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
        this_2.delEvent(window2, "blur", this_2.DomUpEve);
      }
      this_2.DomUpEve = this_2.DomUp(dom);
      this_2.addEvent(document, this_2.eveMold[2], this_2.DomUpEve);
      this_2.addEvent(window2, this_2.eveMold[2], this_2.DomUpEve);
      this_2.addEvent(window2, "blur", this_2.DomUpEve);
      var maxL = argMoveWidth - DivW, maxT = argMoveHeight - DivH, iL, iT, eveclientX, eveclientY, lastMove = 0, now;
      typeof this_2.arg.MoveFun === "function" && (MoveFun = this_2.arg.MoveFun);
      MoveScale = [maxL, maxT];
      return function(eve) {
        if (this_2.pinchActive)
          return false;
        if (eve.button > 1) {
          this_2.DomUp(this)();
          return false;
        }
        eveclientX = this_2.eveMold[3](eve, "clientX"), eveclientY = this_2.eveMold[3](eve, "clientY");
        if (eve.touches) {
          eve.cancelable && eve.preventDefault && eve.preventDefault();
          now = Date.now();
          if (now - lastMove < 15)
            return false;
          lastMove = now;
        } else {
          this_2.selectionempty();
        }
        iL = eveclientX - disX;
        iT = eveclientY - disY;
        iL = iL < -shifting[0] ? -shifting[0] : iL;
        iL = iL > maxL ? maxL : iL;
        iT = iT < -shifting[1] ? -shifting[1] : iT;
        iT = iT > maxT ? maxT : iT;
        this_2.HTML5.setLT(argform, iL + "px", iT + "px");
        MoveFun(iL, iT, MoveScale);
        return false;
      };
    },
    DivDown: function() {
      var this_2 = this;
      return function(event) {
        var eventbutton = event.button, typebutton = typeof eventbutton, clientX, clientY;
        event.preventDefault && event.preventDefault();
        if (typebutton !== "number") {
          this_2.eveMold = ["touchstart", "touchmove", "touchend", function(events, clientXY) {
            return events.touches[0][clientXY];
          }];
          clientX = event.touches[0].clientX;
          clientY = event.touches[0].clientY;
        } else {
          this_2.eveMold = ["mousedown", "mousemove", "mouseup", function(events, clientXY) {
            return events[clientXY];
          }];
          clientX = event.clientX;
          clientY = event.clientY;
        }
        if (eventbutton < 2 || typebutton !== "number") {
          var getLT = this_2.HTML5.getLT(this_2.arg.form), formLeft = parseFloat(getLT[0]), formTop = parseFloat(getLT[1]), disX = clientX - formLeft, disY = clientY - formTop;
          typeof this_2.arg.DivDownFun === "function" && this_2.arg.DivDownFun(this_2);
          typeof this_2.DomMoveEve === "function" && this_2.delEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
          this_2.DomMoveEve = this_2.DomMove(this_2, this, disX, disY, formLeft, formTop);
          this_2.addEvent(document, this_2.eveMold[1], this_2.DomMoveEve);
        } else {
          this_2.DomUp(this)();
        }
        return false;
      };
    },
    ShearPhotoDown: function(obj, fun) {
      this.addEvent(obj, "mousedown", fun);
      this.addEvent(obj, "touchstart", fun);
    },
    delShearPhotoDown: function(obj, fun) {
      this.delEvent(obj, "mousedown", fun);
      this.delEvent(obj, "touchstart", fun);
    },
    et: function() {
      var cursor = this.arg.cursor || "move";
      for (var i = 0; i < this.arg.to.length; i++) {
        if (typeof this.DivDownEVe !== "function") {
          this.DivDownEVe = this.DivDown();
        } else {
          this.delShearPhotoDown(this.arg.to[i], this.DivDownEVe);
        }
        this.ShearPhotoDown(this.arg.to[i], this.DivDownEVe);
        this.arg.to[i].style["cursor"] = cursor;
      }
    },
    delDownEve: function() {
      for (var i = 0; i < this.arg.to.length; i++) {
        if (typeof this.DivDownEVe === "function") {
          this.delShearPhotoDown(this.arg.to[i], this.DivDownEVe);
        }
      }
    },
    setdiv: function(argform, CW, CH, arg) {
      if (typeof arg.centerFront === "function") {
        var CWCH = arg.centerFront();
        CW = CWCH[0];
        CH = CWCH[1];
      }
      var DivT = Math.round((CH - this.DivH) * 0.5);
      DivT = DivT < 0 ? 0 : DivT;
      var DivL = Math.round((CW - this.DivW) * 0.5);
      DivL = DivL < 0 ? 0 : DivL;
      this.HTML5.setLT(argform, DivL + "px", DivT + "px");
      typeof arg.centerfun === "function" && arg.centerfun(DivL, DivT, this);
    },
    addEvent: function(obj, evetype, fun) {
      if (evetype === "touchmove" || evetype === "touchstart") {
        try {
          obj.addEventListener(evetype, fun, { passive: false });
          return;
        } catch (e) {
        }
      }
      obj.addEventListener(evetype, fun, false);
    },
    delEvent: function(obj, evetype, fun) {
      obj.removeEventListener(evetype, fun, false);
    },
    SetCenter: function(arg) {
      if (arg.center) {
        if (arg.center === 1) {
          var CW = this.ReckonWH.CW, CH = this.ReckonWH.CH;
        } else {
          var ReckonWH = this._size_(arg.center, true);
          var CW = ReckonWH.CW, CH = ReckonWH.CH;
        }
        this.setdiv(arg.form, CW, CH, arg);
      }
    },
    run: function(arg) {
      this.arg = arg;
      this.DivW = arg.form.offsetWidth;
      this.DivH = arg.form.offsetHeight;
      this.SetCenter(arg);
      typeof arg.zIndex === "number" && (arg.form.style.zIndex = arg.zIndex);
      this.et();
    }
  };
  window2.ShearPhoto.JsonString = {
    _json_: null,
    JsonToString: function(arr) {
      try {
        if (window2.JSON && window2.JSON.stringify) {
          return window2.JSON.stringify(arr);
        }
        this._json_ = new Array();
        this._read_(arr, true);
        var JsonJoin = this._json_.join("");
        JsonJoin = JsonJoin.replace(/,([\}\]])/g, function(a, b) {
          return b;
        });
        this._json_ = null;
        return JsonJoin;
      } catch (e) {
        alert("\u53D1\u751F\u9519\u8BEF\uFF0C\u9519\u8BEF\u4EE3\u7801--" + e);
        return "";
      }
    },
    StringToJson: function(arrtxt) {
      if (typeof arrtxt !== "string") {
        alert("\u8BF7\u4F20\u5165JSON\u5B57\u4E32\u7B26,\u770B\u6E05\u695Ademo.html\u662F\u600E\u4E48\u64CD\u4F5C\u7684");
        return;
      }
      try {
        var array;
        if (window2.JSON && window2.JSON.parse) {
          try {
            array = window2.JSON.parse(arrtxt);
          } catch (jsonError) {
            array = new Function("return (" + arrtxt + ")")();
          }
        } else {
          array = new Function("return (" + arrtxt + ")")();
        }
        var type = this._type_(array);
        if (type !== "[object Object]" && type !== "[object Array]") {
          alert("\u4E25\u91CD\u62A5\u9519\uFF1A\u540E\u7AEF\u6CA1\u8FD4\u56DE\u5230JSON\uFF0C\u800C\u662F\u4E00\u4E32\u65E0\u6548\u5B57\u7B26\u4E32\u3002\n\n\u4F60\u662F\u5728\u8C03\u8BD5\u5417\uFF1F\n\n\u90A3\u4E48\u6309\u786E\u5B9A\uFF0C\u67E5\u770B\u90A3\u4E32\u65E0\u6548\u5B57\u7B26\u4E32\u5427");
          alert(arrtxt);
          return false;
        }
        return array;
      } catch (e) {
        alert("\u4E25\u91CD\u62A5\u9519\uFF1A\u540E\u7AEF\u6CA1\u8FD4\u56DE\u5230JSON\uFF0C\u800C\u662F\u4E00\u4E32\u65E0\u6548\u5B57\u7B26\u4E32\u3002\n\n\u4F60\u662F\u5728\u8C03\u8BD5\u5417\uFF1F\n\n\u90A3\u4E48\u6309\u786E\u5B9A\uFF0C\u67E5\u770B\u90A3\u4E32\u65E0\u6548\u5B57\u7B26\u4E32\u5427");
        alert(arrtxt);
        return false;
      }
    },
    _type_: function(arr) {
      if (typeof arr.nodeType === "number")
        return "[object document]";
      var Types = Object.prototype.toString.call(arr);
      return Types;
    },
    _addjson_: function(types, txt, txt2, TrueFalse) {
      var run = {
        "[object Object]": txt,
        "[object Array]": txt2
      };
      this._json_.push(run[types]);
    },
    _addstring_: function(parameter) {
      var of = typeof parameter;
      if (of === "string")
        return '"' + parameter + '"';
      else if (of === "number")
        return parameter;
      var types = this._type_(parameter);
      if (types === "[object Object]" || types === "[object Array]") {
        return false;
      } else
        return '""';
    },
    _read_: function(arr, TrueFalse) {
      var types = this._type_(arr);
      if (TrueFalse && types !== "[object Object]" && types !== "[object Array]") {
        alert("\u4F60\u4F20\u5165\u4E0D\u662F\u6570\u7EC4\u6216JSON,\u770B\u6E05\u695Ademo.html\u662F\u600E\u4E48\u64CD\u4F5C\u7684");
        this._json_ = null;
        return false;
      }
      this._addjson_(types, "{", "[", TrueFalse);
      for (var a in arr) {
        if (typeof arr.constructor.prototype[a] === "undefined") {
          var ArrA = this._addstring_(arr[a]);
          if (typeof ArrA !== "boolean") {
            this._addjson_(types, '"' + a + '":' + ArrA + ",", ArrA + ",");
          } else {
            this._addjson_(types, '"' + a + '":', "");
            this._read_(arr[a], false);
          }
        }
      }
      TrueFalse = TrueFalse ? "" : ",";
      this._addjson_(types, "}" + TrueFalse, "]" + TrueFalse);
    }
  };
  window2.ShearPhoto.MyAjax = function() {
    this.serverdata = this.erromsg = this.timeout = this.stop = this.xmlhttp = false;
    this.transit = true;
  };
  window2.ShearPhoto.MyAjax.prototype.handle = function(xmlhttp, arg) {
    if (4 == xmlhttp.readyState) {
      if (this.stop === true)
        return;
      this.transit = true;
      if (arg.timeout && arg.async) {
        clearTimeout(this.timeout);
        this.timeout = false;
      }
      if (200 == xmlhttp.status) {
        var responseText = this.serverdata = xmlhttp.responseText.replace(/(^\s*)|(\s*$)/g, "");
        typeof arg.success === "function" && arg.success(responseText);
      } else {
        this.erromsg = xmlhttp.status;
        typeof arg.error === "function" && arg.error(xmlhttp.status);
      }
    } else {
      if (0 == xmlhttp.readyState) {
        if (this.stop === true)
          return;
        if (arg.timeout && arg.async) {
          clearTimeout(this.timeout);
          this.timeout = false;
        }
        this.erromsg = xmlhttp.readyState;
        this.transit = true;
        typeof arg.error === "function" && arg.error(xmlhttp.readyState);
      }
    }
  };
  window2.ShearPhoto.MyAjax.prototype.out = function(arg) {
    this.transit = true;
    this.erromsg = 504;
    this.stop = true;
    typeof arg.error === "function" && arg.error(504);
  };
  window2.ShearPhoto.MyAjax.prototype.carry = function(arg) {
    if (arg.lock && !this.transit)
      return false;
    this.transit = false;
    this.stop = this.erromsg = false;
    var xmlhttp = new XMLHttpRequest();
    arg.type = arg.type.toUpperCase();
    var ContentType = function() {
    };
    if (typeof arg.data === "string") {
      arg.data = arg.data.replace(/(^\s*)|(\s*$)/g, "");
      ContentType = function() {
        xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
      };
    } else {
      if (Object.prototype.toString.call(arg.data) !== "[object FormData]") {
        arg.data = "";
        ContentType = function() {
          xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
        };
      } else {
        typeof arg.progress === "function" && xmlhttp.upload.addEventListener("progress", arg.progress, false);
        arg.type = "POST";
      }
    }
    var SendArg = arg.data == "" ? [null, ""] : [arg.data, "?" + arg.data];
    var self = this;
    typeof arg.complete === "function" && arg.complete();
    arg.timeout && arg.async && (this.timeout = setTimeout(function() {
      self.out(arg);
    }, arg.timeout));
    if (arg.async === true) {
      xmlhttp.onreadystatechange = function() {
        self.handle(xmlhttp, arg);
      };
    }
    try {
      switch (arg.type) {
        case "POST":
          xmlhttp.open("POST", arg.url, arg.async);
          ContentType();
          break;
        default:
          xmlhttp.open("GET", arg.url + SendArg[1], arg.async);
          arg.cache === true || xmlhttp.setRequestHeader("If-Modified-Since", "0");
          break;
      }
    } catch (e2) {
      this.erromsg = 505;
      if (arg.timeout && arg.async) {
        clearTimeout(this.timeout);
        this.timeout = false;
      }
      this.transit = true;
      typeof arg.error === "function" && arg.error(505);
      return;
    }
    xmlhttp.send(SendArg[0]);
    if (arg.async === false) {
      self.handle(xmlhttp, arg);
    }
  };
  window2.ShearPhoto.frameUpImg = function(options) {
    this.FORM = options.FORM;
    this.upfile = this.FORM.UpFile;
    this.options = options;
    this.upfileclick = false;
    typeof options.erro !== "function" && (options.erro = function() {
    });
    this.parentNodes = this.upfile.parentNode;
  };
  window2.ShearPhoto.frameUpImg.prototype = {
    inArray: function(elem, array) {
      if (array.indexOf) {
        return array.indexOf(elem);
      }
      for (var i = 0, length = array.length; i < length; i++) {
        if (array[i] === elem) {
          return i;
        }
      }
      return -1;
    },
    DelCreateUpfile: function() {
      var change = this.upfile.onchange;
      this.upfile.onchange = this.upfile.onclick = null;
      this.parentNodes.removeChild(this.upfile);
      var inputfile = document.createElement("input");
      inputfile.setAttribute("type", "file");
      inputfile.setAttribute("name", "UpFile");
      this.parentNodes.appendChild(inputfile);
      this.upfile = inputfile;
      this.upfile.onchange = change;
      this.upfile.onclick = this.upfileclick;
    },
    Upsubmit: function(upfile) {
      try {
        var filestype = upfile.value.split(".");
        filestype = Object.prototype.toString.call(filestype) === "[object Array]" ? filestype[filestype.length - 1] : "";
        if (this.inArray(filestype.toLowerCase(), this.options.UpType) == -1) {
          this.DelCreateUpfile();
          this.options.erro("\u8BF7\u9009\u62E9\u6B63\u786E\u56FE\u7247\u7C7B\u578B");
          return;
        }
        var files = upfile.files, type;
        if (!files || !window2.FileReader) {
          this.DelCreateUpfile();
          this.options.erro("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301 HTML5 \u4E0A\u4F20\uFF0C\u8BF7\u5347\u7EA7\u6D4F\u89C8\u5668");
          return;
        }
        files = files[0];
        files.type && (type = files.type === "image/gif" ? "image/jpeg" : files.type, this.options.HTML5.ImagesType = type);
        if (files.size <= 0) {
          this.DelCreateUpfile();
          this.options.erro("\u9519\u8BEF\uFF1A\u4E0D\u80FD\u9009\u62E9\u7A7A\u5B57\u8282\u6587\u4EF6");
          return;
        }
        if (files.size > this.options.HTML5FilesSize * 1024 * 1024) {
          this.DelCreateUpfile();
          this.options.erro("\u9519\u8BEF\uFF1AHTML5\u4E0A\u4F20\u4E0D\u80FD\u5927\u4E8E" + this.options.HTML5FilesSize + "M");
          return;
        }
        var this_2 = this;
        typeof this.options.preced === "function" && this.options.preced(function() {
          var reader = new FileReader();
          reader.onload = function() {
            this_2.DelCreateUpfile();
            this_2.options.HTML5.zipImg(this.result, this_2.options.HTML5ZIP, type, function(DataUrl) {
              typeof this_2.fun === "function" && this_2.fun({
                success: DataUrl
              }, true);
              reader = null;
            });
          };
          reader.readAsDataURL(files);
        });
      } catch (e) {
        this.DelCreateUpfile();
        this.options.erro("\u4F60\u9009\u62E9\u4E86\u975E\u56FE\u7247\u7C7B\u578B\uFF0C\u6216 \u56FE\u7247\u8DEF\u5F84\u6709\u8BEF");
        return;
      }
    },
    run: function(fun) {
      var this_2 = this;
      this.fun = fun;
      this.upfile.onclick = this.upfileclick = function() {
        typeof this_2.options.fileClick === "function" && this_2.options.fileClick();
      };
      this.upfile.onchange = function() {
        if (this.value == "")
          return false;
        this.onclick = function() {
          return false;
        };
        this_2.Upsubmit(this);
      };
    }
  };
  window2.ShearPhoto.Camera = function(container, options) {
    this.container = container;
    this.options = options || {};
    this.stream = null;
    this.video = null;
    this.facingMode = this.options.facingMode || "user";
  };
  window2.ShearPhoto.Camera.prototype = {
    open: function(callback) {
      var this_2 = this, video;
      callback = typeof callback === "function" ? callback : function() {
      };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        callback(new Error("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301 H5 \u62CD\u7167\uFF0C\u8BF7\u5347\u7EA7\u6D4F\u89C8\u5668"));
        return;
      }
      if (!this.container) {
        callback(new Error("\u62CD\u7167\u5BB9\u5668\u4E0D\u5B58\u5728"));
        return;
      }
      this.close();
      video = document.createElement("video");
      video.autoplay = true;
      video.muted = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.style.width = "100%";
      video.style.height = "100%";
      video.style.objectFit = "contain";
      video.style.background = "#000";
      this.container.appendChild(video);
      this.video = video;
      navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: this.options.width || 1280 },
          height: { ideal: this.options.height || 960 },
          facingMode: this.facingMode
        },
        audio: false
      }).then(function(stream) {
        this_2.stream = stream;
        if ("srcObject" in video) {
          video.srcObject = stream;
        } else {
          video.src = (window2.URL || window2.webkitURL).createObjectURL(stream);
        }
        var setStageRatio = function() {
          if (video.videoWidth && video.videoHeight && this_2.container.parentNode) {
            this_2.container.parentNode.style.aspectRatio = video.videoWidth + " / " + video.videoHeight;
          }
        };
        video.onloadedmetadata = setStageRatio;
        setStageRatio();
        var playResult = video.play();
        if (playResult && typeof playResult["catch"] === "function") {
          playResult["catch"](function() {
          });
        }
        callback(null);
      })["catch"](function(err) {
        this_2.close();
        callback(err || new Error("\u6444\u50CF\u5934\u6253\u5F00\u5931\u8D25"));
      });
    },
    snap: function() {
      var video = this.video, w, h, max, scale, cw, ch, canvas, ctx;
      if (!video)
        return false;
      w = video.videoWidth || this.options.width || 640;
      h = video.videoHeight || this.options.height || 480;
      max = this.options.snapMax || 0;
      scale = max > 0 ? Math.min(1, max / Math.max(w, h)) : 1;
      cw = Math.round(w * scale);
      ch = Math.round(h * scale);
      canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      ctx = canvas.getContext("2d");
      if (this.options.mirror && this.facingMode === "user") {
        ctx.translate(cw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, cw, ch);
      return {
        dataURL: canvas.toDataURL(this.options.type || "image/jpeg", this.options.quality || 0.9),
        width: cw,
        height: ch
      };
    },
    switchCamera: function(callback) {
      this.facingMode = this.facingMode === "user" ? "environment" : "user";
      this.close();
      this.open(callback);
    },
    close: function() {
      var tracks, i;
      if (this.stream) {
        tracks = this.stream.getTracks ? this.stream.getTracks() : this.stream.getVideoTracks();
        for (i = 0; i < tracks.length; i++) {
          tracks[i].stop();
        }
        this.stream = null;
      }
      if (this.video) {
        if (this.video.parentNode)
          this.video.parentNode.removeChild(this.video);
        this.video = null;
      }
      if (this.container)
        this.container.innerHTML = "";
    }
  };
  window2.ShearPhoto.loadEffects = function(relativeUrl) {
    var SP = window2.ShearPhoto;
    if (SP.psLib)
      return Promise.resolve(SP);
    if (SP._effectsLoading)
      return SP._effectsLoading;
    SP._effectsLoading = new Promise(function(resolve, reject) {
      var script = document.createElement("script");
      script.async = true;
      script.src = relativeUrl + "js/alloyimage.js";
      script.onload = function() {
        if (SP.psLib) {
          resolve(SP);
        } else {
          reject(new Error("alloyimage.js \u52A0\u8F7D\u540E\u672A\u627E\u5230 psLib"));
        }
      };
      script.onerror = function() {
        reject(new Error("alloyimage.js \u52A0\u8F7D\u5931\u8D25\uFF1A" + script.src));
      };
      (document.head || document.body).appendChild(script);
    }).catch(function(error) {
      SP._effectsLoading = null;
      throw error;
    });
    return SP._effectsLoading;
  };
  window2.ShearPhoto.effectWorker = {
    worker: false,
    pending: {},
    uid: 0,
    supported: function() {
      return typeof Worker !== "undefined" && typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL;
    },
    get: function(relativeUrl) {
      if (this.worker)
        return this.worker;
      if (!this.supported())
        return false;
      try {
        var worker = new Worker(relativeUrl + "js/effects-worker.js"), self_ = this;
        worker.onmessage = function(event) {
          var data = event.data, task = self_.pending[data.id];
          if (!task)
            return;
          delete self_.pending[data.id];
          if (data.error) {
            task.reject(new Error(data.error));
          } else {
            task.resolve(data.blob);
          }
        };
        worker.onerror = function(event) {
          var id;
          for (id in self_.pending) {
            self_.pending[id].reject(new Error(event.message || "\u7279\u6548 Worker \u8FD0\u884C\u5931\u8D25"));
          }
          self_.pending = {};
          try {
            worker.terminate();
          } catch (error) {
          }
          self_.worker = false;
        };
        this.worker = worker;
        return worker;
      } catch (error) {
        this.worker = false;
        return false;
      }
    },
    apply: function(image, name, type, quality, relativeUrl) {
      var worker = this.get(relativeUrl);
      if (!worker)
        return Promise.reject(new Error("Worker \u4E0D\u53EF\u7528"));
      var self_ = this, id = ++this.uid;
      return createImageBitmap(image).then(function(bitmap) {
        return new Promise(function(resolve, reject) {
          if (self_.worker !== worker) {
            reject(new Error("Worker \u5DF2\u9000\u51FA"));
            return;
          }
          var timer = setTimeout(function() {
            if (self_.pending[id]) {
              delete self_.pending[id];
              reject(new Error("\u7279\u6548 Worker \u8D85\u65F6"));
            }
          }, 5e3);
          self_.pending[id] = {
            resolve: function(blob) {
              clearTimeout(timer);
              resolve(blob);
            },
            reject: function(error) {
              clearTimeout(timer);
              reject(error);
            }
          };
          try {
            worker.postMessage({
              id,
              name,
              type,
              quality,
              bitmap
            }, [bitmap]);
          } catch (error) {
            delete self_.pending[id];
            clearTimeout(timer);
            reject(error);
          }
        });
      });
    }
  };
})(window);
//# sourceMappingURL=ShearPhoto-8028b28b.js.map
