---
description: AI 劣质代码黑名单全表（写或审 JS 代码时对照）：条件与布尔、类型与 API、异步 Promise、事件 DOM、闭包嵌套与内存、性能缓存、废代码与冗余步骤、污代码与 AI 坏习惯
alwaysApply: false
enabled: true
---

# AI 劣质代码黑名单（❌→✅，写前对照）

写或改 JavaScript 源码时，读完本表再动笔；核心约束见 `js-dev-convention.md`。

**条件与布尔**
- 写反：❌ `typeof hook === "function"` 抛「必须是函数」→ ✅ `!==`
- 废条件：❌ `x == null || typeof x !== "function"`、`!x || x === undefined`、`a && a === b` → ✅ 只留外层（内层被外层包含→删内层）
- 绕圈：❌ `cond ? true : false`、`if (c) return true; else return false;` → ✅ `return !!cond`
- 真值陷阱：❌ `x = x || default`（吞 `0/""/false/NaN`）→ ✅ `x === undefined ? default : x`；**默认参数就是保底值，不要再二次兜底，但参数类型必须判**（`if (!isObject(options)) throw ...`）
- 判空：❌ `if (obj)`（`{}` 真）、`if (obj.length)`、`typeof arr === "object"`、`instanceof Array` → ✅ `Array.isArray`、`Object.keys(o).length === 0`、`=== null`
- 原型链：❌ `k in obj`、`for...in` 数组、`obj.hasOwnProperty(k)` → ✅ `Object.prototype.hasOwnProperty.call`、`Object.keys`、索引循环；字典 `Object.create(null)`
- `==`：❌ `0 == ""`、`[] == false`、`"10" < "9"` 为 true → ✅ `===`；数字先 `Number(x)`+`Number.isFinite`；仅放行 null/undefined 才写一次 `== null`
- ❌ `if (a = b)`；❌ `switch` 漏 `break`；❌ 死分支（`return` 后、恒真/恒假、不可达 `else`）
- 忘 `return`：❌ `arr.map(x => { x * 2 })` → ✅ `x => x * 2`
- `var` 闭包：❌ `for (var i...) setTimeout(() => use(i))` → ✅ `let` / 循环内 `const idx = i`

**类型与 API**
- ❌ 自己拍脑袋写类型判断（`typeof x === "object"` 分不清对象/数组/null、`instanceof Array`、`toString` 写错）→ ✅ 查证后再写：优先复用本项目已有 `isXxx` helper；确需新类型判断时按 jQuery 最新源码同名方法语义实现（`isFunction`/`isArray`/`isPlainObject`/`isEmptyObject`/`type`），不许凭记忆自己编
- ❌ 挪用后写注释「来自 jQuery / 参考 jQuery」→ ✅ 不写来源注释，直接当项目自身 helper 用
- ❌ 同一类型校验到处重复写/各写一套 → ✅ 某类型经常要校验必抽成方法复用，只校验一次的直接写原生最短判断，不为单处包 wrapper
- ❌ `arr.sort()`（字符串序）→ ✅ `sort((a, b) => a - b)`
- ❌ `new Array(n).fill({})`/`.fill([])` 共享引用 → ✅ `Array.from({ length: n }, () => ({}))`
- ❌ `0.1 + 0.2 === 0.3`、`toFixed()` 字符串直接运算 → ✅ 整数分/显式舍入、`Number(toFixed())`
- ❌ `parseInt(x)` 无进制、`parseInt("12.9")` → ✅ `parseInt(x, 10)`、`Number(x)` + `Number.isFinite`
- ❌ `isNaN("abc")`、`typeof NaN === "number"` → ✅ `Number.isNaN`/`Number.isFinite`
- ❌ Date 月份非 0 基、Date 用 `==` → ✅ `a.getTime() === b.getTime()`
- ❌ `replace` 无 `/g`、带 `g` 正则复用 `test()`、`new RegExp(输入)` 不转义 → ✅ 加 `/g`（目标 ES2017 无 replaceAll 用正则 `replace`）、校验正则不带 `g`、转义
- ❌ `JSON.parse(JSON.stringify(x))` 当深拷贝（丢 undefined/函数、Date 变串、循环引用炸）、浅拷贝改嵌套 → ✅ 专用实现
- ❌ `if (!Array.isArray(arr)) arr = []`、`catch (e) {}` 后继续 → ✅ 该抛就抛/返回失败态
- ❌ 编造不存在的 API / 超目标语法版本 API（目标 ES2017）→ ✅ 查证再用
- ❌ `innerHTML` 拼输入（XSS）/循环 `+=` → ✅ `textContent`；HTML 一次写入并转义
- ❌ 遍历中 `splice`、live 集合边遍历边删 → ✅ 倒序/`Array.from` 拷贝
- ❌ `eval`/`new Function(外部串)` → ✅ 禁用

**异步 Promise**
- ❌ `forEach(async ...)` 不等完成 → ✅ `for...of await` 或 `Promise.all(arr.map(async ...))`
- ❌ 互不依赖却循环逐个 `await` → ✅ 先建 Promise 数组再 `Promise.all`
- ❌ `new Promise(async r => ...)`、`new Promise(r => p.then(r))` → ✅ 直接 return p / async
- ❌ `.then(x => { doAsync(x); })` → ✅ `return doAsync(x)`
- ❌ 空 catch/只 console.log 后继续/try-catch 包整段当修复 → ✅ 抛/rejected/失败态并清状态
- ❌ `throw "error"`、`catch (e) { throw new Error(e.message) }`（丢原栈）→ ✅ `throw new Error`；重抛 `throw e`
- ❌ 异步 API 内同步 `throw` → ✅ async 内抛或 `Promise.reject`
- Promise 缓存成功失败两路都 `delete`；模块/资源加载 loading 标志完成失败必删
- ❌ 定时器/rAF/Worker/`URL.createObjectURL` 不清理 → ✅ clear*/cancel*/terminate/revokeObjectURL
- ❌ 解绑传新建箭头函数 → ✅ 同一引用；一次性 `{ once: true }`
- ❌ `setTimeout(fn, 0)`/随机延迟掩盖竞态 → ✅ 回调/Promise/状态标志；回调先判是否已销毁
- ❌ 无上限重试/递归、`setInterval` async 未防重入 → ✅ 次数+退避+重入锁
- ❌ 无意义 `async`、`.then` 与 `await` 混写、调用不 await 也不 catch
- 本项目补充：不加 loadTimeout/看门狗，远程图片死连保持现状；不要擅自引入超时或定时器

**事件 DOM**
- ❌ `el.onclick =`/`img.onload =` → ✅ add/removeEventListener 成对同引用（本项目已封装 `on()`/`off()`，`shearphoto_common/core/shearphoto.js:741`/`778`，优先复用）
- ❌ resize/scroll/input/mousemove 不节流防抖（销毁时取消）
- ❌ 循环 appendChild/改样式多次 reflow → ✅ DocumentFragment/一次插入；禁 `innerHTML +=`
- ❌ 循环/回调反复 querySelector/getElementById、同节点二次查 → ✅ 缓存 DOM 引用（模块级/闭包）
- ❌ 同一 `el.style.xxx`/`getComputedStyle(el).xxx`/`offsetWidth` 二次读或逐条写（反复 reflow）→ ✅ 节点与读值必存变量复用，写合批（classList/一次写）
- ❌ `getElementById(id).style` 链不判 null → ✅ 先判空

**闭包嵌套与内存**

判定：函数套函数 = 1 层闭包；到最内层 ≥3 层 = 套娃。V8 同作用域闭包共享 context：一个闭包引用大变量 → 整块上下文回收不掉；DOM 被闭包引用 → 监听和元素一起回收不掉。

*合理用法（缓存复用）*
- ✅ **多用闭包缓存变量，下次复用**：派生值、映射表、正则、配置放闭包外层/模块级变量，第二次直接读缓存，别重复算/重复查/重复 `new RegExp`；缓存只存必要小值，有上限/销毁清理

*多层嵌套（禁止）*
- ❌ 套娃 ≥3 层：`function a() { return function b() { return function c() {}; }; }` → ✅ 平铺成模块级函数/对象方法，参数传值，≤2 层；确实要保留状态才用闭包
- ❌ 每次调用新建函数：`makeHandler()` 内再定义 handler、构造函数里 `this.render = function () {}` → ✅ prototype/class 方法；稳定回调提模块常量
- ❌ 循环里建闭包：每元素 `addEventListener` 新箭头函数 → ✅ 事件委托/共享 handler + `dataset`；纯计算提到循环外

*捕获与释放（必查）*
- ❌ 只用 `bigData.id` 却捕获 `bigData`（`ImageData`/`File`/`ArrayBuffer`/整份配置同理）→ ✅ 进闭包前 `const id = bigData.id`，只捕获小值；大对象用完置 `null`
- ❌ 同作用域大变量 + 多个内层闭包 → ✅ 拆独立函数把大变量局部化（兄弟闭包共享 context，一个用到就全拖住）
- ❌ 定时器/rAF/Worker 闭包不清理 → ✅ 存句柄 clear*/cancel*/terminate；销毁时引用置 `null`；一次性 `{ once: true }`
- ❌ DOM 移除后监听闭包还在 → ✅ 移除前解绑；DOM 不进长命缓存/全局 Map
- ❌ 异步回调悬空持 File/ImageData/canvas → ✅ 处理完置 null
- ❌ cache/Map 只 set 不 delete、全局数组只push → ✅ 上限/LRU/delete/清空
- ❌ `delete arr[i]` 留空洞 → ✅ splice/pop/重建
- ❌ 深递归无上限 → ✅ 显式栈迭代/限深

**性能缓存**
- ❌ 高频路径每次 `Object.assign({}, args, extra)`/每节点参数对象/循环 `new RegExp` → ✅ 提常量复用单趟
- ❌ 循环重复读 `a.b.c.d` / DOM 节点或 `el.style` 值读两次 → ✅ 局部变量/引用缓存复用
- ❌ 新对象替换注册表/缓存条目 → ✅ 原地合并，不换引用
- ❌ 缓存作用域错：该模块级每次重建 / 该局部挂全局 / 内部状态挂公开对象
- ❌ `Math.max(...bigArray)`/`apply` 大数组 → ✅ 循环比较

**废代码与冗余步骤（网上吐槽最多）**
- ❌ `arr.map(fn)` 丢返回值只做副作用/建了没人读 → ✅ forEach/循环/删
- ❌ `let a = 0; a = compute()`/`let arr = []; arr = arr.filter(...)` → ✅ `const a = compute()`
- ❌ `const tmp = x; return tmp` → ✅ `return x`
- ❌ 重复计算（同表达式多分支/循环重算）→ ✅ 存局部变量
- ❌ 入口校验过，内层 helper 再判同样条件 → ✅ 只在边界校验
- ❌ `if (!ok) { return; } else { work(); }` → ✅ 早返回删 else；❌ `let ok = false; if (a) ok = true; return ok` → ✅ `return !!a`
- ❌ 未用参数/变量/导入/导出/常量（AI 最高频）→ ✅ 全删；不为"以后可能用"留参数
- ❌ 旧函数/旧导出/旧常量残留、6 个 helper 只调 2 个 → ✅ 删干净
- ❌ 变量遮蔽 `const data = ...` 遮住外层 → ✅ 换名或去掉
- ❌ `filter().map().find()` 多趟 → ✅ 单趟 for + 早退
- ❌ 单调用 wrapper/单方法类/只一处用的抽象层 → ✅ ≥2 个真实用处才抽象
- ❌ 永真开关/僵尸分支 → ✅ 删旧分支
- ❌ TODO stub/空类/永远返回 `[]` → ✅ 不写或写完整
- ❌ 一个小工具引整个库 → ✅ 原生/已有工具，不新增依赖
- ❌ 同概念多写法/命名、callback 与 async 混写、已有 helper 不用 → ✅ 跟随现有代码
- ❌ 假测试：只断言"被调用"不校验参数/只测 happy path/把 bug 写进断言 → ✅ 断言具体输入输出+失败路径

**污代码与 AI 坏习惯**
- 复制粘贴：同逻辑在 ≥2 处重复不抽 helper/同规则多处各一份 → ✅ 共享 helper/单数据源（见 `js-dev-convention.md` §4.9）
- 魔法数字/字符串 → ✅ 命名常量/映射表
- 注释：复述代码/AI 味 TODO/写"校验"没做/过期/每行配注释 → ✅ 只解释为什么，改了同步改
- 残留：`console.log`/`debugger`/注释旧代码/未用 import、变量、参数、导出、helper、常量
- 截断：`// ... 其余代码不变`/只给片段 → ✅ 完整可运行文件
- 过度设计：一次性需求造抽象/shim/插件/配置项、扩大范围 → ✅ 最小必要改动
- 改签名不搜调用方/删函数留调用/不同步测试与构建产物
- 矛盾状态：`isLoading` 与 `isError` 同 true → ✅ 单一状态字段
- 层层兜底：`options.a || options.b || "默认"`、`x == null` 叠 `typeof`、默认参数再补
- 不看现状：改配置不读现状/误读需求/用户纠正后回滚/恢复用户已删文件
- 虚假完成：只 `node --check` 就说"全绿"/没跑构建冒烟就说完成
