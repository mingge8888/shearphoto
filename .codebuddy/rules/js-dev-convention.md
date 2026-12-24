---
description: 通用 JS 开发规范核心（改/审 JS 前必读）：语法基线与禁用 API、类型校验复用、闭包内存、优化准则、交付自检与固定验证
alwaysApply: true
enabled: true
---

# JS 开发规范（核心，AI 必须逐条遵守）

**每次任务**：读代码 → 对 §4 → 定界 → 最小改 → 过真值表 → 查闭包 → 对 §5 自检 → 构建冒烟 → 贴结果。违 1 条 = 失败；回复简短省 token。
**最高频 5 坑**：条件写反 · 叠废条件（`x == null || typeof x !== "function"`）· 默认参数二次兜底 · 闭包拖大对象 · 复制粘贴/死代码。
**最高原则**：绕路/累赘逻辑一律改成最简、最优、最快的写法（性能第一）；禁写复杂绕弯、慢写法。

**逐条黑名单（❌→✅ 全表）见 `.codebuddy/rules/js-dev-convention-blacklist.md`，写或审 JS 前必须读完对照。**

## §1 通用硬约束

- 命名、代码风格跟随项目现有约定；只改本次范围，不扩散到无关文件。
- **本项目语法基线 = ES2017**（`tools/vite-presets.mjs:42` 的 `BUILD_TARGET = "es2017"`，README「浏览器兼容性」同款声明）。禁 `?.` `??` 对象展开 `Object.fromEntries` `Array.flat` `Promise.finally` `replaceAll` `Object.hasOwn` `.at()` `structuredClone` `globalThis` `BigInt` `catch {}`；允许 `async/await`、默认参数、`[...arr]`、`Array.from`、`Object.keys/values/entries`、`Object.assign`、箭头函数、`let/const`、模板字符串。
  - 生成物同受此门禁：`shearphoto-gif.js` / `shearphoto-gif-effects-worker.js` 由 `npm run build:gif` 从 `tools/vendor` 打包，已由 `tools/build-gif-lib.mjs` 用 acorn `ecmaVersion: 2017` 校验过。
- 事件只 `addEventListener`/`removeEventListener`（优先用项目已封装的 `on()`/`off()`，`shearphoto_common/core/shearphoto.js:741`/`778`），禁 `onXXX`，绑定解绑同函数引用成对。
- 变量类型校验统一收口到 helper：复用 `shearphoto_common/core/shearphoto.js:93` 起的 `isFunction`/`isNumber`/`isString`/`isBoolean`/`isUndefined`/`isSymbol`/`isArray`/`isObject`/`isPlainObject`（各插件文件自带同名同语义副本，按各文件现有 helper 用）。**新增类型判断时按 jQuery 最新源码的同名方法语义实现**（`isFunction`/`isArray`/`isPlainObject`/`isEmptyObject`/`type` 等），不凭记忆自编、不写来源注释；常用校验必须抽 helper 复用，不各处手写。本项目零第三方依赖，**不要引入 jQuery**，照抄语义即可。
- Worker 必须真实文件 URL，禁 Blob Worker（本项目 Worker 均为独立文件）。
- **MD/README 只读**：严禁往用户 `.md` 写任何东西（除非用户点名）。README.md / README.en.md 是参数唯一来源，`packages/shearphoto/README.md` 与 `packages/shearphoto/index.d.ts` 需手动同步；`官方开发手册.html` 运行时读取 README，改参数后需确认手册展示同步。
- 不写基线：不新建基线文件/快照/测试/报告；临时脚本放 `/tmp`；禁 `// ... 其余不变`。
- 不恢复用户本地未提交的删除或改动；`apps/shearphoto/appConfig.js` 的配置改动（如 `is-shearphoto-node_modules`）需随代码一起暂存提交，不再排除。
- 改动后必须跑项目既有构建 + 校验 + 冒烟，全绿才交付。

## §3 不能删的必要判断

- 外部输入类型/范围校验（函数参数 `if (!isObject(options)) throw ...`、URL 参数、JSON、localStorage、接口返回）
- 有默认参数时的类型校验（默认参数只兜底 `undefined`）；区分 `0/""/false` 时不能换 `||`
- 可能 null 的 DOM 查询（`getElementById`/`querySelector`）调用方法前判空；边界：空数组、单元素、越界下标、空字符串
- 防原型键 `hasOwnProperty`/`Object.create(null)`；边界 try/catch 必须处理错误，不许吞；能力检测 `typeof Worker !== "undefined"`
- 参数默认值只写在 `window.shearphoto.defaults`（`shearphoto_common/core/shearphoto.js:6372`），init 统一走 `normalizeInitOptions(arg)` 归一化，业务代码直接读 `arg.xxx`，不在 `run` 等业务代码里做二次兜底

## §4 代码优化准则（每次改代码逐条对照）

1. **绕路改最简（最重要）**：绕路逻辑冒烟验证后处理掉，改最简直接路径；禁止写复杂绕弯；不包无意义中转函数，不绕圈构造参数对象，不为"兼容"留多余分支，不多套一层 if/循环。
2. **必须走最优最快逻辑（最重要）**：累赘逻辑优化掉，必须用性能最好最快的写法（O(1) 查表、直接读取、单趟遍历、短路早退、原生 API）；删除没用又废的逻辑；禁止图省事写慢写法/多趟遍历/重复计算。
3. **能缓存的变量都缓存**：重复属性链/字典查找、DOM 引用与 `el.style`/`getComputedStyle` 读值、派生映射、并发任务 Promise 提前缓存并复用，第二次直接用；缓存成功与失败两路都要清理；注册表原地合并，不替换已有对象引用。
4. **删垃圾并提升复用性、扩展性**：没用的垃圾代码必须删（死函数/变量/导出/常量/注释）；同一规则只留一份数据源/映射表，重复逻辑抽共享 helper；常用类型校验按 jQuery 语义补齐并抽 helper 复用，不各处手写；新增功能/配置只改一处。
5. **事件**：只用 `addEventListener` / `removeEventListener`（优先用项目 `on()`/`off()` 封装），不能 `onXXX` 写事件；绑定与解绑同一函数引用，成对。
6. **禁止无效废逻辑**：不写 `if (x == null || typeof x !== "function")` 这种无意义判断；`if (typeof x !== "function")` 一句搞定的事别绕；被外层包含的子条件删掉，必要的类型判断不许删。
7. **默认参数即保底**：有默认参数/默认对象保底时，不要再给参数二次保底，默认参数就是保底值；但参数类型一定要判断（如 `if (!isObject(options)) throw ...`）。
8. **尽量减少 if**：逻辑不变的前提下减少 if 判断，去掉无效、无意的判断：早返回、合并同一分支、去重复校验、去针对内部不可能状态的防御分支。
9. **多处被引用的逻辑必须抽共用方法**：同一段逻辑会在两个及以上位置被引用或执行（清理释放、状态复位、校验、配置解析、事件处理等），必须抽成一个方法/helper 共用，调用处只传参数，禁止复制粘贴或各维护一份；新增字段/规则/步骤只改这一处。例如多处都要执行同一套清理/释放流程时，统一收口到一个清理方法，由各调用处声明需要清理的范围，避免漏清和改一处忘另一处；只在唯一位置使用的逻辑不要为抽象而抽象。

## §5 交付前自检 + 固定验证（任一不过 = 不许交付）

- [ ] 逐条对照 `js-dev-convention-blacklist.md` 八类：真值表方向、无废条件、没错删必要校验、分支都 return、无 `==`/赋值误写/漏 break/`var` 闭包、无 ≥3 层嵌套/闭包拖大对象/长命闭包、无废步骤/未用变量/死函数/遮蔽/新依赖、DOM/style 二次复用已缓存、类型判断复用项目 helper、多处复用逻辑已抽共用方法、无 sort/fill/JSON 深拷贝/innerHTML/浮点/parseInt、无 console/debugger/旧代码/过期注释/复制粘贴/魔法数字
- [ ] 全文符合 ES2017 门禁（`node --check` + acorn 解析校验，脚本 2017/script、ESM 2020/module，见下）；无 forEach(async)/new Promise(async)/`.then` 忘 return/吞错；定时器、监听、Worker、Blob URL、loading、Promise 缓存两路全清；add/remove 同引用成对
- [ ] 未手改生成物：`shearphoto.esm.js`（`npm run build:esm` 生成）、`shearphoto-gif.js` 与 `shearphoto-gif-effects-worker.js`（`npm run build:gif` 生成）、核心内 `__shearphoto_css_start__`…`__shearphoto_css_end__` CSS 块（`npm run css:merge` 注入）
- [ ] 仅改本次范围；**没写 `.md`**；没写基线；仓库无临时文件；输出完整；已跑下面验证步骤真实全绿；回复简短省 token

**自查 grep**（对改动文件执行）
```bash
grep -nE 'console\.|debugger|forEach\(\s*async|new Promise\(\s*async|\?\.|\?\?|replaceAll|Object\.hasOwn|structuredClone|globalThis|BigInt|fromEntries|\.finally\(|\.flat\(|\.at\(' <file>
grep -nE '(^|[^=!<>])==([^=]|$)|!=[^=]' <file>
```
注：`shearphoto-heic.js` / `shearphoto-heic-worker.js` 内嵌 heic2any/libheif 第三方压缩代码，其中的 `?.`/`BigInt` 属上游产物，不在本次改动范围，不动它。

**固定验证流程**
1. `node --check <改动文件>`（语法检查）
2. acorn 解析校验（按文件类型选参数）：
   - 核心与插件脚本（IIFE 脚本，`shearphoto_common/core/shearphoto.js`、`shearphoto_common/core/shearphoto-plugin/shearphoto-*.js`）：`ecmaVersion: 2017` + `sourceType: "script"`
   - ESM 源文件（`shearphoto_common/core/shearphoto.esm.js`、`packages/shearphoto/src/index.js`、`apps/shearphoto/src/main.js`）：含 `import.meta`（ES2020 语法，Vite/esbuild 构建时降级到 es2017），故用 `ecmaVersion: 2020` + `sourceType: "module"`
   ```bash
   node -e "const acorn=require('acorn'),fs=require('fs');acorn.parse(fs.readFileSync(process.argv[1],'utf8'),{ecmaVersion:Number(process.argv[3]),sourceType:process.argv[2]});console.log('acorn OK')" <file> <script|module> <2017|2020>
   ```
   注：真正的 ES2017 产物门禁由构建的 `BUILD_TARGET = "es2017"`（`tools/vite-presets.mjs:42`、`packages/shearphoto/vite.config.js:12`）与 `tools/build-gif-lib.mjs` 的 acorn `ecmaVersion: 2017` 校验保证。
3. 项目既有构建 + 校验脚本（按改动范围选跑，前三项只读、不写产物）：
   - `npm run build:esm -- --check`（核心 `shearphoto.js` 改过才跑：校验 `shearphoto.esm.js` 与源码是否同步）
   - `npm run css:merge -- --check`（样式改过才跑：校验核心内 CSS 块与 `shearphoto_common/static/css/shearphoto.css` 是否一致）
   - `npm run doctor`（只读环境体检，不改文件、不起服务）
   - `npm run build`（完整构建：GIF 库 → npm 包 → 演示站串行；改了 `shearphoto_common/core/shearphoto.js` 或插件脚本必须跑）
4. 跑与改动相关的冒烟/回归脚本（临时脚本放 `/tmp`，不要放进仓库）；本仓库暂无自动化测试目录，冒烟以 `npm run build` 全绿 + 手动页面验证为准
5. 改核心/插件脚本后，`index.html` 里 `shearphoto_common/core/shearphoto.js?v=...` 的 `?v=` 版本号需手动更新（CSS/JS 用同一版本号）

**每次交付前最后默念**：真值表方向 → 废条件 → 默认参数不二次兜底 → 闭包 ≤2 层不拖大对象 → DOM/style 二次复用必缓存 → 类型校验用项目 helper（缺则按 jQuery 语义补）→ 多处逻辑必抽共用方法 → 资源清理 → MD 只读写 → 不写基线 → 验证全绿 → 回复简短省 token。
