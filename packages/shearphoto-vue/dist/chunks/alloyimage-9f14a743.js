try {
  Array.prototype.del = function(a) {
    a.sort();
    for (var b = this.concat([]), c = a.length - 1; c >= 0; c--)
      b = b.slice(0, a[c]).concat(b.slice(a[c] + 1));
    return b;
  }, HTMLImageElement.prototype.loadOnce = function(a) {
    var b = 0;
    this.onload = function() {
      b || a.call(this, null), b++;
    };
  }, function(a) {
    var b = {
      lib: [],
      init: function() {
        this.require("config");
      },
      module: function(a2, b2) {
        this.lib[a2] = b2.call(null, this);
      },
      require: function(a2) {
        var b2 = this, c = document.createElement("script");
        document.body.appendChild(c), c.src = "./js/module/" + a2 + ".js", c.onload = c.onerror = function(a3) {
          b2.handlerror(a3);
        };
      },
      handlerror: function() {
      },
      destroySelf: function(b2) {
        throw delete ShearPhoto[a], Error(b2);
      },
      reflect: function(a2, b2, c) {
        return a2 = this.lib.config.getModuleName(a2), this.lib[a2].process(b2, c);
      },
      reflectEasy: function(a2) {
        return a2 = this.lib.config.getEasyFun(a2), this.lib.easy.getFun(a2);
      },
      add: function(a2, b2, c, d, e, f, g, h) {
        return this.lib.addLayer.add(a2, b2, c, d, e, f, g, h);
      },
      applyMatrix: function() {
      }
    };
    ShearPhoto[a] = function(b2, c, d) {
      if (!(this instanceof ShearPhoto[a]))
        return new ShearPhoto[a](b2, c, d);
      this.startTime = +new Date();
      var e = document.createElement("canvas"), f = e.getContext("2d"), imgWidth, imgHeight;
      isNaN(b2) ? (e.width = parseInt(b2.width), e.height = parseInt(b2.height), c = getComputedStyle(b2), imgWidth = parseInt(c.getPropertyValue("width")), imgHeight = parseInt(c.getPropertyValue("height")), isNaN(imgWidth) ? f.drawImage(b2, 0, 0) : f.drawImage(b2, 0, 0, imgWidth, imgHeight)) : (e.width = b2, e.height = c, f.fillStyle = d || "#fff", f.fillRect(0, 0, b2, c)), this.canvas = e, this.context = f, this.imgData = f.getImageData(0, 0, e.width, e.height), this.name = a + "_" + Math.random(), this.canvas.id = this.name, this.layers = [], b2 = document.createElement("canvas"), b2.width = e.width, b2.height = e.height;
    }, ShearPhoto[a].module = function(a2, c) {
      b.module(a2, c);
    }, ShearPhoto[a].dorsyMath = function() {
      return b.lib.dorsyMath;
    }, ShearPhoto[a].prototype = {
      act: function(a2) {
        var c = [], c = Array.prototype.slice.call(arguments, 1);
        return b.reflect(a2, this.imgData, c), this;
      },
      view: function(a2, b2, c, d, e) {
        var f = this.clone();
        return f.type = 1, this.addLayer(f, "\u6B63\u5E38", 0, 0), f.act(a2, b2, c, d, e), this;
      },
      excute: function() {
        var a2 = this.layers, b2 = a2.length;
        a2[b2 - 1] && 1 == a2[b2 - 1][0].type && (this.imgData = a2[b2 - 1][0].imgData, delete a2[b2 - 1]);
      },
      cancel: function() {
        var a2 = this.layers, b2 = a2.length;
        a2[b2 - 1] && 1 == a2[b2 - 1][0].type && delete a2[b2 - 1];
      },
      show: function(b2, c) {
        var d, e, f, g, h = new ShearPhoto[a](this.canvas.width, this.canvas.height);
        for (h.add(this, "\u6B63\u5E38", 0, 0, c), this.tempPsLib = h, d = 0; d < this.layers.length; d++)
          e = this.layers[d], f = e[0].layers, g = e[0], f[f.length - 1] && 1 == f[f.length - 1][0].type && (g = f[f.length - 1][0]), h.add(g, e[1], e[2], e[3], c);
        return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(h.imgData, 0, 0), b2 ? document.querySelector(b2).appendChild(this.canvas) : document.body.appendChild(this.canvas), this;
      },
      replace: function(a2) {
        return a2 && (a2.onload = function() {
        }, a2.src = this.save()), this;
      },
      add: function() {
        var a2, c, d, e, f, g = [];
        for (d = 0; d < arguments.length; d++)
          if (d)
            switch (typeof arguments[d]) {
              case "string":
                /\d+%/.test(arguments[d]) ? c = arguments[d].replace("%", "") : /[RGB]+/.test(arguments[d]) ? f = arguments[d] : a2 = arguments[d];
                break;
              case "number":
                g.push(arguments[d]);
                break;
              case "boolean":
                e = arguments[d];
            }
        return d = g[0] || 0, g = g[1] || 0, this.imgData = b.add(this.imgData, arguments[0].imgData, a2 || "\u6B63\u5E38", c / 100 || 1, d, g, e || false, f || "RGB"), this;
      },
      addLayer: function(a2, b2, c, d) {
        return this.layers.push([a2, b2, c, d]), this;
      },
      clone: function() {
        var b2 = new ShearPhoto[a](this.canvas.width, this.canvas.height);
        return b2.context.putImageData(this.imgData, 0, 0), b2.imgData = b2.context.getImageData(0, 0, this.canvas.width, this.canvas.height), b2;
      },
      swap: function(a2, b2) {
        var c = this.layers[a2];
        return this.layers[a2] = this.layers[b2], this.layers[b2] = c, this;
      },
      deleteLayers: function(a2) {
        this.layers = this.layers.del(a2);
      },
      save: function(b2, c) {
        var d, e, f, g, h;
        if (!this.layers.length)
          return c ? (this.context.putImageData(this.imgData, 0, 0), this.canvas.toDataURL(c, 0.9)) : (this.context.putImageData(this.imgData, 0, 0), this.canvas.toDataURL());
        for (d = new ShearPhoto[a](this.canvas.width, this.canvas.height), d.add(this, "\u6B63\u5E38", 0, 0, b2), this.tempPsLib = d, e = 0; e < this.layers.length; e++)
          f = this.layers[e], g = f[0].layers, h = f[0], g[g.length - 1] && 1 == g[g.length - 1][0].type && (h = g[g.length - 1][0]), d.add(h, f[1], f[2], f[3], b2);
        return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(d.imgData, 0, 0), c ? this.canvas.toDataURL(c, 0.9) : this.canvas.toDataURL();
      },
      drawRect: function() {
        var a2, b2, c, d, e, f;
        for ((a2 = document.getElementById("imgRect")) || (a2 = document.createElement("canvas"), a2.id = "imgRect", document.body.appendChild(a2), a2.width = parseInt(this.canvas.width), a2.height = parseInt(this.canvas.height)), b2 = a2.getContext("2d"), b2.clearRect(0, 0, a2.width, a2.height), c = [], d = this.tempPsLib.imgData.data, e = 0, f = d.length; f > e; e++)
          c[d[e]] ? c[d[e]]++ : c[d[e]] = 1;
        for (b2.beginPath(), b2.moveTo(0, a2.height), e = d = 0; 255 > e; e++)
          c[e] > d && (d = c[e]);
        for (e = 0; 255 > e; e++)
          f = c[e] || 0, f = a2.height - 0.8 * (f / d) * a2.height, b2.lineTo(e / 256 * a2.width, f, 1, 1);
        b2.lineTo(a2.width + 10, a2.height), b2.fill();
      },
      ps: function(a2) {
        var c;
        return c = b.reflectEasy(a2).call(this), this.logTime("\u7EC4\u5408\u6548\u679C" + a2), c;
      },
      logTime: function(a2) {
        console.log(a2 + ": " + (+new Date() - this.startTime) / 1e3 + "s");
      },
      ctx: function(a2) {
        var b2 = this.ctxContext;
        return b2.putImageData(this.imgData, 0, 0), a2.call(b2), this.imgData = b2.getImageData(0, 0, this.canvas.width, this.canvas.height), this;
      }
    };
  }("psLib"), function(a) {
    ShearPhoto[a].module("ImageEnhance", function() {
      return {
        process: function(a2) {
          for (var b = a2.data, c = 0, d = b.length; d > c; c += 4)
            ;
          return a2.data = b, a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("addLayer", function() {
      return {
        add: function(a2, b, c, d, e, f, g, h) {
          var i, j, k, l, m, n, o, p;
          for (g = a2.data, i = b.data, e = e || 0, f = f || 0, d = d || 1, h = h || "RGB", /[RGB]+/.test(h) || (h = "RGB"), k = h.replace("R", "0").replace("G", "1").replace("B", "2"), h = a2.width, l = i.length, b = b.width, k = [-1 < k.indexOf("0"), -1 < k.indexOf("1"), -1 < k.indexOf("2")], o = 0, p = g.length; p > o; o += 4)
            if (m = o / 4, n = parseInt(m / h), m %= h, n -= f, m -= e, n = n * b + m, n *= 4, n >= 0 && l - 4 > n && b > m && m >= 0)
              for (m = 0; 3 > m && 0 != i[n + 3]; m++)
                switch (g[o + 3] = i[n + 3], c) {
                  case "\u989C\u8272\u51CF\u6DE1":
                    k[m] && (j = g[o + m] + g[o + m] * i[n + m] / (255 - i[n + m]), g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u53D8\u6697":
                    k[m] && (j = g[o + m] < i[n + m] ? g[o + m] : i[n + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u53D8\u4EAE":
                    k[m] && (j = g[o + m] > i[n + m] ? g[o + m] : i[n + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u6B63\u7247\u53E0\u5E95":
                    k[m] && (j = parseInt(g[o + m] * i[n + m] / 255), g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u6EE4\u8272":
                    k[m] && (j = parseInt(255 - (255 - g[o + m]) * (255 - i[n + m]) / 255), g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u53E0\u52A0":
                    k[m] && (j = 127.5 >= g[o + m] ? g[o + m] * i[n + m] / 127.5 : 255 - (255 - g[o + m]) * (255 - i[n + m]) / 127.5, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u5F3A\u5149":
                    k[m] && (j = 127.5 >= i[n + m] ? g[o + m] * i[n + m] / 127.5 : g[o + m] + (255 - g[o + m]) * (i[n + m] - 127.5) / 127.5, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u5DEE\u503C":
                    k[m] && (j = g[o + m] > i[n + m] ? g[o + m] - i[n + m] : i[n + m] - g[o + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u6392\u9664":
                    k[m] && (j = g[o + m] + i[n + m] - g[o + m] * i[n + m] / 127.5, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u70B9\u5149":
                    k[m] && (j = g[o + m] < 2 * i[n + m] - 255 ? 2 * i[n + m] - 255 : g[o + m] < 2 * i[n + m] ? g[o + m] : 2 * i[n + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u989C\u8272\u52A0\u6DF1":
                    k[m] && (j = 255 - 255 * (255 - g[o + m]) / i[n + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u7EBF\u6027\u52A0\u6DF1":
                    k[m] && (j = g[o + m] + i[n + m], j = j > 255 ? j - 255 : 0, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u7EBF\u6027\u51CF\u6DE1":
                    k[m] && (j = g[o + m] + i[n + m], j = j > 255 ? 255 : j, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u67D4\u5149":
                    k[m] && (j = 127.5 > i[n + m] ? ((2 * i[n + m] - 255) * (255 - g[o + m]) / 65025 + 1) * g[o + m] : (2 * i[n + m] - 255) * (Math.sqrt(g[o + m] / 255) - g[o + m] / 255) + g[o + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u4EAE\u5149":
                    k[m] && (j = 127.5 > i[n + m] ? 255 * (1 - (255 - g[o + m]) / (2 * i[n + m])) : g[o + m] / (2 * (1 - i[n + m] / 255)), g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u7EBF\u6027\u5149":
                    k[m] && (j = g[o + m] + 2 * i[n + m] - 255, j = j > 255 ? 255 : j, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  case "\u5B9E\u8272\u6DF7\u5408":
                    k[m] && (j = i[n + m] < 255 - g[o + m] ? 0 : 255, g[o + m] = (1 - d) * g[o + m] + d * j);
                    break;
                  default:
                    k[m] && (j = i[n + m], g[o + m] = (1 - d) * g[o + m] + d * j);
                }
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("brightness", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h;
          for (c = a2.data, d = b[0] / 50, e = Math.tan((45 + 44 * ((b[1] || 0) / 50)) * Math.PI / 180), f = 0, g = c.length; g > f; f += 4)
            for (h = 0; 3 > h; h++)
              c[f + h] = (c[f + h] - 127.5 * (1 - d)) * e + 127.5 * (1 + d);
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("applyMatrix", function(a2) {
      return {
        process: function(b) {
          var c, d, e, f, g, h, i, j, k, l, m, n, o, p;
          for (c = b.data, d = b.width, e = new a2.lib.dorsyMath.Matrix([-2, -4, -4, -4, -2, -4, 0, 8, 0, -4, -4, 8, 24, 8, -4, -4, 0, 8, 0, -4, -2, -4, -4, -4, -2], 25, 1), f = [], g = 0, h = c.length; h > g; g += 4)
            if (i = g / 4, j = parseInt(i / d), k = i % d, 0 != j && 0 != k) {
              for (l = [
                [],
                [],
                []
              ], m = -2; 3 > m; m++)
                for (n = j + m, o = -2; 3 > o; o++)
                  for (p = 4 * (n * d + (k + o)), i = 0; 3 > i; i++)
                    l[i].push(c[p + i]);
              for (j = new a2.lib.dorsyMath.Matrix(l, 3, matrixSize).mutiply(e), i = 0; 3 > i; i++)
                f[g + i] = j.data[i];
              f[g + 4] = c[g + 4];
            }
          for (g = 0, h = c.length; h > g; g++)
            c[g] = f[g] || c[g];
          return b;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("config", function() {
      var a2 = {
        "\u7070\u5EA6\u5904\u7406": "toGray",
        "\u53CD\u8272": "toReverse",
        "\u7070\u5EA6\u9608\u503C": "toThresh",
        "\u9AD8\u65AF\u6A21\u7CCA": "gaussBlur",
        "\u4EAE\u5EA6": "brightness",
        "\u6D6E\u96D5\u6548\u679C": "embossment",
        "\u67E5\u627E\u8FB9\u7F18": "borderline",
        "\u8272\u76F8/\u9971\u548C\u5EA6\u8C03\u8282": "setHSI",
        "\u9A6C\u8D5B\u514B": "mosaic",
        "\u6CB9\u753B": "oilPainting",
        "\u8150\u8680": "corrode",
        "\u9510\u5316": "sharp",
        "\u6DFB\u52A0\u6742\u8272": "noise",
        "\u66F2\u7EBF": "curve",
        "\u6697\u89D2": "darkCorner",
        "\u55B7\u70B9": "dotted"
      }, b = {
        "\u7F8E\u80A4": "softenFace",
        "\u7D20\u63CF": "sketch",
        "\u81EA\u7136\u589E\u5F3A": "softEnhancement",
        "\u7D2B\u8C03": "purpleStyle",
        "\u67D4\u7126": "soften",
        "\u590D\u53E4": "vintage",
        "\u9ED1\u767D": "gray",
        "\u4EFFlomo": "lomo",
        "\u4EAE\u767D\u589E\u5F3A": "strongEnhancement",
        "\u7070\u767D": "strongGray",
        "\u7070\u8272": "lightGray",
        "\u6696\u79CB": "warmAutumn",
        "\u6728\u96D5": "carveStyle",
        "\u7C97\u7CD9": "rough"
      };
      return {
        getModuleName: function(b2) {
          return a2[b2] || b2;
        },
        getEasyFun: function(a3) {
          return b[a3] || a3;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("corrode", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h, i, j, k;
          for (c = parseInt(b[0]) || 3, d = a2.data, e = a2.width, f = a2.height, g = 0; e > g; g++)
            for (h = 0; f > h; h++)
              for (i = parseInt(2 * Math.random() * c) - c, j = parseInt(2 * Math.random() * c) - c, k = h * e + g, i = (h + i) * e + g + j, j = 0; 3 > j; j++)
                d[4 * k + j] = d[4 * i + j];
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("curve", function(a2) {
      return {
        process: function(b, c) {
          var d, e, f, g, h, i, j, k;
          for (d = a2.lib.dorsyMath.lagrange(c[0], c[1]), e = b.data, f = b.width, g = b.height, h = 0; f > h; h++)
            for (i = 0; g > i; i++)
              for (j = i * f + h, k = 0; 3 > k; k++)
                e[4 * j + k] = d(e[4 * j + k]);
          return b;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("darkCorner", function(a2) {
      return {
        process: function(b, c) {
          var d, e, f, g, h, i, j, k, l, m, n, o, p, q;
          for (d = parseInt(c[0]) || 3, e = c[1] || 30, f = b.data, g = b.width, h = b.height, i = 2 * g / 3, j = 1 * h / 2, k = a2.lib.dorsyMath.distance([i, j]), d = k * (1 - d / 10), l = 0; g > l; l++)
            for (m = 0; h > m; m++)
              for (n = m * g + l, o = 0; 3 > o; o++)
                p = f[4 * n + o], q = (a2.lib.dorsyMath.distance([l, m], [i, j]) - d) / (k - d), 0 > q && (q = 0), p = (0 * Math.pow(1 - q, 3) + 0.06 * q * Math.pow(1 - q, 2) + 3 * 0.3 * q * q * (1 - q) + 1 * Math.pow(q, 3)) * p * e / 255, f[4 * n + o] -= p;
          return b;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("dorsyMath", function(a2) {
      var b = {
        FFT1: function(a3) {
          function c() {
            var g2, h, i, j, k, l, m, n, o, p, q;
            for (e++, g2 = d / Math.pow(2, e), h = d / g2, i = 0; g2 > i; i++)
              for (j = i * h, k = (i + 1) * h - 1, l = e, m = Math.pow(2, l - 1), n = 0; k - m >= j; j++)
                o = j + m, p = n * d / Math.pow(2, l), q = p + d / 4, a3[j] instanceof b.C || (a3[j] = new b.C(a3[j])), a3[o] instanceof b.C || (a3[o] = new b.C(a3[o])), p = a3[j].plus(a3[o].mutiply(f[p])), q = a3[j].plus(a3[o].mutiply(f[q])), a3[j] = p, a3[o] = q, n++;
            g2 > 1 && c();
          }
          for (var d = a3.length, e = 0, f = [], g = 0; d > g; g++)
            f[g] = this.exp(-2 * Math.PI * g / d);
          return c(), a3;
        },
        DFT: function() {
        },
        Matrix: function(a3, b2, c) {
          var d, e, f = [];
          if (b2) {
            if (isNaN(b2) ? (d = /(\d+)\*/.exec(b2)[1], b2 = /\*(\d+)/.exec(b2)[1]) : (d = b2, b2 = c), a3[0] && a3[0][0])
              for (c = 0; d > c; c++)
                for (f[c] = [], e = 0; b2 > e; e++)
                  f[c][e] = a3[c][e] || 0;
            else
              for (c = 0; d > c; c++)
                for (f[c] = [], e = 0; b2 > e; e++)
                  f[c][e] = a3[c * b2 + e] || 0;
            this.m = d, this.n = b2;
          } else
            this.m = a3.length, this.n = a3[0].length;
          this.data = f;
        },
        C: function(a3, b2) {
          this.r = a3 || 0, this.i = b2 || 0;
        },
        exp: function(a3, c) {
          a3 = a3 || 0, c = c || 1;
          var d = new b.C();
          return d.r = c * Math.cos(a3), d.i = c * Math.sin(a3), d;
        },
        lagrange: function(a3, b2) {
          var c = a3.length;
          return function(d) {
            var e, f, g, h, i;
            for (e = 0, f = 0; c > f; f++) {
              for (g = 1, h = 1, i = 0; c > i; i++)
                i != f && (g *= a3[f] - a3[i], h *= d - a3[i]);
              e += b2[f] * (h / g);
            }
            return e;
          };
        },
        applyMatrix: function(c, d, e) {
          var f, g, h, i, j, k, l, m, n, o, p, q, r, s, t;
          for (e = e || 0, f = c.data, g = c.width, h = d.length, d = new b.Matrix(d, h, 1), i = [], j = -(Math.sqrt(h) - 1) / 2, k = 0, l = f.length; l > k; k += 4)
            if (m = k / 4, n = parseInt(m / g), o = m % g, 0 != n && 0 != o) {
              for (p = [
                [],
                [],
                []
              ], q = j; -j >= q; q++)
                for (r = n + q, s = j; -j >= s; s++)
                  for (t = 4 * (r * g + (o + s)), m = 0; 3 > m; m++)
                    p[m].push(f[t + m]);
              for (n = new a2.lib.dorsyMath.Matrix(p, 3, h).mutiply(d), m = 0; 3 > m; m++)
                i[k + m] = n.data[m];
              i[k + 4] = f[k + 4];
            }
          for (k = 0, l = f.length; l > k; k++)
            i[k] && (f[k] = i[k] < e ? i[k] : f[k]);
          return c;
        },
        RGBToHSI: function(a3, b2, c) {
          var d = (a3 - b2 + a3 - c) / 2 / Math.sqrt((a3 - b2) * (a3 - b2) + (a3 - c) * (b2 - c)) || 0, d = Math.acos(d), d = c > b2 ? 2 * Math.PI - d : d, e = 1 - 3 * Math.min(a3, b2, c) / (a3 + b2 + c);
          return d > 2 * Math.PI && (d = 2 * Math.PI), 0 > d && (d = 0), {
            H: d,
            S: e,
            I: (a3 + b2 + c) / 3
          };
        },
        HSIToRGB: function(a3, b2, c) {
          if (0 > a3 ? (a3 %= 2 * Math.PI, a3 += 2 * Math.PI) : a3 %= 2 * Math.PI, a3 <= 2 * Math.PI / 3)
            var d = c * (1 - b2), e = c * (1 + b2 * Math.cos(a3) / Math.cos(Math.PI / 3 - a3)), f = 3 * c - (e + d);
          else
            a3 <= 4 * Math.PI / 3 ? (a3 -= 2 * Math.PI / 3, e = c * (1 - b2), f = c * (1 + b2 * Math.cos(a3) / Math.cos(Math.PI / 3 - a3)), d = 3 * c - (f + e)) : (a3 -= 4 * Math.PI / 3, f = c * (1 - b2), d = c * (1 + b2 * Math.cos(a3) / Math.cos(Math.PI / 3 - a3)), e = 3 * c - (f + d));
          return {
            R: e,
            G: f,
            B: d
          };
        },
        applyInHSI: function(a3, b2) {
          var c, d, e, f;
          for (c = a3.data, d = 0, e = c.length; e > d; d += 4)
            f = this.RGBToHSI(c[d], c[d + 1], c[d + 2]), b2(f), 1 < f.S && (f.S = 1), 0 > f.S && (f.S = 0), f = this.HSIToRGB(f.H, f.S, f.I), c[d] = f.R, c[d + 1] = f.G, c[d + 2] = f.B;
        },
        applyInCoordinate: function() {
        },
        distance: function(a3, c) {
          return c = c || [0, 0], a3 = new b.C(a3[0], a3[1]), c = new b.C(c[0], c[1]), a3.minus(c).distance();
        },
        xyToIFun: function(a3) {
          return function(b2, c, d) {
            return 4 * (c * a3 + b2) + (d || 0);
          };
        },
        xyCal: function(a3, b2, c, d, e) {
          var f, g, h;
          for (f = this.xyToIFun(a3.width), g = 0; 3 > g; g++)
            h = f(b2, c, g), a3[h] = d(a3[h]);
          e && (a3[h + 1] = e(a3[h + 1]));
        }
      };
      return b.Matrix.prototype = {
        plus: function(a3) {
          var c, d, e;
          if (this.m != a3.m || this.n != a3.n)
            throw Error("\u77E9\u9635\u52A0\u6CD5\u884C\u5217\u4E0D\u5339\u914D");
          for (c = new b.Matrix([], this.m, this.n), d = 0; d < this.m; d++)
            for (e = 0; e < this.n; e++)
              c.data[d][e] = this.data[d][e] + a3.data[d][e];
          return c;
        },
        minus: function(a3) {
          var c, d, e;
          if (this.m != a3.m || this.n != a3.n)
            throw Error("\u77E9\u9635\u51CF\u6CD5\u6CD5\u884C\u5217\u4E0D\u5339\u914D");
          for (c = new b.Matrix([], this.m, this.n), d = 0; d < this.m; d++)
            for (e = 0; e < this.n; e++)
              c.data[d][e] = this.data[d][e] - a3.data[d][e];
          return c;
        },
        mutiply: function(a3) {
          var c, d, e, f, g;
          if (this.n != a3.m)
            throw Error("\u77E9\u9635\u4E58\u6CD5\u884C\u5217\u4E0D\u5339\u914D");
          for (c = new b.Matrix([], this.m, a3.n), d = 0; d < this.m; d++)
            for (e = 0; e < a3.n; e++) {
              for (f = 0, g = 0; g < this.n; g++)
                f += this.data[d][g] * a3.data[g][e];
              c.data[d][e] = f;
            }
          return c;
        }
      }, b.C.prototype = {
        plus: function(a3) {
          var c = new b.C();
          return c.r = this.r + a3.r, c.i = this.i + a3.i, c;
        },
        minus: function(a3) {
          var c = new b.C();
          return c.r = this.r - a3.r, c.i = this.i - a3.i, c;
        },
        mutiply: function(a3) {
          var c = new b.C();
          return c.r = this.r * a3.r - this.i * a3.i, c.i = this.r * a3.i + this.i * a3.r, c;
        },
        divide: function(a3) {
          var c = new b.C(), d = a3.mutiply(a3.conjugated());
          return a3 = this.mutiply(a3.conjugated()), c.r = a3.r / d.r, c.i = a3.i / d.r, c;
        },
        conjugated: function() {
          return new b.C(this.r, -this.i);
        },
        distance: function() {
          return Math.sqrt(this.r * this.r + this.i * this.i);
        }
      }, b;
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("dotted", function(a2) {
      return {
        process: function(b, c) {
          var d, e, f, g, h, i, j, k, l, m, n, o, p, q;
          for (d = parseInt(c[0]) || 1, e = parseInt(c[1]) || 1, f = b.data, g = b.width, h = b.height, i = 2 * d + 1, j = [], k = e * e, e = -d; d > e; e++)
            for (l = -d; d > l; l++)
              e * e + l * l > k && j.push([e, l]);
          for (d = a2.lib.dorsyMath.xyToIFun(g), e = 0, g = parseInt(g / i); g > e; e++)
            for (l = 0, k = parseInt(h / i); k > l; l++)
              for (m = parseInt((e + 0.5) * i), n = parseInt((l + 0.5) * i), o = 0; o < j.length; o++)
                p = m + j[o][0], q = n + j[o][1], f[d(p, q, 3)] = 225, f[d(p, q, 2)] = 225, f[d(p, q, 0)] = 225, f[d(p, q, 1)] = 225;
          return b;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("easy", function() {
      return {
        getFun: function(b) {
          return {
            softenFace: function() {
              return this.clone().add(this.act("\u9AD8\u65AF\u6A21\u7CCA", 10), "\u6EE4\u8272").act("\u4EAE\u5EA6", -10, 5);
            },
            sketch: function() {
              var a2 = this.act("\u7070\u5EA6\u5904\u7406").clone();
              return this.add(a2.act("\u53CD\u8272").act("\u9AD8\u65AF\u6A21\u7CCA", 8), "\u989C\u8272\u51CF\u6DE1").act("\u9510\u5316", 1);
            },
            softEnhancement: function() {
              return this.act("\u66F2\u7EBF", [0, 190, 255], [0, 229, 255]);
            },
            purpleStyle: function() {
              var a2 = this.clone();
              return this.add(a2.act("\u9AD8\u65AF\u6A21\u7CCA", 3), "\u6B63\u7247\u53E0\u5E95", "RG");
            },
            soften: function() {
              var a2 = this.clone();
              return this.add(a2.act("\u9AD8\u65AF\u6A21\u7CCA", 6), "\u53D8\u6697");
            },
            vintage: function() {
              return this.clone(), this.act("\u7070\u5EA6\u5904\u7406").add(ShearPhoto[a](this.canvas.width, this.canvas.height, "#808080").act("\u6DFB\u52A0\u6742\u8272").act("\u9AD8\u65AF\u6A21\u7CCA", 4).act("\u8272\u76F8/\u9971\u548C\u5EA6\u8C03\u8282", 32, 19, 0, true), "\u53E0\u52A0");
            },
            gray: function() {
              return this.act("\u7070\u5EA6\u5904\u7406");
            },
            lomo: function() {
              return this.clone().add(this.clone(), "\u6EE4\u8272").add(this.clone(), "\u67D4\u5149").add(this.clone().act("\u53CD\u8272"), "\u6B63\u5E38", "20%", "B").act("\u6697\u89D2", 6, 200);
            },
            strongEnhancement: function() {
              return this.clone().add(this.clone().act("\u66F2\u7EBF", [0, 50, 255], [0, 234, 255]), "\u67D4\u5149");
            },
            strongGray: function() {
              return this.act("\u7070\u5EA6\u5904\u7406").act("\u66F2\u7EBF", [0, 61, 69, 212, 255], [0, 111, 176, 237, 255]);
            },
            lightGray: function() {
              return this.act("\u7070\u5EA6\u5904\u7406").act("\u66F2\u7EBF", [0, 60, 142, 194, 255], [0, 194, 240, 247, 255]);
            },
            warmAutumn: function() {
              var a2 = this.clone().act("\u8272\u76F8/\u9971\u548C\u5EA6\u8C03\u8282", 36, 47, 8, true).act("\u6697\u89D2", 6, 150);
              return this.add(a2, "\u53E0\u52A0");
            },
            carveStyle: function() {
              var a2 = this.clone().act("\u9A6C\u8D5B\u514B").act("\u67E5\u627E\u8FB9\u7F18").act("\u6D6E\u96D5\u6548\u679C");
              return this.add(a2, "\u7EBF\u6027\u5149");
            },
            rough: function() {
              return this.add(ShearPhoto[a](this.canvas.width, this.canvas.height, "#000").act("\u55B7\u70B9").act("\u53CD\u8272").act("\u6D6E\u96D5\u6548\u679C"), "\u53E0\u52A0");
            }
          }[b];
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("embossment", function() {
      return {
        process: function(a2) {
          var b, c, d, e, f, g, h, i, j;
          for (b = a2.data, c = a2.width, d = [], e = 0, f = b.length; f > e; e += 4)
            if (g = e / 4, h = parseInt(g / c), i = g % c, g = 4 * ((h - 1) * c + (i - 1)), j = 4 * (h + 1) * c + 4 * (i + 1), 0 != h && 0 != i) {
              for (h = 0; 3 > h; h++)
                d[e + h] = b[g + h] - b[j + h] + 127.5;
              d[e + 4] = b[e + 4];
            }
          for (e = 0, f = b.length; f > e; e++)
            b[e] = d[e] || b[e];
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("gaussBlur", function() {
      return {
        process: function(a2, b, c) {
          var d, e, f, g, h, i, j = a2.data, k = a2.width, l = a2.height, m = [], n = 0;
          for (b = Math.floor(b) || 3, c = c || b / 3, d = 1 / (Math.sqrt(2 * Math.PI) * c), g = -1 / (2 * c * c), h = 0, c = -b; b >= c; c++, h++)
            f = d * Math.exp(g * c * c), m[h] = f, n += f;
          for (h = 0, c = m.length; c > h; h++)
            m[h] /= n;
          for (d = 0; l > d; d++)
            for (c = 0; k > c; c++) {
              for (n = e = f = g = 0, i = -b; b >= i; i++)
                h = c + i, h >= 0 && k > h && (h = 4 * (d * k + h), e += j[h] * m[i + b], f += j[h + 1] * m[i + b], g += j[h + 2] * m[i + b], n += m[i + b]);
              h = 4 * (d * k + c), j[h] = e / n, j[h + 1] = f / n, j[h + 2] = g / n;
            }
          for (c = 0; k > c; c++)
            for (d = 0; l > d; d++) {
              for (n = e = f = g = 0, i = -b; b >= i; i++)
                h = d + i, h >= 0 && l > h && (h = 4 * (h * k + c), e += j[h] * m[i + b], f += j[h + 1] * m[i + b], g += j[h + 2] * m[i + b], n += m[i + b]);
              h = 4 * (d * k + c), j[h] = e / n, j[h + 1] = f / n, j[h + 2] = g / n;
            }
          return a2.data = j, a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("borderline", function(a2) {
      return {
        process: function(b) {
          return a2.lib.dorsyMath.applyMatrix(b, [0, 1, 0, 1, -4, 1, 0, 1, 0], 250);
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("mosaic", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h, i, j, k, l, m, n, o;
          for (c = parseInt(b[0]) || 3, d = a2.data, e = a2.width, f = a2.height, c = 2 * c + 1, g = 0, h = parseInt(e / c); h > g; g++)
            for (i = 0, j = parseInt(f / c); j > i; i++) {
              for (k = [], l = [0, 0, 0], m = 0; c > m; m++)
                for (n = 0; c > n; n++)
                  o = (i * c + m) * e + g * c + n, l[0] += d[4 * o], l[1] += d[4 * o + 1], l[2] += d[4 * o + 2];
              for (k[0] = l[0] / (c * c), k[1] = l[1] / (c * c), k[2] = l[2] / (c * c), m = 0; c > m; m++)
                for (n = 0; c > n; n++)
                  o = (i * c + m) * e + g * c + n, d[4 * o] = k[0], d[4 * o + 1] = k[1], d[4 * o + 2] = k[2];
            }
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("noise", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h, i, j, k;
          for (c = parseInt(b[0]) || 100, d = a2.data, e = a2.width, f = a2.height, g = 0; e > g; g++)
            for (h = 0; f > h; h++)
              for (i = h * e + g, j = 0; 3 > j; j++)
                k = parseInt(2 * Math.random() * c) - c, d[4 * i + j] += k;
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("oilPainting", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h, i, j, k;
          for (c = parseInt(b[0]) || 16, d = a2.data, e = a2.width, f = a2.height, g = 0; e > g; g++)
            for (h = 0; f > h; h++) {
              for (i = h * e + g, j = 0, k = 0; 3 > k; k++)
                j += d[4 * i + k];
              for (j /= 3, j = parseInt(j / c) * c, k = 0; 3 > k; k++)
                d[4 * i + k] = j;
            }
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("setHSI", function(a2) {
      return {
        process: function(b, c) {
          return c[0] = c[0] / 180 * Math.PI, c[1] = c[1] / 100 || 0, c[2] = 255 * (c[2] / 100) || 0, c[3] = c[3] || false, a2.lib.dorsyMath.applyInHSI(b, function(a3) {
            c[3] ? (a3.H = c[0], a3.S = c[1]) : (a3.H += c[0], a3.S += c[1]), a3.I += c[2];
          }), b;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("sharp", function() {
      return {
        process: function(a2, b) {
          var c, d, e, f, g, h, i, j, k;
          for (c = b[0] || 0.6, d = a2.data, e = a2.width, f = 0, g = d.length; g > f; f += 4)
            if (h = f / 4, i = parseInt(h / e), j = h % e, 0 != i && 0 != j)
              for (k = 4 * ((i - 1) * e + (j - 1)), i = 4 * ((i - 1) * e + j), h = 4 * (h - 1), j = 0; 3 > j; j++)
                d[f + j] += (d[f + j] - (d[i + j] + d[h + j] + d[k + j]) / 3) * c;
          return a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("toGray", function() {
      return {
        process: function(a2) {
          var b, c, d, e;
          for (b = a2.data, c = 0, d = b.length; d > c; c += 4)
            e = parseInt((b[c] + b[c + 1] + b[c + 2]) / 3), b[c + 2] = b[c + 1] = b[c] = e;
          return a2.data = b, a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("toReverse", function() {
      return {
        process: function(a2) {
          for (var b = a2.data, c = 0, d = b.length; d > c; c += 4)
            b[c] = 255 - b[c], b[c + 1] = 255 - b[c + 1], b[c + 2] = 255 - b[c + 2];
          return a2.data = b, a2;
        }
      };
    });
  }("psLib"), function(a) {
    ShearPhoto[a].module("toThresh", function(a2) {
      return {
        process: function(b, c) {
          var d, e, f;
          for (b = a2.lib.toGray.process(b), d = b.data, c = c[0] || 128, e = 0, f = d.length; f > e; e++)
            (e + 1) % 4 && (d[e] = d[e] > c ? 255 : 0);
          return b.data = d, b;
        }
      };
    });
  }("psLib");
} catch (e) {
}
//# sourceMappingURL=alloyimage-9f14a743.js.map
