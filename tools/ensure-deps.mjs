#!/usr/bin/env node
/**
 * 依赖自检入口：给没有 node 入口脚本的 npm 命令（pre 钩子）调用。
 * 首次运行（没有 node_modules）会自动 npm ci；依赖齐全时静默通过。
 */
import { ensureDependencies } from "./deps.mjs";

if (!(await ensureDependencies())) process.exit(1);
