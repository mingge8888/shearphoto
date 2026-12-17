 <template>
	<div class="shearphoto-demo">
		<header class="shearphoto-demo-head">
			<div class="shearphoto-demo-head-main">
				<img class="shearphoto-demo-head-avatar" src="@img/avatar.png" alt="ShearPhoto 作者头像" width="56"
					height="56" />
				<div>
					<h1>ShearPhoto 3.0 正式版 · Vue 3 示例</h1>
					<p class="shearphoto-demo-meta">作者：明哥（大头仔） · 联系QQ：399195513 · 版权所有 © 2026 ShearPhoto</p>
					<p>适用于 Vite / Vue CLI 脚手架，组件参数、事件与方法请参考官方开发手册。</p>
				</div>
			</div>
			<div class="shearphoto-demo-head-actions">
				<a class="shearphoto-demo-link" href="官方开发手册.html" target="_blank" rel="noopener noreferrer"
					title="在新窗口打开官方开发手册">
					<span class="shearphoto-demo-link-icon" aria-hidden="true">
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
							stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
							<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
							<path d="M8 7h8M8 10.5h6" />
						</svg>
					</span>
					<span class="shearphoto-demo-link-text">
						<strong>官方开发手册</strong>
						<small>参数 · 回调 · 移动端</small>
					</span>
					<svg class="shearphoto-demo-link-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none"
						stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
						aria-hidden="true">
						<path d="M7 17 17 7M8 7h9v9" />
					</svg>
				</a>
				<span v-if="ready" class="shearphoto-demo-badge">组件已就绪</span>
			</div>
		</header>

		<div class="shearphoto-demo-card">
			<div class="shearphoto-demo-panel">
				<div class="shearphoto-demo-panel-head">
					<strong>外部接口调用示例</strong>
					<span v-if="completeData" class="shearphoto-demo-status">已生成 {{ completeData.length }} 种尺寸</span>
					<span v-else>按钮直接调用组件方法，效果与插件内置工具条一致</span>
				</div>
				<div class="shearphoto-demo-env">
					<span class="shearphoto-demo-env-main">
						<span class="shearphoto-demo-env-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
						</span>
						<span class="shearphoto-demo-env-label">内置后端环境</span>
					</span>
					<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[options.uploadUrl].status">{{ backendEnvs[options.uploadUrl].text }}</span>
				</div>
				<div class="shearphoto-demo-toolbar">
					<div class="shearphoto-demo-group">
						<span class="shearphoto-demo-group-label">图片</span>
						<button type="button" @click="load">导入图片</button>
						<button type="button" @click="importAlbum">导入相册</button>
						<button type="button" @click="chooseExternalFile">外部选图</button>
						<button type="button" @click="again">重新选择</button>
						<input ref="externalFile" class="shearphoto-demo-file-input" type="file" accept="image/*,.heic,.heif,.hif,.avif,.jxl,.apng,.bmp" hidden style="display:none" @change="onExternalFile" />
					</div>
					<div class="shearphoto-demo-group">
						<span class="shearphoto-demo-group-label">编辑</span>
						<button type="button" @click="zoom(1.2)">放大</button>
						<button type="button" @click="zoom(1 / 1.2)">缩小</button>
						<select v-model="selectedEffect" class="shearphoto-demo-effect-select" title="选择后立即调用特效"
							@change="applyEffect">
							<option value="" disabled>调用特效</option>
							<option value="美肤">美肤</option>
							<option value="素描">素描</option>
							<option value="黑白">黑白</option>
							<option value="复古">复古</option>
							<option value="柔焦">柔焦</option>
							<option value="原图">原图</option>
						</select>
						<button type="button" @click="rotate('left')">向左旋转</button>
						<button type="button" @click="rotate('right')">向右旋转</button>
						<button type="button" @click="setSquare">1:1</button>
						<button type="button" @click="setPortrait">3:4</button>
					</div>
					<div class="shearphoto-demo-group">
						<span class="shearphoto-demo-group-label">输出</span>
						<button type="button" @click="save">保存截图</button>
					</div>
					<div class="shearphoto-demo-group">
						<span class="shearphoto-demo-group-label">语言</span>
						<select class="shearphoto-demo-lang-select" title="调用外部接口动态切换语言" @change="changeLang">
							<option value="zh" selected>简体中文</option>
							<option value="zh-TW">繁体中文</option>
							<option value="en">English</option>
							<option value="ja">日本語</option>
							<option value="ko">한국어</option>
							<option value="ru">Русский</option>
							<option value="de">Deutsch</option>
						</select>
					</div>
					<div class="shearphoto-demo-group">
						<span class="shearphoto-demo-group-label">提示</span>
						<select class="shearphoto-demo-tip-type" title="选择提示类型并呼起" @change="showTip">
							<option value="" selected disabled>呼起提示</option>
							<option value="info">普通提示</option>
							<option value="success">成功提示</option>
							<option value="wait">等待提示</option>
							<option value="error">错误提示</option>
						</select>
						<button type="button" @click="hideTip">收起提示</button>
					</div>
				</div>
			</div>

			<div class="shearphoto-demo-stage">
				<!-- container 由组件自动注入，不要写在 options 里 -->
				<ShearPhoto ref="photoRef" :options="options" @complete="handleComplete" @ready="handleReady" />
			</div>
		</div>

		<div class="shearphoto-demo-card">
			<div class="shearphoto-demo-panel">
				<div class="shearphoto-demo-panel-head">
					<strong>实例 2（自由方形截框 ）</strong>
					<span>roundCrop: false、previewRound: false，截框与预览都是自由方形 ，其余参数与实例 1 一致</span>
				</div>
				<div class="shearphoto-demo-env">
					<span class="shearphoto-demo-env-main">
						<span class="shearphoto-demo-env-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
						</span>
						<span class="shearphoto-demo-env-label">内置后端环境</span>
					</span>
					<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[squareOptions.uploadUrl].status">{{ backendEnvs[squareOptions.uploadUrl].text }}</span>
				</div>
			</div>
			<div class="shearphoto-demo-stage">
				<ShearPhoto :options="squareOptions" @ready="importDemoAlbum" />
			</div>
		</div>

		<div class="shearphoto-demo-card">
			<div class="shearphoto-demo-panel">
				<div class="shearphoto-demo-panel-head">
					<strong>实例 3（3:4 长方形截框 · 关闭特效）</strong>
					<span>proportional: [0.75, …] 与 preview: [["18%", "24%"]] 都是 3:4 长方形，HTML5Effects: false 移除截图特效栏，其余参数与实例 1 一致</span>
				</div>
				<div class="shearphoto-demo-env">
					<span class="shearphoto-demo-env-main">
						<span class="shearphoto-demo-env-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
						</span>
						<span class="shearphoto-demo-env-label">内置后端环境</span>
					</span>
					<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[noEffectsOptions.uploadUrl].status">{{ backendEnvs[noEffectsOptions.uploadUrl].text }}</span>
				</div>
			</div>
			<div class="shearphoto-demo-stage">
				<ShearPhoto :options="noEffectsOptions" @ready="importDemoAlbum" />
			</div>
		</div>

		<div class="author">
			<img class="author-avatar" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA8CAIAAAC1nk4lAAAACXBIWXMAAAAnAAAAJwEqCZFPAAAAIGNIUk0AAHolAACAgwAA+f8AAIDpAAB1MAAA6mAAADqYAAAXb5JfxUYAACAGSURBVHjaLJn5r+dndd/P8jyf9bsv93v3e2fmzmYzgI3xYDCL7YQAISGkTUlUpSRtWjVKpDTpD43UJT9UapVWlZAoqZpKWWibpQRCgIYEMDR2MAbvxp7xrHfuvt/v/lmf5zn9YfIHHB3p6H3OeZ/Xwb/8+n9HYE8DIgNqzUwExqJSTITCypHzRDOoksABeASkBEEJaGIlSOSK8WBvPDpQpKf9/enRyQs/vPX8a9c3doYno8Q6CBSjdnEc12IOFGvCxmzvQz/y1Ife/9Rst6e0NiXasgQmcLkI5gIiqAWczZ0VRBRxJZQGHBoAEHz6r/8HMQMigAYiJlKkRJCYmNkCCIomVKycoBAQAZMHGDhCBSiSiSuvPffNza1reWaT8fiZF2+/evOgtCgixESCguicJUZFJEwiYMRqDy5dXLr67qsXz104u3b27OoFxQzWihAKloDGZIICQugsgAiYwlkUFHH4naf/AEEDgEViFoVEwIJCpBBBCAQRSXuKrQCRMBFQgByAWEU0mRw+98w3n/3Wdwb9ZDCeFEbWdwf3a+NAAl97yjfG5HluxAEwEISB5yvPgSXlmCHL0qX53i//409/8MkfQaoaAQZnRXLrUCwKisstyP1YEHBSKiElyITIIJoIRIwrHaHHSqwDIEQiBAdCxIgAAiCGSBjMCy98/y+++pXnv/eD8aSwhqxxAuR5yve0H3pIqDzIU2ONI2IlDOp+ckCbWWuLQmqVsBJXd3b6n/nM54727vzIR3+60Vkk9EtbMrNzQBaElIgDxwQCACUg/8Iv/AMm1IiaHYoIACjFiKgQlEIMiFgRESMRIhGgx6SI7Fe++ue//Z8+88NXb5eFMDOCcwBA6Ieq04nCkK0zaZYbUwKA9hgFjBGtVaDZYyiNSxI3nhZFbhD4dJxsrt/dWb9h0r1OtxWEFUBQ4BgJkAABxDA4EUESBSCIiIAIZJEEgJlRlDhkTYoASQAIUAEyigMWFPd/v/oXn/3c7w5PMj/QYgUsBIHvjK1W4mroi8lKA1maWitxEGvfy9KigCLQFGofHUzzJCmsRQBCJzCeZAKydVwcPnPt9sZekWTve+rDQW0B2XcgpTCiI0YnIiAoohQyMAiSA6UQHQqwElFEpBmYgElZAAFEIWAFULz04vd+7w8+74xbaDX3hwPtkUJkzbXAiypekZW+0uJEsVevhM16fZoaW3K90XBgB0fHzqJBYkBiEAQkYYVgoCwRnLxy63D783/plH7iyY+p2qxFYRbSaK2SsrAWyJEiZkQgEEvoABjROkYETYgoiECADgnFOTCag3vrO7//e398ejSc7bXzqeu2O0Ec7O0eAjlC8JmXl1qTaTZO0m6sO60mkRqODmt1f3a2t72zm04LIjBAHiECsCKDCOzEiFLaGhNr7+Ro+p9+50/8uPG+Jz8WxO3RtRvlcy/YSWpO+v7Vt8VPPq6slBp8R4gggsSgHDhBBBQBFJECtLMCCErxdNL/n3/6p8fj5NzqWS+Kitixp6d5Cgo8L0AN7Xot8lSZq8p8r92IjGBaWoxD7ft5YbI0qdSCNDexs6xVhhCEwTQp6lE0Gk00E/ue5/mhSFqW/+0P/0xVW0888REtMv3Kc7fNDuXmLHP1qfcqEQFwBEpAABwgIDp0bAtxCggAqQQHSilC+JMvfuHlV1+ZqdX8qDrNpD1TR5TxblKvRp6iWj1e6DSPBiMBOndmJS+yLLOVTjVFrxJUtjc2BF0jUr6HYlWv19rtDxVxVPGXFmfvvnUPPPB97nSbgRdluU3GJ3/0+T+ajpMPPHI1WpgJ9o7FJ9k9ssOpUsyCRGg9QCAFyFrQoXMiJMxeAMyAViMdH2zevPbaaqeNgpt7h15QL2PJsjQKK4HGXkXHlUgrbLcbVnwkz9is123VZuaqzcXRaJwmmUvGEZfT/tgq6sy2wzg6Ohq06kGvHR1XfEscxnpuptnozCHQ0S4UmXn9hz+8/ODl1sJMc2fzJJ4Ux0e4faiINRMo8gnACQAKyn1ll8yoCBVrQQX5+PvPftNMpqnh4bgoMtNqhqfjoVK4uDBLZclUaDDaRyqdF1azJHFprpsEAHEQFUmxOLs4F3rJYPtklDTrjdmZGZxXKtjOs7xRiTvdduHEAtUaFZL08GhUiyPd1FrpZ77/4vu7IQWesHLWFHfXlSCSIyBy93UsAihApEEJiIhDWyrMX3rh289/7xUH4TBNi9L1Zproiulw0GvXAyqNM0lSBJB3NAfaP83ydDK21uwentAo88Nqu93tLi/V9Ln9u28A89Th7MxMXK1Wo+pkPGjXq0h+mtthYhjj7a0Nbc3mUTK70K2xW9+4e2X5gXnl17W2vi1vbShCKEBrQAUAgIgChEAaCAmJhEBcMj381refzY0CFThbVEM/zc14ejLfrC1XeE4XOyenypIvpqWibrda3j3hAA/G6fHeRHFw9sxKTQrPlq35dj28LGg3TvpFmTdVuzc7F0c61vrMykqSmcP+6KQ/qlaau/dup6VZv7tdCyIVR3cHg3bN93JxgTL39pRYVPx3LSfkQJCIgNEZBEBBQO2uXXtra3fkB0E2HnZivXVwXK1Xr5w/szZT6cRcZaWztMwhDuILb7tYq1aYfV2rPvPCy+Nxcnl5oRHSbFUVeb9dWcZqvL95uHc8PjodQ5hVNSvj0mLqz3Xazfba8uLTf/N85HmdmZlbt9fHJ5lxb60szb45NmvVcDb1+l4pw6lCRcAgDIzkHFrnLIgGEIT76i6T9MVXXvPr1cHRcZ5kWZoi8pVLF6++/UKT8+WVxXI6OXt2UkymHPqLly/aEtq95cKVd67d7IbV9zz20MloNL88NzgezC/O90/7C93O3Xsb+/uncdxVOp/ReGdra67iz5wNO63641fOf+e5FwZWFudnX7l592B/FAhW39GUzgpuHQbIJvaUOTkQl6eZwaxUzVY4s+DECVhkAAfkYNgfHOzu7u2fjoeDySTVqNYunOnVg0bMa6sPNnotk0wRhKxRfqD8wDpFpPLJyTvOn4uajd7S0hxByVittypxQxwV8726BzUSH9Ou5uVO+9ob1/LxNAwCArl85dJbN65du3UPmVfm2tubg2maj06PJw9frVz9R4045ihQ+5//XaQCC8Isjx++Gn3yZ9GBK62nFbJCxds76zdvbo5SGI5TclZFYZEZ7Yp65NeaVYXgR3VgEigRGcBXCllp9mceePKjpNg6rPhhYvI4qpgyjeJYh8HZxV7Vk9Z8a3l+7vjeRkAcxpEzhXVpXJt9+MHLb7x5Z2M4XJltHR0OS1ueHhxf39x65KMfU35s8kypchJ2qzYRKA2O+tbmgqwcutKUKKGCG29dm05KJM9kVmtMsqzI03pFVePIGQcaQZEQCilxAOKINSpiqjWWZ60zRZ77XsBZpj0/K6YBU2dmbry8Ggd64dLbF86dscPRfD1q1ussLhuelt3lxbXzl1YXjm5MUUgRZlmZZOb2+t3h0dFczzPGKkuRMZFuNLgX4PICkwLtiwNUoICBJEmTMk/GNgWQ0t63iHnD51atxohOHKCgcygOgQEd3z8gfJ8oUASBrgCT8itOAD1GY4O43l1cjkI9s7CkwlqzWVue7zQqYbPV3d+6gVqiRuP80uzm6dGt7dM0KclHEPQUjYf9+ZmedqXq/uyniVl04DSBZP3t9bzIbZZJUZRFDmJ21jenRelEO0LnjFZ4rtM5s7SifE0sDOKMRWTnhDzN2kflofI1+agIiEn7KMJirXUKI6cdsGotnql0ZuJmTwdhc+WCJah1el5cbcyvsihgt3TujPfGzfE0D7UmTeJMt90kFOucdU69/Px3yBRSGkRGMZ4wEbBSCokUe5rK8dRpX4sqs8wY6HWC9z58fnZulpEJGAAYrfZ8AM068ip10oEAEzIRASpkRhQUgtKBI1GkVOh7FetKpT3F1FpY07V6GEXJ6LQzf1az5wDiVp3YsuYwDErJK6E336n1unPOiENRyca9UKMiLaSQyDAgQAHKWlM4zC1M8hwQEQBASpEHVubf/sBZ9pQDUcSe9pJ8srVzsr6xNU2nqIMwjBvdmUZnpho3oqiilSaiMAyYiUWRElIee34IoBksWOAWRaETqOiKK8ZS5ICktX/10Xff2f9G/3RgLYCF8xfO6TBGRcp56u5g7IwroSwtZhbTMndCWekmRVoYLEqXFgVZIgJSpNC97cxqs9l1Ip7yjo73nvne95954bWtg9M8MU6oFPG0qlQa7YXlT3zypz3i/ni4tX235vEnn/pRQUMoTISoSWvHSgAi369VqtonrgQmg8JZJKx0Fi4+4IK//k5RGGNtFLaa3fkw8IyxjKy+/Pq6ICAAApaCZAmVb6wpTA6IZMRa8RTVq1GAUczSrlXzwlVqwRuvv/47/+vL2/1hbo04AKtQSJyZZHlWJBAMGp1WzQ9AY3fukds333z+jdebtYanVKMea097Onjj1r1b9+6CzUfHJ3GgW612vVWvx/rMwtzK0kKlWnNGnJGsNBag05lFZAJxzqrJWAQAABCcIDlx4DIBAEEREARCLEwZVsjTaMUGfkWzt7l7+Lk/+sLe2LIfqSy3piiyUhzq0AsizwIOTo6/8sUvvfPKw/e2tiZl2pqt99c3d+787eb25urqmcc/eLVArLd673r/4+lg8LU/+9JOnpXr249cfU91ZuU/fvYPuhX48BMfLIy1BAYgirw48h2IQ7SIyooFIBAEBASLAHD/+AUhQBF0DhpRuFwLM8lr1ebWSf+Nje1vP/fc3ihjHUPptCjFSLGzIkHg6cALglB7lY07t27e3suUX9jcvjhqCJZZjnF1Z2i/9d03HnnsoYZWxyd9c3x6dHBye2OHmVVYv3TpARVVv/vKyy++uV7macA+qfKhdz4QhJXSkRNUiOjF4IAQAcH9nc1DAAcCQg4dSmnhwcXZX3z8oT957rsLy2f8avidl15enJ3T4BkjpiytKQAgNzJNptZhLlmrM9tp905P9uKFC83Fi2Uy6R/vv/vKg34tfv61NyMVjqfJwfFBrEqP5GIYy3D89I2bBg0ytBv1tdW54X7fEgzTUT4cvefhB37r3/9Wq7skFkRExDF7iMwKSSkmRkZERmZiJFaECpFwMEmuLPc8TTc3dh++cqk/mijSilGETFmU1o6TYpykWV6UxqZSen5VHJ0eDWZ6C6z1yd72xUurVx99OHPZ9ddfPtld14G/2FspykIUr779wcTarc0NAaOAsskUjSWQPMtE8crqzK/+2q+uXXxIDKEAoigkjiqKFSsmIlK+z6yQyFPa05pJMSGBlNY2ieda1Zfubn788avnlue/98M3nWPrrBNJizLJcuOsiBCCVroaVQlxMh4kyWR3/fbo5KBdb7x1/fq9N9/w82kQ692djfFoXGvXVxaWWt0ZYne6v+3KEgRIU5pmWnm5NZ4nn/rUz3z8xz9pS7nPBqygQ1TkMaJiAIdIighQOVDMACDOgUMUyZUZO9OsVav1WEzuix3lxWgy9hVpxYWxSEwCgFKLQmZliyxLx8gyHe0Hvtdozg4HpxUfPnx+buNO8re7RyuzM2+8eWM4Ory4shIo/ewLLzEBK1TaiyI/TabGOUvWD6P19XXrLCtwTjEBOVVaIZ99RUysNLNPWqMKWClkRZpJgICIhTDJ81oYBqFnnVT8qBZGWZ5PsizJSmscgNPEvtZxHJS2GA76ySRBYzTpyK+HceQke8fa0j/91V/58I9+qBwOKoGq+366c7i9tW6c3dnZHo3HiGKLfDqcghMR8ckLkFZXVtjzLTKydqyRncdITKgUklKIrByEyHGgw4AIjXFYOlMaQ4JOpFuttithSRL4uh5pzQqFiFkxMyGiOGuHo2mRG2IWBEFg9tkLOQh6ofrUJ39i9tI7HnviqU6gp+Npu9FEpKPDQ8Fydn7eWRZB48SIFUCQstusrSwu/szf/1SgAgXKR9TMQlpYiJg1coXJVxiGyvOJtQo8XYnCRrW2MLvcXZxVvneYTgsH5yrV2Fc1n1YrtSjUjKAVasWCICSC1oqQZq1VoDxWWnk69HzMR4+eX3zo4fem06zRm3/H5Qv9o8N2vRkE/mBw6LLpTLPrhwGz0uQxEQAwIYpUK7VWvc1IHjEpCoNAs0JE5WtFhEzEAMjIihv1Rr1aDb1IB9ysN/dH/elwcjw6ff3g8MK5laofBr66uNDZBrW+sZ+W6f0BZKxYUUzMhAUUwqSYgwBdObm8MPMPf/7niViMQc//2BNPHh0eUzWYnW+NXLm7tTlNExBkzabIQCQMwiDShRT1Vg2ApkUGhHEY+54PRHlquT0TEyNrRaiMOGZu1OprZ8/22u1Oq7N2/tLyxcvPP/PdwqTjfPLoxXOd7oxSEBgTE586t398jBZBwJkSgbRW4u6TKvK19rWsNL1/9Ru/vnblYSEtIJm1DQ/xeL8oTEI8KYSEirI4OTgQa4wzofYurV2oN1ul2I//xMfXLj+YFbkiv1KpCiAReUorYdBKISMTk3FFUqSDcS2MlxcXBoNho1Y3tSoHynPBwXB8dDg4f/YMKb/VbD2Y51ka2Un9cJAlRQYKa/VakuRJlokrNWE9rl/qVP/Jpz994Z2PGMu+7xtbkMOo2129fM7Y9ZJYmCfpNBtONLKzRiEtzM/PzcxM0qTRXn7kkcdMYUjQOZMVKaEmQuUFKmJfaYUaiVXklEEz02gpw8xhUHFRrdpbWa01G0WSWCkGaen7PmjEZqT87gc70epM/cbe6dbR4KTIa83u3s4uB9Fyr3fl3OJCJTp36eKDj71fBJkZiciSx874weyZlXw0icKgEtJztzeOsoQ8tBbb9UarWc9c5lTykY/+VK/Ty/MCEQRNlqSeZ8MgJlIq8BVqpVg8ZkUKAm532qEfmLJk5Gar3Wg2652Zw80drfne4LRUKlCOK1FYrzSQZ8/CQ6VJp244HaRpquld9Wq90Wp7UQjgFh58B4SxA3TMQspBDkjIuj53djEr/WjHawS1au2H97Z2h5P+NKnHsaANQv7xpz7x5BMfKfMCxBpAcoKmzNGEQQgAyvMZFPocKfKI3P0lXu91te/vbm1sHx/mDIpRELX2jkajxGZxpUm2QHJBreE1Zz2/TqJMWYgpkBQwMSuLgq70Ki1hFGQghcSk2BqldSWod+pLBYdxeHDcqA4vLcweDwaDNC1Awnr03qc+cv7yI2VRGOfcffsGZAXAQm5KjaBAaWbQShMTESHQpMhOBkM3ms6dWV45f6EeV86dXXvzpZcIvUmaJdNMt7WBUmnNnq+DShDV2Q+QtQDdB8WAko2Px/u3Cw+9sAJebDINAiKWSGmPAqmAzHlxLWp2a0eHaTJexEWltFKIcdhYWilKC+CcoBVRAMToxIqlIslLVSpixeghEIBj1CI0ccmkmCb903f92AdNPgVfLcz3FDsFtjBlnucawRAxMyBYkzvnyAGSsGMGETCso+k0P371tZe2d+5uH3zg4x9Ze9dVrzrDrE73dsZHhzOrK2HcCvyqH9WDRjvPJ5IXRTbFMpGwQUHVgnMOLQIhWBRyDgmsWFOiFlYKgZwIoUIQAZEiywEID9MRMp8cnqwsLK8urirno6Apy8kkAbAozlrAsqBiWpYjYgAILZYASKQEnF+tZgXYLE37J8/88RdgPGivXUQHb/7Ns/lg+P5f/KXGzJLkKbBjzRxXoSh1Os6TU1XtIYViMhFAEAFAELECDkmREQELvLzQ9LWnBAlVCSIgigM/ira3DqbGPnDl7WdWVjd3dp595hnnytLYB9ZWzp+Zd2IIrHMFsiLFRAgoAILICj0ARN+LlxbCSnVxaZFZBge7UhZiZW5tbfWR93TOXGDS1hmCkpEQkMS6ssicDWszrAMkUgj3v1kaSRAAkRCFyAkoDmIQIAQnAAQMgMru7W40662Fy2+bCEyStLcwV23WR3sTQL13eCIEyGhtibkrdZ8DRqUYQKmAFBlBqwCRK41Z7111k4y6ly8nx/u60ulduhLFdSLFyMY6EDDWWhErZKzNijKIqkG1VpQCgEIKwBE6AAIQAbFOCEEQ+bEn3nd4vBfq0CEigWIhAk+Fa5euvHD9tf/9h7/vK92emRuOkru33gQsfUXvffgBQiNQOleIWGKtlU8AAAoQRNASE2pGckQqiCqt2drccrW7GNVqjBqQwAo4ESlLUzpbOueSZJTl2eDo6Gj3sNZuAxE4C2IZCAAdiIAAEN5/zk7LjJQWcBrJibjSskPwfBeEaTZpxtVqvXM6To1Aweg7GA+Go/5ps+k7BCDlCuPSqVVTa0WDBgBhq0sBRoe+rzwkRiZrLQAgKAEEue/VC2MLa42xZVFkZZ4Ptrf/9qtfjzud9txsdaYnIozoHJTWORAiVAzGCUuuRmmmQ09y45Qqi8zY0tOeC1L26Jd/5dfbUeXa9RtPf+trd956USCPPLXWqm/fvFe/ugauRFSAUuZTpRPFXJRTMWOwLghqyja1CkApYs/TsdahIIg4ZxwQihVjbGnyosxMXmTZpCyyV7//wniSnnvnwmTYb/TmCykRCFEEQQQsIjkgREOiOr2l072yyEY+CrJSqDyPSezx0ZHNTVhV9VCvnll+/QfP1BR/4qErM57au7u1+mCvVvecOEBnrcuzPnmEQJOjw9uvvt4/HEZeVIkr9Wan3u1UenPNhVVASoeDNBkJoq5VlMfOgUOX5bkt7NbmttPUnJ/TYTUZ902RoSMLoIlJLPJ9vuacE1tm/NO/8HN727vJuO8rRPRZKdaoOdzaO9EV9f7HH1+/eful117PD7Y/9cgD71yZs1k+7A+d5N2lWURCYGusOANA4kCcNHsLUGIymkLJ+eF4srk/unXn4LXXh3fWj+9u716/fv35725cf2N4uh1EvgDlWTaZjPd29lqdGa09sdbk45KxMdMRgf7wlBkn4/5ofHK0d3dn+/rmrdfV01/9kg48QQBBYseE1rEDk05OX/nBD/7m3PmvPv2NrVdf+LWPPbLWa48nk6Dih4F/cOuw1txcfXDVADu2ZSmSZgFUwkZTBXGl1ZHCC6K2H0cgOjk9TYeTaqPh1aNsOh1OD1DZ0pTCkKUJONq4cas0Fp2MJyOVGFhsHW5vNGZ6tXrv5Hj/6Hi33x88/Y2/+uCjb1ta6K2/dZ2Xzi2dO796vLNtbeH5LIAoNklGlZje9ehT4zT78je+Xvfpww8/0G63hLHI8jQZi3X9o32/EtZabRR2IgCEpElpBLZZliQTV4jPWgdx0OnEM5240UHFBiwG7NWqKtBFWdjCbNzbKgtzcnxQiqvPzB5t7hycHL7ZHy3MdsMg6nXnWq1uFEVf+9IX63Hl8vlz0+Ep1+eaUeCNBkMBjOIqlCqs+B//xJO//i9/7t5B+sUvvwA2H4zL7b39dz201qxWk2maTUcCjgjHJ32lg7jZBULN3n1q4gSsteOjndO7b0329qeH+2Y0kjwf7W3t3702HO6GtRowmLIwiXnz1VePdo6jej2djNH3FtbWdu/du7G3/eVCYkVnqtVao+PEDY73ksHg5o2bewcHm7v77Hku6Z+Ox5NxloWN1sWLvV/65z/1Yx97LIpVkuw9993rCDXfg9394+2Dvfc8dDn0/Gwysa5Uvs/K7x+fOqK4Pk9K+2FA2negAFGRTMeDvb31za07W3euba6/fnR4SzzXWp4lP7AOrOGXn3l248btIkuHu/v5yeDo6PjWzTujwdGwPzgNaztpslCtllkyHQ8hN2sXLt7Z2P7m/3th92iKC2caeVnkRtrd9r/5zX/7kz/5tjhKyrIwVuIIv/C173/md54nR0UyGvYP3nep+8/+3sdheLRz97ZFAmRbpuN00lw8t/zAWhxFQRSjCpi0M+U0mRSTSZ6meZL6cVBpzUbNju95QhpQ37398ne+8BfJIGPx08nU11KQrne6XaSW8oLW3NfLYqMcnvd5d+tuMs21UnlaTEep72sOa17/dDK/MPu5z/6Hn/yJdxOdsiMmTUzjbPDwg2sm73//1X3fr4qvbm3uXVu/d+nc2WYlEifa9xDBWTzYO5yk42q9oX3f8+MgrKq4Vq31mt2lem+lu3i+s3KpOrfiRw1m5Vwm3unqxdr5dyxndlgepWfihW4cLNTqK1FztdZcWDxjJC+nx+1u/KNPfODhK2+7c+PayckxGBNFWiFwWeYf/ugH/utn/92jj8yVtq+YCB0RESokzMrk3Q8/OB7sv3p9hF41Yn1w3H/xzVuVarww3/H8wEJpRayBo/3Dk+O+0l7sB+AxITApVprCUEehQyJn0BhXmpLyZi8IwmZtpn3l6oOrF5Zw8yguKjPtbq3ZtQqHxXBvsN6a1e++eqlebdUqlfmwWGuYCz29XKelhvC//q1P/eff/hfzC3FRFKhYQBgQkAFQkQLxQMwHHr0Icnrtxj55FdR8NEleeeve0XAy26pX44oxYK2IccPDk52trclgUI6HyWl/cHKUTidlNirSUT4ZjvqDw/2Nr3/72Zkz715aesxiD7AOxlUXtb8UDQ/73JiFhV4/2c69QWvGq8+36rOrXhiBTWC6eWaxcvnc3NJSfWUm4r/8xn8hxqLMkUgwETCKNAojIgIxK+esleHVRx5Py8rL17YQPaWpLM3G7t4bN3emJqvXw1AFzgggmLzYPzje2ty6t7F99/btO29d27hxc+ve+snBbjIY/PlfPft/vv1iVJ154n0fKkGYAsKKdZNwLmicqZ8eHm7fO5ymx9FM5MRaonpnOQhiAFOp1vx2Tzdmar2Z2sIy/8ZvfkpEkBUxIIC1fRYg1IIWxAAAElkJrTl39ZEPhNXg2p07mRWtBUwxzu2b61vr27u+Yr8SKObA074OiNgBWAG0zmddqVW79e7pZPLl51+XqHvcT7uL3dX5GQZxqMm1SdivU/vszL1XXhzfPvRr1bjXDuOQPK19H5wY4SSHdJINt+5ANvn/AwBQ5nWfiAyl1AAAAABJRU5ErkJggg==" alt="ShearPhoto 作者肖像"
				width="56" height="56" loading="lazy" decoding="async" />
			<div class="author-info">
				<h3>ShearPhoto 作者</h3>
				<p class="author-name">明哥（大头仔）</p>
			</div>
			<div class="author-meta">
				<p class="author-contact">联系QQ：399195513</p>
				<p class="author-copyright">版权所有 © 2026 ShearPhoto</p>
			</div>
		</div>
		<pre v-if="completeData" class="shearphoto-demo-json">{{ pretty }}</pre>
	</div>
</template>

<script setup>
/*
 * 脚手架接入
 * 1. 安装：npm install shearphoto
 * 2. 注册插件（也可以像本文件一样按需 import 组件）：
 *      import { createApp } from "vue";
 *      import ShearPhotoPlugin from "shearphoto";
 *      import "shearphoto/shearphoto.css";
 *      import App from "./App.vue";
 *      createApp(App).use(ShearPhotoPlugin).mount("#app");
 * 3. 运行时模块（effects / gif / heic / 语言包）由包内动态 import 按需加载，不需要部署，也不需要 pluginUrl；
 *    核心与样式都在 npm 包里，css / images / file 不需要复制
 * 4. options 只在组件挂载时读取一次，挂载后修改不会自动重建
 *
 * 生产环境可以删除的 demo 内容（都是演示用，不影响库本身）：
 *   - importDemoAlbum 和实例 2、3 的 @ready 绑定：本地相册演示
 *   - load() 里从相册取图、importAlbum() 与“导入相册”按钮：演示数据
 *   - 实例 2、3、工具条、完成 JSON、作者信息：纯演示 UI
 *   - extraParams 演示值、beforeSubmit / complete 里的 console.log：换成自己的业务
 * 生产环境把自己服务器上的图片地址交给接口：
 *   instance.ImportAlbum([{ src: "缩略图地址", url: "原图地址" }])
 * 也可以在 options.album 里直接传清单；示例图片构建时复制到 dist/image/shearphoto-photo，
 *   页面按 Vite 的 base（import.meta.env.BASE_URL）拼接 /image/shearphoto-photo（见下方 demoAlbum）
 *
 * 参数说明请参考根目录下：官方开发手册.html
 * 作者：明哥（大头仔） · 联系QQ：399195513
 * 版权所有 © 2026 ShearPhoto
 */
import { computed, ref } from "vue";
import { ShearPhoto } from "shearphoto";
 
// 如果已在 main.js 中 app.use(ShearPhotoPlugin)，可以删掉上面这行 import

const photoRef = ref(null);
const externalFile = ref(null);
const selectedEffect = ref("");
const completeData = ref(null);
const ready = ref(false);

/*示例相册：普通图片清单，src 是列表缩略图，url 是点击后载入的原图；换成自己服务器的地址即可。
  链接按 Vite 的 base 拼接：dev 下 BASE_URL 是 "/"，构建后随 SETTINGS.base（默认 "./" 或 CDN 地址），
  和 js / css / 其它图片走同一套产品链接规则，不额外写死路径*/
const albumBase = import.meta.env.BASE_URL + "image/shearphoto-photo/";
const demoAlbum = [
	{ src: albumBase + "thumb/1.jpg", url: albumBase + "1.jpg" },
	{ src: albumBase + "thumb/2.jpg", url: albumBase + "2.jpg" },
	{ src: albumBase + "thumb/3.jpg", url: albumBase + "3.jpg" },
	{ src: albumBase + "thumb/4.jpg", url: albumBase + "4.jpg" },
	{ src: albumBase + "thumb/5.jpg", url: albumBase + "5.gif" },
	{ src: albumBase + "thumb/6.jpg", url: albumBase + "6.jpg" },
	{ src: albumBase + "thumb/7.jpg", url: albumBase + "7.jpg" },
	{ src: albumBase + "thumb/8.jpg", url: albumBase + "8.jpg" }
];
 
const options = {
	//运行时模块由包内动态 import 接管，不需要 pluginUrl；原生 <script> 用法默认相对核心 JS 地址

	//初始界面语言：中文内置；其它语言由核心按需加载，init 时只请求这一种
	lang: "zh",

	//样式已由 main.js 的内置 CSS 导入打进产物，关闭运行时二次注入，避免规则重复
	injectCss: false,

	//脱机模式：false 时走下面的 uploadUrl；改为 true 可脱离后端本地保存
	localSave: false,

	//截图接口：保留配置；localSave: true 时不会被请求（所有演示后端统一用这个地址）
	uploadUrl: "/api/shearphoto",

	//需要额外参数时才设置，默认不传
	extraParams: {
		userId: 1,
		token: "demo-token"
	},

	//载入图片后的钩子：返回 image 继续；也可返回新地址 / Blob / File 替换
	//afterLoad: function (image) { return image; },

	//提交前钩子：直接修改 postData 即会提交；返回 false 取消本次提交
	beforeSubmit: (postData) => {
		console.log("beforeSubmit:", postData);
		return true;
	},

	//截图完成回调：内置完成界面默认显示，这里只做额外通知
	complete: (serverdata) => {
		console.log("complete:", serverdata);
	},

	//编辑区尺寸
	scopeWidth: '500',
	scopeHeight: '500',

	//[宽高比, 截框初始宽, 截框初始高]；宽高支持百分比，按截图区宽度响应式换算
	proportional: [1, "35%", "35%"],

	//外部接口操作不显示顶部提示
	loadTip: false,

	//截框最小尺寸 / 工作图最大尺寸（auto：跟随截图区宽高自动调整）
	min: 50,
	max: "auto",


	//HTML5 输出
	HTML5Quality: 1,
	HTML5FilesSize: 50,
	HTML5Effects: true,
	HTML5ZIP: [1200, 1], //默认最大边压缩到 1200；不需要压缩时改成 false

	//outputSizes：必填，截图输出宽高上限，数组长度就是生成的数量
	outputSizes: [250, 100, 50],

	//预览与交互
	preview: ['12%'],
	mobilePreview:false,
	 
	traverse: true,
	translate3d: true,
	//是否允许拉伸截框（true 显示 8 个拉伸手点）
	allowResize: true,
	 //预览框圆形
	 previewRound: true,
		//截框圆形显示
	 roundCrop: true,

	//相册默认留空：实例运行后由 importDemoAlbum 用外部接口导入，不在这里传 album
};

//实例 2：方形截框与方形预览，关闭截图特效，其余参数沿用实例 1
const squareOptions = Object.assign({}, options, {
	roundCrop: false,
	previewRound: false,
	HTML5Effects: true,
	proportional: [0, "25%", "25%"],
	preview: '12%',
	mobilePreview:'12%',
});

//实例 3：3:4 长方形截框与预览，关闭截图特效，其余参数沿用实例 1
const noEffectsOptions = Object.assign({}, options, {
	proportional: [0.75, "35%" ],
	roundCrop: false,
	previewRound: false,
	preview: [["9%", "12%"]],
	HTML5Effects: false
});

/*内置后端环境：GET 各实例的 uploadUrl 探测一次，后端返回 { backend, name }；探测不到显示"未检测到"*/
const backendEnvs = ref({});
function detectBackend(url) {
	if (backendEnvs.value[url]) return;
	backendEnvs.value[url] = { status: "loading", text: "检测中…" };
	fetch(url, { cache: "no-store" })
		.then(function (response) { return response.ok ? response.json() : null; })
		.then(function (data) {
			const name = data && typeof data.name === "string" ? data.name.trim() : "";
			backendEnvs.value[url] = name ? { status: "ok", text: name } : { status: "none", text: "未检测到" };
		})
		.catch(function () {
			backendEnvs.value[url] = { status: "none", text: "未检测到" };
		});
}
[options, squareOptions, noEffectsOptions].forEach(function (item) { detectBackend(item.uploadUrl); });

const pretty = computed(() => {
	return completeData.value ? JSON.stringify(completeData.value, null, 2) : "";
});

function handleComplete(serverdata) {
	//serverdata: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }, ...]
	console.log("ShearPhoto @complete:", serverdata);
	completeData.value = serverdata;
}

function handleReady(instance) {
	ready.value = true;
	console.log("ShearPhoto @ready:", instance);
	importDemoAlbum(instance);
}

/*
 * ImportAlbum 的 album 参数格式：
 *   [{ src: "缩略图地址", url: "原图地址" }, ...]
 *   src：列表里显示的小图地址（字符串，必填）
 *   url：点击后载入的原图地址；字符串 / 返回地址的函数 / thenable；不填时用 src
 *   也可直接传字符串数组，此时 src 与 url 用同一个地址
 *   还可传 { list: [...], text: "按钮文案", title: "弹窗标题", show: true }
 * 第二个参数：{ mode: "append", text: "按钮文案", title: "弹窗标题", show: true }
 *   mode：append 追加到现有相册；默认 replace 覆盖
 *   text / title / show：本次导入的按钮文案、弹窗标题、入口显隐
 * 下面 demo 用的是构建时复制到 image/shearphoto-photo 的示例图片，生产改用自己的服务器图片地址
 */
//实例运行后用外部接口导入相册：普通图片对象，点到哪张才按需加载那张原图
//生产环境删除本函数：改用自己的图片地址调用 instance.ImportAlbum(list)
function importDemoAlbum(instance) {
	instance.ImportAlbum(demoAlbum, { mode: "append" });
}

function save() {
	photoRef.value && photoRef.value.save();
}

async function load() {
	//演示按需加载原图：取清单里第 3 张
	photoRef.value && photoRef.value.load(demoAlbum[2].url);
}

async function importAlbum() {
	//默认追加导入：把清单前 3 张追加到现有列表；改传 { mode: "replace" } 可覆盖现有相册
	photoRef.value && photoRef.value.importAlbum(demoAlbum.slice(0, 3), { mode: "append" });
}

function chooseExternalFile() {
	//触发外部 input，选图后交给 loadFile
	externalFile.value && externalFile.value.click();
}

function onExternalFile(event) {
	const file = event.target.files && event.target.files[0];
	if (file) photoRef.value && photoRef.value.loadFile(file);
	event.target.value = "";
}

function zoom(factor) {
	//相对当前大小缩放，1.2 放大 20%
	photoRef.value && photoRef.value.zoom(factor);
}

function applyEffect(event) {
	//调用截图特效：下拉框选中即调用，选项值可用“美肤”或“美肤效果”
	const name = event && event.target ? event.target.value : selectedEffect.value;
	photoRef.value && photoRef.value.applyEffect(name);
}

function rotate(direction) {
	photoRef.value && photoRef.value.rotate(direction);
}

function again() {
	completeData.value = null;
	photoRef.value && photoRef.value.again();
}

function showTip(event) {
	//选择哪种提示类型就呼起哪种，选完自动回到“呼起提示”
	const type = event && event.target ? event.target.value : "";
	if (!type) return;
	photoRef.value && photoRef.value.showTip("这是一条自定义顶部提示，3 秒后自动收起。", {
		type: type,
		duration: 3000
	});
	if (event && event.target) event.target.value = "";
}

function hideTip() {
	photoRef.value && photoRef.value.hideTip();
}

function changeLang(event) {
	//动态切换语言：只切换实例一，语言包由核心按需加载；实例 2、3 保持中文
	const code = event && event.target ? event.target.value : "zh";
	photoRef.value && photoRef.value.setLang(code).then(function () {
		//设置成功，实例一已切换语言
	}, function (error) {
		console.warn("语言包加载失败：" + code, error);
	});
}

function setSquare() {
	photoRef.value && photoRef.value.setProportional(1);
}

function setPortrait() {
	photoRef.value && photoRef.value.setProportional(3 / 4);
}

</script>

<style scoped>.shearphoto-demo{box-sizing:border-box;color:#1f2937;width:98%;margin:0 auto;padding:24px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}.shearphoto-demo-head{justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px;display:flex}.shearphoto-demo-head h1{margin:0 0 6px;font-size:20px}.shearphoto-demo-head p{color:#6b7280;margin:0;font-size:13px}.shearphoto-demo-head p.shearphoto-demo-meta{color:#2563eb;margin-bottom:4px;font-size:12px}.shearphoto-demo-head-actions{flex:none;align-items:center;gap:10px;display:flex}.shearphoto-demo-link{box-sizing:border-box;color:#fff;background:linear-gradient(135deg,#4fc3f7 0%,#2563eb 100%);border:1px solid #ffffffb3;border-radius:999px;flex:none;align-items:center;gap:10px;padding:9px 16px 9px 11px;text-decoration:none;transition:transform .2s,box-shadow .2s,filter .2s;display:inline-flex;position:relative;box-shadow:0 10px 24px #2563eb59,inset 0 1px #ffffff4d}.shearphoto-demo-link:hover{filter:brightness(1.05);transform:translateY(-2px);box-shadow:0 14px 30px #2563eb73,inset 0 1px #ffffff57}.shearphoto-demo-link:focus-visible{outline-offset:3px;outline:3px solid #1677ff59}.shearphoto-demo-link-icon{background:#ffffff2e;border-radius:50%;flex:none;justify-content:center;align-items:center;width:32px;height:32px;display:flex}.shearphoto-demo-link-text{flex-direction:column;line-height:1.25;display:flex}.shearphoto-demo-link-text strong{letter-spacing:.3px;font-size:14px;font-weight:700}.shearphoto-demo-link-text small{color:#ffffffd9;letter-spacing:.3px;margin-top:2px;font-size:11px}.shearphoto-demo-link-arrow{opacity:.9;flex:none;transition:transform .2s}.shearphoto-demo-link:hover .shearphoto-demo-link-arrow{transform:translate(2px,-2px)}.shearphoto-demo-badge{color:#047857;background:#ecfdf5;border-radius:999px;flex:none;padding:4px 10px;font-size:12px}.shearphoto-demo-stage{justify-content:center;display:flex}.shearphoto-demo-stage>*{min-width:0;max-width:100%}.shearphoto-demo-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;box-shadow:0 8px 28px #0f172a0f}.shearphoto-demo-panel{background:#f8fafc;border:1px solid #e5eaf1;border-radius:12px;margin-bottom:14px;padding:12px}.shearphoto-demo-panel-head{justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:10px;display:flex}.shearphoto-demo-panel-head strong{color:#374151;font-size:13px}.shearphoto-demo-panel-head span{color:#8a95a5;font-size:12px}.shearphoto-demo-panel-head span.shearphoto-demo-status{color:#047857}.shearphoto-demo-toolbar{color:#6b7280;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font-size:13px;display:grid}.shearphoto-demo-group{background:#fff;border:1px solid #e5eaf1;border-radius:10px;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;display:flex}.shearphoto-demo-group-label{color:#94a3b8;letter-spacing:.5px;flex:0 0 100%;font-size:12px}@media (max-width:760px){.shearphoto-demo-panel-head{flex-direction:column;align-items:flex-start;gap:2px}.shearphoto-demo-toolbar{grid-template-columns:1fr}}.shearphoto-demo-toolbar button{color:#374151;cursor:pointer;background:#fff;border:1px solid #d1d5db;border-radius:8px;padding:6px 12px;transition:border-color .2s,color .2s}.shearphoto-demo-toolbar button:hover{color:#2563eb;border-color:#3b82f6}.shearphoto-demo-toolbar select{color:#374151;cursor:pointer;background:#fff;border:1px solid #d1d5db;border-radius:8px;padding:6px 10px;font-size:13px}.shearphoto-demo-toolbar select:hover{border-color:#3b82f6}.shearphoto-demo-json{color:#e2e8f0;background:#0f172a;border-radius:10px;margin-top:16px;padding:14px;font-size:12px;line-height:1.6;overflow:auto}.author{background:radial-gradient(circle at 0 0,#3b82f61a,#0000 42%),linear-gradient(135deg,#f8fafc,#eef2f7);border:1px solid #e5e7eb;border-radius:14px;flex-wrap:wrap;align-items:center;gap:12px 14px;margin-top:18px;padding:14px 16px;display:flex;box-shadow:inset 0 1px #fffc}.author-avatar{box-sizing:border-box;object-fit:cover;background:#fff;border:2px solid #fff;border-radius:50%;flex:none;width:56px;height:56px;box-shadow:0 6px 16px #0f172a2e}.author-info{min-width:0}.author-info h3{color:#1f2937;margin:0 0 4px;font-size:14px;font-weight:600}.author-info p{color:#6b7280;margin:0;font-size:12px}.author-name{color:#4b5563}.author-meta{text-align:right;flex-direction:column;flex:none;gap:4px;margin-left:auto;display:flex}.author-meta p{margin:0}.author-contact{color:#4b5563;font-size:12px}.author-copyright{color:#9ca3af;font-size:11px}@media (max-width:760px){html,body{overflow-x:hidden}.shearphoto-demo{padding:14px 4px}.shearphoto-demo-head{flex-wrap:wrap;align-items:flex-start}.shearphoto-demo-card{padding:6px}.author{gap:12px;margin-top:14px;padding:12px}.author-avatar{width:48px;height:48px}}.shearphoto-demo-card + .shearphoto-demo-card{margin-top:16px}
/*顶部横幅：主背景色 #0E9BD1，白字 + 白色胶囊按钮，右侧两个半透明圆形做点缀*/
.shearphoto-demo-head{color:#fff;padding:22px 26px;border-radius:16px;overflow:hidden;position:relative;background:linear-gradient(135deg,#0E9BD1 0%,#0c88b8 55%,#0a7099 100%);box-shadow:0 16px 34px #0e9bd140}
.shearphoto-demo-head::before,.shearphoto-demo-head::after{content:"";position:absolute;border-radius:50%;background:#ffffff1f;pointer-events:none}
.shearphoto-demo-head::before{width:220px;height:220px;top:-96px;right:16%}
.shearphoto-demo-head::after{width:150px;height:150px;bottom:-74px;right:3%}
.shearphoto-demo-head>div{position:relative;z-index:1}
/*顶部横幅左侧：头像与标题同一行，垂直居中*/
.shearphoto-demo-head-main{min-width:0;align-items:center;gap:14px;display:flex}
.shearphoto-demo-head-avatar{box-sizing:border-box;object-fit:cover;border-radius:50%;flex:none;width:56px;height:56px;background:#fff;border:2px solid #ffffffd9;box-shadow:0 8px 20px #075f8540}
.shearphoto-demo-head h1{color:#fff;font-size:22px;letter-spacing:.4px;text-shadow:0 1px 2px #075f8533}
.shearphoto-demo-head p{color:#ffffffe6}
.shearphoto-demo-head p.shearphoto-demo-meta{color:#ffffffbf}
.shearphoto-demo-link{color:#0E9BD1;background:#fff;border-color:#ffffffd9;box-shadow:0 10px 22px #075f8542}
.shearphoto-demo-link:hover{color:#0b86b8;filter:none;transform:translateY(-2px);box-shadow:0 14px 28px #075f8559}
.shearphoto-demo-link:focus-visible{outline-color:#ffffffa6}
.shearphoto-demo-link-icon{background:#0e9bd11f}
.shearphoto-demo-link-text small{color:#0E9BD1;opacity:.78}
.shearphoto-demo-badge{color:#0E9BD1;background:#fff;box-shadow:0 6px 14px #075f8524}
@media (max-width:760px){.shearphoto-demo-head{padding:16px 18px;border-radius:12px}.shearphoto-demo-head h1{font-size:19px}.shearphoto-demo-head::before{width:160px;height:160px;top:-80px;right:-30px}.shearphoto-demo-head::after{width:110px;height:110px;bottom:-60px;right:-10px}.shearphoto-demo-head-main{gap:10px}.shearphoto-demo-head-avatar{width:46px;height:46px}}
/*导航（顶部横幅）：顶部只留约 2px 间距（抵掉容器上内边距的其余部分），四角统一圆角，底部留内容间隔*/
.shearphoto-demo-head{margin:-22px 0 16px;border-radius:16px}
@media (max-width:760px){.shearphoto-demo-head{margin:-12px 0 16px;border-radius:12px}}
/*内置后端环境：白色信息条，左侧渐变图标徽章 + 标签，右侧状态胶囊（检测中蓝色脉冲 / 已检测绿色 / 未检测到灰色虚线）*/
.shearphoto-demo-env{background:#fff;border:1px solid #e5eaf1;border-radius:10px;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;padding:8px 10px 8px 8px;display:flex;box-shadow:0 1px 2px #0f172a0a}
.shearphoto-demo-env:last-child{margin-bottom:0}
.shearphoto-demo-env-main{align-items:center;gap:10px;min-width:0;display:flex}
.shearphoto-demo-env-icon{color:#fff;background:linear-gradient(135deg,#38bdf8 0%,#0E9BD1 55%,#2563eb 100%);border-radius:8px;flex:none;justify-content:center;align-items:center;width:26px;height:26px;display:flex;box-shadow:0 4px 10px #0e9bd140}
.shearphoto-demo-env-label{color:#475569;letter-spacing:.5px;font-size:12px;font-weight:600}
.shearphoto-demo-env-chip{color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:999px;align-items:center;gap:6px;flex:none;padding:3px 11px 3px 9px;font-size:12px;font-weight:600;line-height:1.5;display:inline-flex}
.shearphoto-demo-env-chip::before{content:"";background:currentColor;border-radius:50%;flex:none;width:6px;height:6px;animation:shearphoto-demo-env-pulse 1s ease-in-out infinite}
.shearphoto-demo-env-chip.is-ok{color:#047857;background:linear-gradient(180deg,#f0fdf4,#dcfce7);border-color:#86efac}
.shearphoto-demo-env-chip.is-ok::before{animation:none;box-shadow:0 0 0 3px #10b9812e}
.shearphoto-demo-env-chip.is-none{color:#94a3b8;background:#f8fafc;border:1px dashed #cbd5e1}
.shearphoto-demo-env-chip.is-none::before{animation:none;opacity:.6}
@keyframes shearphoto-demo-env-pulse{50%{opacity:.25}}</style>
