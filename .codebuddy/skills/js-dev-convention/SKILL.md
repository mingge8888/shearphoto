---
name: js-dev-convention
description: 通用 JS 开发规范（改/审任何 JS 文件前必须自动加载执行，无需用户提醒）：语法目标与禁用 API、AI 劣质代码黑名单、闭包内存、优化准则、自检与验证。写或审 JavaScript 源码（核心脚本、插件脚本、packages、apps、tools）时使用。
---

# JS 开发规范

规范拆成两份规则文件，本技能只写执行流程：
- 核心约束、优化准则九条、自检清单、固定验证命令 → `.codebuddy/rules/js-dev-convention.md`（每会话加载）
- 劣质代码黑名单全表（八类 ❌→✅） → `.codebuddy/rules/js-dev-convention-blacklist.md`（按需加载，写/审 JS 前必须读完）
- 通用约定：同一段逻辑在 ≥2 处被引用或执行时，必须抽成共用方法/helper，调用处只传参数；禁止复制粘贴或各维护一份，仅唯一位置使用不为抽象而抽象（见核心规则 §4.9）

## 工作流（每次任务按序走）

1. **读代码**：先读要改的文件与调用方，再动手。读不全不改。
2. **读黑名单**：读 `.codebuddy/rules/js-dev-convention-blacklist.md` 全表，写前逐条对照。
3. **对 §4**：逐条比对规则文件的「代码优化准则」九条（含 §4.9 多处复用逻辑抽共用方法），判断现有逻辑是否绕路/累赘——要改的不只用户点名的那几行。
4. **定界**：只改本次范围，不扩散到无关文件；不顺手重构、不顺手升级语法版本。
5. **最小改**：改动量最小、可回退，不留半成品。
6. **过真值表**：条件方向逐个走一遍（true/false、空/满、0/1、边界值），确认没有写反、没有废条件叠条件。
7. **查闭包**：确认闭包层级 ≤2、没有捕获大对象（`ImageData`/`File`/`ArrayBuffer`/整份配置）、定时器与监听都有清理句柄。
8. **对 §5 自检**：逐条过自检清单，任一不过 = 不许交付。
9. **构建冒烟**：跑固定验证流程（全绿才算）。
10. **贴结果**：回复简短省 token，写明改了什么、验证结果、遗留项。

## 本项目要点（与通用规范不同的地方）

- **语法基线 ES2017**：产物与源码同基线（`vite_config/tools/vite-presets.mjs` 的 `BUILD_TARGET = "es2017"`）。禁 `?.` `??` 对象展开等 ES2018+ 特性；允许箭头函数、`let/const`、模板字符串、`async/await`。ESM 源文件（`packages/shearphoto/src/index.js`、`shearphoto.esm.js`）用 `import.meta`，属 ES2020 语法，由构建降级，acorn 校验时用 `ecmaVersion: 2020` + `sourceType: "module"`；核心与插件脚本用 `ecmaVersion: 2017` + `sourceType: "script"`。
- **零第三方依赖**：不引入 jQuery。类型判断复用 `shearphoto_common/core/shearphoto.js` 已有的 `isFunction`/`isNumber`/`isString`/`isBoolean`/`isUndefined`/`isSymbol`/`isArray`/`isObject`/`isPlainObject`；确需新类型时按 jQuery 最新源码同名方法的语义实现，不写来源注释。
- **生成物勿手改**：`shearphoto.esm.js`（`npm run build:esm` 生成）、核心内 `__shearphoto_css_start__`…`__shearphoto_css_end__` CSS 块（`npm run css:merge` 注入）。改源文件，再跑对应脚本重新生成；插件脚本（`shearphoto-effects.js`、`shearphoto-gif.js`、`shearphoto-heic.js`、`shearphoto-ua.js`、`shearphoto-worker.js`）按源码直接维护。
- **参数默认值唯一落点**：`window.shearphoto.defaults`，init 统一 `normalizeInitOptions(arg)` 归一化，业务代码直接读 `arg.xxx`，不做二次兜底。
- **禁区**：不加 loadTimeout/看门狗；远程图片死连保持现状；不恢复用户未提交的删除或改动；`vite_config/appConfig.js` 的配置改动需随代码一起提交。
- **文档只读**：README.md / README.en.md 是参数唯一来源，`官方开发手册.html` 运行时读取 README；`packages/shearphoto/README.md` 与 `index.d.ts` 需手动同步。

## 交付前最后默念

真值表方向 → 废条件 → 默认参数不二次兜底 → 闭包 ≤2 层不拖大对象 → DOM/style 二次复用必缓存 → 类型校验用项目 helper → 多处逻辑必抽共用方法 → 资源清理 → MD 只读写 → 不写基线 → 验证全绿 → 回复简短省 token。
