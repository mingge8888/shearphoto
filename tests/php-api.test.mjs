/**
 * PHP 截图接口集成测试
 * 覆盖：比例、宽高、类型、大小、空文件、上传张数、成功保存、原子性、PNG 改后缀。
 * 使用临时目录和独立 PHP 内置服务器，不写入项目真实的截图目录。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import sharp from "sharp";
import { findPhp, phpIniPath, projectRoot } from "../tools/php-runtime.mjs";

const phpBin = findPhp();
const phpAvailable = (() => {
	const probe = spawnSync(phpBin, ["-v"], { encoding: "utf8" });
	return !probe.error && probe.status === 0;
})();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createImage(width, height, format, color) {
	const pipeline = sharp({
		create: {
			width,
			height,
			channels: 3,
			background: color || { r: 40, g: 120, b: 210 }
		}
	});
	if (format === "png") return pipeline.png().toBuffer();
	if (format === "webp") return pipeline.webp().toBuffer();
	if (format === "gif") return pipeline.gif().toBuffer();
	if (format === "tiff") return pipeline.tiff().toBuffer();
	return pipeline.jpeg().toBuffer();
}

async function getFreePort() {
	const net = await import("node:net");
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.once("error", reject);
		server.listen(0, "127.0.0.1", () => {
			const port = server.address().port;
			server.close(() => resolve(port));
		});
	});
}

test("PHP 接口错误返回、成功保存与原子性", async (t) => {
	if (!phpAvailable) {
		t.skip("未找到可用的 PHP，跳过 PHP 接口测试");
		return;
	}

	const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "shearphoto-php-api-"));
	const phpDir = path.join(tempRoot, "shearphoto_common", "php");
	const saveDir = path.join(tempRoot, "shearphoto_common", "file", "shearphoto_file");
	fs.mkdirSync(phpDir, { recursive: true });
	fs.mkdirSync(saveDir, { recursive: true });
	fs.copyFileSync(
		path.join(projectRoot, "shearphoto_common", "php", "shearphoto.php"),
		path.join(phpDir, "shearphoto.php")
	);
	fs.writeFileSync(
		path.join(phpDir, "shearphoto.config.php"),
		`<?php
$ShearPhoto["config"] = array(
	"proportional" => 1 / 1,
	"imageTypes" => array("jpg", "png", "gif", "webp"),
	"upMaxWH" => array(250, 100, 50),
	"uploadMaxSize" => 5,
	"cors" => ""
);
`
	);

	let server = null;
	let serverError = "";
	const port = await getFreePort();
	const url = "http://127.0.0.1:" + port + "/shearphoto_common/php/shearphoto.php";

	function savedCount() {
		return fs.readdirSync(saveDir).filter((name) => !name.startsWith(".")).length;
	}

	async function post(files, fields, separate) {
		const form = new FormData();
		if (fields) {
			for (const key of Object.keys(fields)) form.append(key, fields[key]);
		}
		for (let i = 0; i < files.length; i++) {
			const file = files[i];
			const key = separate ? "upImg" + (i + 1) : (files.length > 1 ? "upImg[]" : "upImg");
			form.append(key, new Blob([file.data], { type: file.type }), file.name);
		}
		const response = await fetch(url, { method: "POST", body: form });
		const text = await response.text();
		let json = null;
		try {
			json = JSON.parse(text);
		} catch {
			json = null;
		}
		return { response, text, json };
	}

	function assertError(result, message) {
		assert.equal(result.response.status, 200, "错误也应返回 HTTP 200");
		assert.match(
			result.response.headers.get("content-type") || "",
			/application\/json/,
			"错误响应应为 JSON"
		);
		assert.deepEqual(result.json, { erro: message }, "错误内容不符合预期：" + result.text);
	}

	async function expectFailure(files, message, fields, label) {
		const before = savedCount();
		const result = await post(files, fields);
		assertError(result, message);
		assert.equal(savedCount(), before, (label || "失败场景") + " 不应写入任何文件");
		return result;
	}

	try {
		server = spawn(phpBin, [
			"-c", phpIniPath(),
			"-d", "upload_max_filesize=64M",
			"-d", "post_max_size=64M",
			"-S", "127.0.0.1:" + port,
			"-t", tempRoot
		], {
			stdio: ["ignore", "ignore", "pipe"]
		});
		server.stderr.on("data", (chunk) => {
			serverError += String(chunk);
		});

		let ready = false;
		for (let i = 0; i < 60; i++) {
			try {
				const response = await fetch(url);
				if (response.status === 200) {
					ready = true;
					break;
				}
			} catch {
				/*等待 PHP 启动*/
			}
			await sleep(100);
		}
		assert.ok(ready, "PHP 服务未启动：" + serverError);

		const square250 = await createImage(250, 250, "jpeg");
		const square100 = await createImage(100, 100, "png");
		const square50 = await createImage(50, 50, "webp");
		const gif50 = await createImage(50, 50, "gif");
		const wide80x60 = await createImage(80, 60, "jpeg");
		const square300 = await createImage(300, 300, "jpeg");
		const odd40x30 = await createImage(40, 30, "jpeg");
		const tiff80 = await createImage(80, 80, "tiff");
		const png250 = await createImage(250, 250, "png");
		const bigJpeg = Buffer.concat([await createImage(50, 50, "jpeg"), Buffer.alloc(6 * 1024 * 1024)]);

		await t.test("空上传：返回明确错误，不写文件", async () => {
			await expectFailure([], "没有接收到上传文件，请至少上传 1 张图片", { userId: "1" }, "空上传");
		});

		await t.test("超过张数：返回上限和本次数量，不写文件", async () => {
			const files = [1, 2, 3, 4].map((i) => ({
				data: square250,
				type: "image/jpeg",
				name: "n" + i + ".jpg"
			}));
			await expectFailure(files, "最多只能上传 3 张图片，本次上传了 4 张", null, "超过张数");
		});

		await t.test("第1张比例错误：返回第1张和具体原因", async () => {
			await expectFailure(
				[{ data: wide80x60, type: "image/jpeg", name: "wide.jpg" }],
				"第1张图片：比例不符合要求，需要 1:1，当前为 80x60",
				null,
				"第1张比例错误"
			);
		});

		await t.test("第2张比例错误：返回第2张和具体原因，不写部分文件", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: wide80x60, type: "image/jpeg", name: "wide.jpg" }
				],
				"第2张图片：比例不符合要求，需要 1:1，当前为 80x60",
				null,
				"第2张比例错误"
			);
		});

		await t.test("第3张比例错误：返回第3张和具体原因", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "a.jpg" },
					{ data: square100, type: "image/png", name: "b.png" },
					{ data: odd40x30, type: "image/jpeg", name: "c.jpg" }
				],
				"第3张图片：比例不符合要求，需要 1:1，当前为 40x30",
				null,
				"第3张比例错误"
			);
		});

		await t.test("1:1 允许 1px 取整误差：100x99 通过", async () => {
			const before = savedCount();
			const result = await post([
				{ data: await createImage(100, 99, "jpeg"), type: "image/jpeg", name: "round.jpg" }
			]);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "1px 取整误差应视为比例合法");
			assert.deepEqual([result.json[0].ImgWidth, result.json[0].ImgHeight], [100, 99]);
			assert.equal(savedCount(), before + 1);
		});

		await t.test("1:1 超过 1px 取整误差：100x98 仍拒绝", async () => {
			await expectFailure(
				[{ data: await createImage(100, 98, "jpeg"), type: "image/jpeg", name: "bad.jpg" }],
				"第1张图片：比例不符合要求，需要 1:1，当前为 100x98",
				null,
				"1:1 超出取整误差"
			);
		});

		await t.test("第2张宽高超限：返回第2张和宽高错误", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: square300, type: "image/jpeg", name: "big.jpg" }
				],
				"第2张图片：宽和高都不能超过 100px，当前为 300x300",
				null,
				"第2张宽高超限"
			);
		});

		await t.test("第2张类型错误：返回第2张和无法识别", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: Buffer.from("not an image"), type: "image/jpeg", name: "fake.jpg" }
				],
				"第2张图片：无法识别，请上传有效的图片文件",
				null,
				"第2张类型错误"
			);
		});

		await t.test("第2张格式不允许：返回第2张和允许格式", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: tiff80, type: "image/tiff", name: "photo.tiff" }
				],
				"第2张图片：格式不允许，仅支持 JPG、PNG、GIF、WebP",
				null,
				"第2张格式不允许"
			);
		});

		await t.test("第2张空文件：返回第2张和空文件原因", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: Buffer.alloc(0), type: "image/jpeg", name: "empty.jpg" }
				],
				"第2张图片：文件大小为 0，请重新选择图片",
				null,
				"第2张空文件"
			);
		});

		await t.test("第2张超过大小：返回第2张和大小限制", async () => {
			await expectFailure(
				[
					{ data: square250, type: "image/jpeg", name: "ok.jpg" },
					{ data: bigJpeg, type: "image/jpeg", name: "huge.jpg" }
				],
				"第2张图片：单张大小不能超过 5MB",
				null,
				"第2张超过大小"
			);
		});

		await t.test("合法 2 张：返回 2 项结果并保存 2 张", async () => {
			const before = savedCount();
			const result = await post([
				{ data: square250, type: "image/jpeg", name: "a.jpg" },
				{ data: square100, type: "image/png", name: "b.png" }
			]);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "成功响应应为数组");
			assert.equal(result.json.length, 2);
			assert.deepEqual(
				result.json.map((item) => [item.ImgWidth, item.ImgHeight]),
				[[250, 250], [100, 100]]
			);
			assert.equal(savedCount(), before + 2);
		});

		await t.test("合法 3 张：返回 3 项结果并保存 3 张", async () => {
			const before = savedCount();
			const result = await post([
				{ data: square250, type: "image/jpeg", name: "a.jpg" },
				{ data: square100, type: "image/png", name: "b.png" },
				{ data: square50, type: "image/webp", name: "c.webp" }
			]);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "成功响应应为数组");
			assert.equal(result.json.length, 3);
			assert.deepEqual(
				result.json.map((item) => [item.ImgWidth, item.ImgHeight]),
				[[250, 250], [100, 100], [50, 50]]
			);
			assert.equal(savedCount(), before + 3);
		});

		await t.test("合法 GIF：按 image/gif 保存为 .gif", async () => {
			const before = savedCount();
			const result = await post([
				{ data: gif50, type: "image/gif", name: "a.gif" }
			]);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "成功响应应为数组");
			assert.equal(result.json.length, 1);
			assert.match(result.json[0].ImgName, /\.gif$/);
			assert.deepEqual([result.json[0].ImgWidth, result.json[0].ImgHeight], [50, 50]);
			assert.equal(savedCount(), before + 1);
		});

		await t.test("upImg1/upImg2 分开传：兼容并保存 2 张", async () => {
			const before = savedCount();
			const result = await post([
				{ data: square250, type: "image/jpeg", name: "a.jpg" },
				{ data: square100, type: "image/png", name: "b.png" }
			], null, true);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "成功响应应为数组");
			assert.equal(result.json.length, 2);
			assert.equal(savedCount(), before + 2);
		});

		await t.test("PNG 改后缀为 .jpg：按真实类型识别并保存为 .png", async () => {
			const before = savedCount();
			const result = await post([
				{ data: png250, type: "image/jpeg", name: "renamed.jpg" }
			]);
			assert.equal(result.response.status, 200);
			assert.ok(Array.isArray(result.json), "成功响应应为数组");
			assert.equal(result.json.length, 1);
			assert.match(result.json[0].ImgName, /\.png$/, "PNG 内容应保存为 .png");
			assert.equal(result.json[0].ImgWidth, 250);
			assert.equal(result.json[0].ImgHeight, 250);
			assert.equal(savedCount(), before + 1);
		});
	} finally {
		if (server) {
			server.kill("SIGTERM");
			await sleep(150);
		}
		fs.rmSync(tempRoot, { recursive: true, force: true });
	}
});

test("PHP 比例校验：小图、大图与 1px 取整", async (t) => {
	if (!phpAvailable) {
		t.skip("未找到可用的 PHP，跳过 PHP 接口测试");
		return;
	}

	const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "shearphoto-php-ratio-"));
	const phpDir = path.join(tempRoot, "shearphoto_common", "php");
	const saveDir = path.join(tempRoot, "shearphoto_common", "file", "shearphoto_file");
	fs.mkdirSync(phpDir, { recursive: true });
	fs.mkdirSync(saveDir, { recursive: true });
	fs.copyFileSync(
		path.join(projectRoot, "shearphoto_common", "php", "shearphoto.php"),
		path.join(phpDir, "shearphoto.php")
	);
	const configPath = path.join(phpDir, "shearphoto.config.php");
	function writeConfig(proportionPhp, tolerancePhp) {
		fs.writeFileSync(
			configPath,
			`<?php
$ShearPhoto["config"] = array(
	"proportional" => ${proportionPhp},
	"proportionalTolerance" => ${tolerancePhp || '"auto"'},
	"imageTypes" => array("jpg"),
	"upMaxWH" => array(0),
	"uploadMaxSize" => 5,
	"cors" => ""
);
`
		);
	}
	writeConfig("1 / 1");

	let server = null;
	const port = await getFreePort();
	const url = "http://127.0.0.1:" + port + "/shearphoto_common/php/shearphoto.php";
	const cache = new Map();

	function savedCount() {
		return fs.readdirSync(saveDir).filter((name) => !name.startsWith(".")).length;
	}

	async function imageFor(width, height) {
		const key = width + "x" + height;
		if (!cache.has(key)) cache.set(key, await createImage(width, height, "jpeg"));
		return cache.get(key);
	}

	async function postOne(width, height) {
		const form = new FormData();
		form.append("upImg", new Blob([await imageFor(width, height)], { type: "image/jpeg" }), width + "x" + height + ".jpg");
		const response = await fetch(url, { method: "POST", body: form });
		const text = await response.text();
		let json = null;
		try {
			json = JSON.parse(text);
		} catch {
			json = null;
		}
		return { response, text, json };
	}

	async function expectPass(width, height) {
		const before = savedCount();
		const result = await postOne(width, height);
		assert.equal(result.response.status, 200);
		assert.ok(Array.isArray(result.json), width + "x" + height + " 应通过，实际：" + result.text);
		assert.deepEqual([result.json[0].ImgWidth, result.json[0].ImgHeight], [width, height]);
		assert.equal(savedCount(), before + 1);
	}

	async function expectFail(width, height, ratioText) {
		const before = savedCount();
		const result = await postOne(width, height);
		assert.deepEqual(result.json, {
			erro: "第1张图片：比例不符合要求，需要 " + (ratioText || "1:1") + "，当前为 " + width + "x" + height
		});
		assert.equal(savedCount(), before, width + "x" + height + " 不应写入文件");
	}

	try {
		server = spawn(phpBin, [
			"-c", phpIniPath(),
			"-d", "upload_max_filesize=64M",
			"-d", "post_max_size=64M",
			"-S", "127.0.0.1:" + port,
			"-t", tempRoot
		], {
			stdio: ["ignore", "ignore", "pipe"]
		});
		let serverError = "";
		server.stderr.on("data", (chunk) => {
			serverError += String(chunk);
		});

		let ready = false;
		for (let i = 0; i < 60; i++) {
			try {
				const response = await fetch(url);
				if (response.status === 200) {
					ready = true;
					break;
				}
			} catch {
				/*等待 PHP 启动*/
			}
			await sleep(100);
		}
		assert.ok(ready, "PHP 服务未启动：" + serverError);

		await t.test("小图 1:1 精确尺寸全部通过", async () => {
			for (const [width, height] of [[1, 1], [2, 2], [10, 10], [50, 50], [100, 100], [250, 250]]) {
				await expectPass(width, height);
			}
		});

		await t.test("小图 1px 取整误差通过", async () => {
			for (const [width, height] of [[100, 99], [99, 100], [50, 49], [49, 50], [250, 249]]) {
				await expectPass(width, height);
			}
		});

		await t.test("大图 1:1 精确尺寸全部通过", async () => {
			for (const [width, height] of [[1000, 1000], [4000, 4000]]) {
				await expectPass(width, height);
			}
		});

		await t.test("大图 1px 取整误差通过", async () => {
			for (const [width, height] of [[1000, 999], [4000, 3999], [3999, 4000]]) {
				await expectPass(width, height);
			}
		});

		await t.test("小图真实比例错误仍拒绝", async () => {
			for (const [width, height] of [[1, 2], [2, 1], [5, 4], [20, 19], [40, 39], [100, 98], [98, 100], [80, 60], [40, 30]]) {
				await expectFail(width, height);
			}
		});

		await t.test("大图真实比例错误仍拒绝", async () => {
			for (const [width, height] of [[1000, 980], [4000, 3000]]) {
				await expectFail(width, height);
			}
		});

		await t.test("3:4 分数比例：小图、大图与取整", async () => {
			writeConfig(JSON.stringify("3/4"));
			for (const [width, height] of [[300, 400], [301, 400], [100, 133], [100, 134], [10, 13], [10, 14]]) {
				await expectPass(width, height);
			}
			for (const [width, height] of [[100, 140], [80, 60], [10, 15]]) {
				await expectFail(width, height, "3:4");
			}
		});

		await t.test("3:10 比例：小数除不尽时的取整与拒绝", async () => {
			writeConfig("3 / 10");
			for (const [width, height] of [[3, 10], [15, 50], [30, 100], [30, 99], [30, 98], [10, 33], [10, 34], [10, 35], [300, 1000], [1500, 4999]]) {
				await expectPass(width, height);
			}
			for (const [width, height] of [[30, 96], [10, 36], [32, 100], [1500, 4000]]) {
				await expectFail(width, height, "3:10");
			}
		});

		await t.test("proportionalTolerance = 0：严格比例", async () => {
			writeConfig("1 / 1", "0");
			await expectPass(100, 100);
			await expectFail(100, 99);
			await expectFail(50, 49);
		});

		await t.test("proportionalTolerance = 2：固定 2px 容差", async () => {
			writeConfig("1 / 1", "2");
			await expectPass(100, 98);
			await expectFail(100, 97);
		});
	} finally {
		if (server) {
			server.kill("SIGTERM");
			await sleep(150);
		}
		fs.rmSync(tempRoot, { recursive: true, force: true });
	}
});
