/*!
 * ========================================================================
 *  shearphoto 3.0.23 正式版
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件
 *
 *  作者：明哥（大头仔）
 *  联系QQ: 399195513
 *  版权所有 © 2026 shearphoto. All Rights Reserved.
 *  许可证: MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 *  运行基线 ES2017, 浏览器下限见 README「浏览器兼容性」。
 * ========================================================================
 */
/* 本文件由 vite_config/tools/build-esm.mjs 从 shearphoto.js 自动生成，请勿手改；改源码后执行 npm run build:esm 重新生成。*/

/* 拉伸、截图、HTML5 压缩、剪图处理核心；使用 IIFE 隔离插件内部变量，避免向用户页面泄漏全局变量 */
const __shearphotocore = (function(window) {
"use strict";
/*__shearphoto_css_start__*/
const CORE_CSS = ".shearphoto-widget{--shearphoto-preview-border: 2px;--shearphoto-handle-width: 8px;--shearphoto-handle-height: 8px;--shearphoto-handle-x: -5px;--shearphoto-handle-y: -5px;--shearphoto-handle-round-radius: 5px;--shearphoto-effects-width: 124px;--shearphoto-effects-max-width: none;--shearphoto-tip-bg: transparent;--shearphoto-mobile-preview-offset: 0px;--shearphoto-mobile-row-width: 100%;--shearphoto-mobile-select-width: 100%}.shearphoto-mobile{--shearphoto-preview-border: 1px;--shearphoto-effects-width: 104px}.shearphoto-vue-mount{display:flex;justify-content:center;width:100%}.shearphoto-widget{position:relative;overflow-anchor:none;touch-action:manipulation;-webkit-text-size-adjust:100%;-moz-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent;-ms-touch-action:manipulation}.shearphoto-widget *{font-family:Helvetica Neue,Helvetica,Arial,sans-serif;border-style:none;font-size:12px;list-style-type:none;margin:0;padding:0;text-decoration:none}.shearphoto-widget a:focus-visible{outline:2px solid #2F8CFF;outline-offset:2px}.shearphoto-loading{width:100px;text-align:center;line-height:130px;color:#999;margin:0 auto;background:url(data:image/gif;base64,R0lGODlhZABCAIMAAExpceDg4ICAgDMzM8zMzP///5mZmWZmZgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQFBAAAACwAAAAAZABCAAAE/7DISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHCIIiAOxJ4AgTAkd0vEYGIQEJ60A5N5GHCxMsN2zLyCWV0v0ylRI8+s6JfiZcNX4nJl+b6vAl5mE0sDgn4pWgIVakeHIAeGFHmCWmOKjh1SFAKKRmMDbpxWmByebIQFjGSRpBZSZp5TnpBMhQV5CK0bak6VUrwFBAF0TLoanmRkbAYDb0ZTxhmqybVblwUBrNETas0E3wTMZNDbF6IGvsMWuOTlFr5b2hJR7e4V8NcYwBgHfbrIHHBZq6AnWi0OAcZVmEWBQD44sTJJMTDs2wRkVwh4qfckADyOFrMiBoun8dMWO2CoBZyTiprCOwFE7ZNWC9YncAQqgTyDMQOyg7fWvBPqSKA2dsA26uMiACWWn0wEqAu6pZ4neQIbndk4zeU1cQVDjvH3RCMbQC7HzFuFwdPDQy4PZKszDxTLCnmMEVU6yGklDHcdGemjZeeEhFKmtomnC2XCtxYYHeDU5ZM9ihvkUOsXyB6HjQbAHpkqzPMulJXkmfbgafUJUK5jy55Nu7bt27hz697Nu7ftCAAh+QQFBAAAACwbAA0ALQApAAAE/xDISasFxJRyu/8XggxbKQRgmoqIsBmips7Xwd4IwdE8uPWqEooyJAFVBMFhgDBcCMcVwkMYHaDRjoD1vB2yHgPz20GQjwXCocQOxEqwFkGXLTB17A0Tl2PzDi4lIoF2CGl8Ilg9hSSHI3qPNiNzLE5ABXEDaixLImtMGhsBTAJoBYg4AWl5G1dRhahvSQJ4PzxiAwOWAGYGc3MUezlZVXyKZU1gaQM9yWAAejMstXmBMzsqkmusMNtwxxPAM8WctVt9kC4UklPNLKob55oEezITTD1unqFwqKoUaQyUOkIv1yZU2CT46RFKmKcezFLEeVRgVLsLmXLpundjwBAPIoIa0QjJkQ+/AAIiStiz7Q0rRy1+jNIVgFysRml0gLNwCt2EPA4R4YynsoO+nRRCOhzQyVCJPSAGfiimSh9OG3jo4UAqYQQVdIUIpYHHRhG1j7yK8iyB9SU3FgMEpIS7B+0HsW5FxeKX8JnCTEnx+q1QYIu3YlIHY/TWypniIHbsSogAACH5BAUEAAAALBoADQAuACkAAAT/EMhJq5Ula2Ku/6AUCIRWGAiShWxIpIOWqkVre8Os03dPobsUwUcEFFKHUuGQKto0AoTgghgMOk5PgTC9RHVZHOiLOATCVF23Yl6FC4GYxiBgIpSjVMDtC+w1TAYmGXZWYE4FUUoFOQcmSkFIiF8lL1UZBDlbMwQEhYiWVTlVnTCbCIKYBwdZR5E6lVKDNT05V2chclu0oIcSJJ1YEgadQ29LOgM2esdkf7MnybhodqnQGaO61xsfxTdA1hoDjiY5JRWZM0Ta2JcZlLwTBso9oVXWo0mhexaqN/ZCMgAJwoeChhtfrCQ5KKbbhDUutgSjV4HiDIh2ZjyblbAdghace2jZqRDPQ6pRLQacGyYglRZhAEKesLESgwmYHwTYYohm1Ct3mHh6MAbCkgGcM9gRSiHgWkZWXu5gQjKVRjkWPqtc8GMi4NJBGSds5HVAQMuU7BZhMksUAFQK5Ap2U7ttziuKaD5kSGpIa14Qp/D5/avlBbschEM0nXUhAgAh+QQFBAAAACwaAA0ALgApAAAE/xDISau1Bplyu/9SIYoBggwcqIIBQYzZma40Zg7CYJpE7VcmT+D3I9wCI8HOdCDSDprOaej8iJoe1KxqEREGnsOI2ylgPS8yxftSBtdQxJlYyLxIMoJgD57odj1OBUpaBTqFMEsDfwhVgyYCBSUyJAJIOxsFBAYCjkY3f1pxIjcjIj8nmXFLoEwiOgZcj28fJiObZK8WLpudE2JjapJ9AFRCpmrFK26KVbxfqJSmpgNpu0tE1dPTUMBddVXAXnIjk1oXMNmmnygBbudlxj44I4ysG+4CsRQBcYjbImLs0JLBw445nwDRWETPzI0DBlwwm5Ii4UCA6dYEdDUt4Z0J1HhqbHCz8BTIWxXuSKqA4ssSXx62VFjFqqaJTAb+7MsSqII5e6wOuEQgc6eUExag4LQpjhM1cgAF8ki5DtIraduI8XSB7pYtPEQB2kMTrFYmL+JMrUrqDGPWARGH1tSarAwjHH/k1a1wNewVBD338nWYVpPgmAVBRAAAIfkEBQQAAAAsGgAMAC4AKgAABP8QyEmrrSHczXtHSFF4ZFkRoDGarCW+AnisbQ28BUENASEIBhsJhRgMQMgk4iAkHZE6y0DU7ASOlwPoVfUcaZRZ17MCj02iAQcR7BJw8Cf7JUcImjk77jDVKv8geEQvKFMgAwcCahMBXIIyIodwaSk4NUuESEaQIgYCnSBRNgV+Bm0XBAZIL4F4BYCwIJ8iqV05FQYEuqcARWcUpBNvk34IolU9u6uTL6qYjkJ/dyVGRsM4BDxmEyJX0ZWTRyodnTZ6zERTQ7LMkxaqA8POU92m709MJvSRMnVLT+okEEHAotgMEcViGaOB5ducAosA6LJwkFuzEjEOGZmhwcO4M9d6CnjjkI/DQBmNaO3YBkAFswCHeEmAqfAPqCTHLiDhlXEiB3y0+IRqZ+ZYqkx/tGULYSMXFWAwhr46RwuOs44boF2IcbBAjFnt5oXEaiJbHLCTcuqcVgJOynZ+/P35JUXAmwAGIh7QJY4uB1JbcGTwmxUeHMJ/YaqlEAEAIfkEBQQAAAAsGwAMAC0AKgAABP8QyEmrpaXczfs1A6F5ZEkNCBKMZsuhyLAWx3C4uHQgVIocrNwmkzH4jrGMkBMYODuC4NLi26AM007TF8gKjZwY1rvZjamIM65gEBHfRoS7IEAShJnUm56BIeVESwUBKXModH8pAks/RAQpQAUwkjFuOzF4KCEBlzEwA4NzgykDeHGJPlEFBAKqbD+Cfqhpn28EXZkUdxuFUwROwBNSVGo5NFUkN2QAGYvGe28HkR0Zuy7AAwZ7hcMW1i5ctpC2zhOctdB7j5Da6j4iv0kTspg46yHriUATNUgtrvRQrRBGpNQ1N+s8dGvRaRwbDnHKVUDhoZMTbpfSIfoh4BvFCt9xKEQiQghWBx/K6jhpOOuNAD8SOewDcMvRrHcZWLpylyaQBHF/BnTUROTlRw8DN6gkoqggAmh1nk6pM4PSTlE+AVRVIkGOlq1GsKbzY7BCvX8a4dyUhiKkF0rZehyoemvZiXY5ub2xy2FVCr4m+pS1EAEAIfkEBQQAAAAsGgANAC4AKQAABP8QyEmrlaToy7u/BIJkWjAgxqeu4kgQ51isNBe3bTDX/HTgrcGup9JoQqgARUikEQQxwuUgbXqQrSGllbJyfoiPaOD1GMi2gUFLLATWRiNScDwJjeXCjxQv3HBdTQdwGiJ0dRlAQVZ+CAdHY5AIAVgZBi2MYFQHEwaXCEKXBzqSVT0FWIoth3xGAQJeSkWoL309AmOBH2CgXho3E6R9n4t5JjimHY5lE78ihH1GOdFuhzUFkdRxYNBGuI9xBskYUGg8A+i6uDLOdBQBOE2r3mMvMWsVAQfmPQMCrcSA6Kjgqsa6NTDQEeClKIMKXR5IneAgAAy/Cj9WrHNk5MahOFiG0KnxIYJCK3o47jS6aGHMBCQDGOK7gE4EuBPd5MwbUqtAQFUc3RAgJWKcBWvNdAJtcRLKM21svhi6eM/VH5V9YKnAKQnOD5UJa7LrU+wLtKJG9mmLEkeWhGUd+pyA2icVqBtijXLoSbfEUmjMLvgcI3bshsAEvynVi5iCAXAdRzTm8csthQgAIfkEBQQAAAAsGgANAC4AKQAABP8QyEmrlSXrM67/oBQQWjYgSBauoYEaBSGgacHeF0HvyKDiwMmJhwoEjwDXgGSSDAQCAhK0+dA604vGsFpmPQbsZwCzfSs62od5BmQMgYxMcHhtUF8CU444lDJ1RAgCUwUzZQUnPn+JggiFMwgkaYsxTwU0TBwIXEcxV0NkBYFxdiUERjd6cRmOO4t9jEFDBwRDrpIlX59qK4hmWbw0wB63nYWjQSgHbUicjIwBqWgD1bc4exkBS6c9PxTXQQJ/aXsoixVyYkADB4gBNFCh3xMaUsqZJoLoHsQ353707SNgAMo9CbYyBdligSCRgy4esQjkJ43EFYN+XKEALUAgFCR3Il68EKhMPXsbKYjcESchCxLpNOC6sslHMwCRcI2zp2Fdw3PTKpyAcUxCPka2QKwsKmRPpEmmSiyFdguPFpQ1CrjYidXqBwN6Dn6AF1BONq3VmAmptqOsPzDQ4qrbd/ODQGu96lrQV6mc3r2NsrkQ+3eCHlkWIgAAIfkEBQQAAAAsGgAMAC4AKgAABP8QyEmrveTqzflBRtGNZGGaBIIMIulqp2mo7GtT35rT2X2nqqBwcBAIfK6ZiqKktZCdAWdAeEJhUg3LdIUVepZPqOs9bFQGcqUQCBSaqip7EEwj3wj3acAS8PlCgQhgNgUCKyeHWzFAPHQIZj6GcWxOJwRujyEomC9yKIKIX3QCBY8xXC6mK1WPoTtuM0dQeEsjCKUoXSauK7MXWWoSJkEDAR16qV1Ki6gmhyt/VD4BB39BhB1ozpdVF1+BwbdU3KA132/iHXYWK8mnG6CQL7kn2AQ7VmTMBzF0GgYCEBhY4dCLXrhkhBJ0jgDCTeUKMOQ1wYCcRpQkEDDiB9uILQN/8aHh4G1CDArJYjSpMoMEtGNahKDsGCTXjoTlOmBcGOhipBE/KzzyQ5JOMwQcJNapEICViZtBVELUpy0bgBjQWFLiFuBRP2c0jLDToGjPoHK96n2Z8EnnWVApzdLg+YvEp4gyjFSBWkxYB6WQjDzym9QSL6SEsbw9kTietRERAAAh+QQFBAAAACwaAAwALgAqAAAE/xDISau1pNzNOx+IoXlkSQUIMoxm2xHp6s4TkRUEmB4FbtMkVCxFVOkOQBLoIigSksrYRgQ1GZhVUgF06xWagmynEADxvFuVWIS+PS0FAxGZxIW8MJGOOOgXQ3UwKz0gAkIDAnQTiQNVdndyCAJoPZEIlCxaKm5/KW4HgztQBQcxlp0GOoMgV3UFnbBOi1lxRYoWgGIUipg9MJ5ZATbDRF2YrQCUNI9Fk71ee8WYB2cczCnPbUUDxr6emRdxLa+bz02S4OEx2WjrPaXcPednOAPIdRNekYjR/ClUNRq1+IWAXrRYgybImXFQhJCCwwiU+pYOwC0Olvr0edSN1LcP0nkwnStISeAGEDJKHAiAp8INAX7u9Npnz8LEWJ1W3PRAUNQEIQck4gT1LVpHbzEuSuxyMAXLLwVtPoOHpoM7Hewm9vpFzwPFX+x+cauAgCG9LYOeRRPAtt84Sk+34vzzRteEPhkkqgpaz6RdOJHY9Pg75pcxwtbQdogAADs=) no-repeat}.shearphoto-preview{float:left;position:relative;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:10px}.shearphoto-preview .shearphoto-preview-tile{border-radius:5px;box-shadow:1px 1px 3px 1px #999;overflow:hidden;position:relative;box-sizing:content-box}.shearphoto-preview.shearphoto-preview-round .shearphoto-preview-tile,.shearphoto-external-preview.shearphoto-external-preview-round,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-smallbox,.shearphoto-complete.shearphoto-complete-round img{border-radius:50%}.shearphoto-preview .shearphoto-preview-tile img{position:relative;will-change:transform}.shearphoto-shearbar .shearphoto-leftrotate svg,.shearphoto-shearbar .shearphoto-rightrotate svg{display:block;width:18px;height:18px;margin:0 4px 0 0;pointer-events:none}.shearphoto-shearbar .shearphoto-leftrotate,.shearphoto-shearbar .shearphoto-rightrotate{border:1px solid #CCC;border-radius:8px;color:#666;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;float:left;font-size:14px;height:44px;line-height:1;min-width:110px;text-align:center;padding:0 16px;box-sizing:border-box;transition:background-color .15s ease,border-color .15s ease,color .15s ease}.shearphoto-shearbar .shearphoto-leftrotate:hover,.shearphoto-shearbar .shearphoto-rightrotate:hover{border:1px solid #919191;color:#414141;background:#f2f4f7}.shearphoto-shearbar .shearphoto-rightrotate svg{margin:0 0 0 4px}.shearphoto-selectbox,.shearphoto-scope{background-color:#e6e6e6;background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAABlBMVEXMzMz////TjRV2AAAACXBIWXMAAAIVAAACFQEa0KbfAAAAFUlEQVQY02NghAIGGBgggQG2HiYAAEUQAIEnpAxuAAAAAElFTkSuQmCC)}.shearphoto-root{visibility:hidden}.shearphoto-selectbox{position:absolute;z-index:180;cursor:default;border-radius:8px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}.shearphoto-widget.shearphoto-effects-off .shearphoto-scope{border-radius:8px}.shearphoto-selectbox:before{content:\"\";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:8px;box-shadow:0 18px 44px #00000038;pointer-events:none}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectbox:before{width:300px;height:320px;width:min(300px,calc(100% - 32px));height:min(360px,calc(100% - 32px));border:1px solid rgba(255,255,255,.6);background:#ffffff38}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-select-count-1:before{height:140px;height:min(140px,calc(100% - 32px))}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-select-count-2:before{height:250px;height:min(250px,calc(100% - 32px))}.shearphoto-selectbox .shearphoto-selectimage input{width:1px;height:1px;left:0;top:0;opacity:0;position:absolute;overflow:hidden;pointer-events:none}.shearphoto-selectbox .shearphoto-selectimage,.shearphoto-selectbox .shearphoto-photoloading,.shearphoto-selectbox .shearphoto-camerasimage{border-radius:10px;box-shadow:2px 2px 7px 1px #3e4044;display:flex;align-items:center;justify-content:flex-start;box-sizing:border-box;padding:8px 18px 8px 20px;gap:10px;cursor:pointer;min-height:74px;outline:0 none;position:relative;width:223px;overflow:hidden;font-size:24px;font-weight:500;line-height:1;color:#e8eaee;text-shadow:1px 0 0 rgba(0,0,0,.4),-1px 0 0 rgba(0,0,0,.4),0 1px 0 rgba(0,0,0,.4),0 -1px 0 rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.5)}.shearphoto-selectbox .shearphoto-selectimage{background:#0e9bd1}.shearphoto-selectbox .shearphoto-photoloading{background:#f4ca2b}.shearphoto-selectbox .shearphoto-camerasimage{background:#b68947}.shearphoto-selectbox .shearphoto-entry-icon{width:28px;height:28px;flex:0 0 auto;pointer-events:none;color:#fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.55)) drop-shadow(0 0 1px rgba(0,0,0,.5))}.shearphoto-selectbox .shearphoto-entry-text{pointer-events:none;white-space:normal;font-size:inherit;min-width:0;line-height:1.15;overflow-wrap:anywhere;word-break:break-word;flex:0 1 auto}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectimage:hover,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading:hover,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage:hover{outline:3px solid #666;outline-offset:-3px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectbox{gap:28px;gap:clamp(28px,5vmin,48px)}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectimage,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage{flex:0 0 auto}.shearphoto-shearbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;clear:both;gap:12px 14px;padding:18px 0 10px;width:100%;box-sizing:border-box}.shearphoto-shearbar.shearphoto-shearbar-compact,.shearphoto-mobile .shearphoto-shearbar{display:grid;grid-template-columns:minmax(88px,112px) minmax(24px,1fr) minmax(88px,112px);grid-template-areas:\"left . right\" \"zoom zoom zoom\" \"save save save\";align-items:center;gap:12px 8px}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-leftrotate,.shearphoto-mobile .shearphoto-leftrotate{grid-area:left}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-rightrotate,.shearphoto-mobile .shearphoto-rightrotate{grid-area:right}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-zoomgroup{grid-area:zoom;width:100%;min-width:0}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-psava,.shearphoto-mobile .shearphoto-psava{grid-area:save}.shearphoto-shearbar.shearphoto-shearbar-compact.shearphoto-shearbar-no-save,.shearphoto-mobile .shearphoto-shearbar.shearphoto-shearbar-no-save{grid-template-areas:\"left . right\" \"zoom zoom zoom\"}.shearphoto-shearbar .shearphoto-psava{display:flex;flex:0 0 100%;align-items:center;justify-content:center;gap:48px;box-sizing:border-box}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg,.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear{display:inline-flex;align-items:center;justify-content:center;border-radius:8px;color:#666;font-size:14px;line-height:1;text-align:center;min-width:112px;height:48px;padding:0 14px;white-space:nowrap;box-sizing:border-box;transition:background-color .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg{background:#f4f5f7;border:1px solid #d8dce2}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg:hover{background:#e9ecf1;border-color:#c7ccd5;color:#333}.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear,.shearphoto-complete .shearphoto-complete-txt a{background-color:#0e9bd1;background:linear-gradient(180deg,#2fb6e9,#0e9bd1);box-shadow:0 2px 6px #0e9bd147;color:#fff}.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear:hover,.shearphoto-complete .shearphoto-complete-txt a:hover{background-color:#119fd8;background:linear-gradient(180deg,#3fc2f2,#119fd8)}.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear{border:1px solid #0d93c6}.shearphoto-shearbar .shearphoto-zoomgroup{display:flex;align-items:center;flex:1 1 auto;gap:10px;min-width:140px}.shearphoto-shearbar .shearphoto-zoombtn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;color:#7a828f;border-radius:50%;cursor:pointer;transition:color .15s ease,background-color .15s ease}.shearphoto-shearbar .shearphoto-zoombtn:hover{color:#333;background:#0000000d}.shearphoto-shearbar .shearphoto-zoombtn svg{display:block;width:22px;height:22px;pointer-events:none}.shearphoto-shearbar .shearphoto-zoomout svg{transform:scaleX(-1)}.shearphoto-shearbar .shearphoto-zoomdist{flex:1 1 auto;min-width:60px;height:20px;position:relative;cursor:pointer}.shearphoto-shearbar .shearphoto-zoomdist .shearphoto-zoombar{background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNSIgaGVpZ2h0PSIyMCIgdmlld0JveD0iMCAwIDE1IDIwIj48cGF0aCBmaWxsPSIjMGU5YmQxIiBkPSJNMSAwaDEzYTEgMSAwIDAgMSAxIDF2MTNsLTcgNkg3bC03LTZWMWExIDEgMCAwIDEgMS0xIi8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMTNhOWUzIiBkPSJNLjUgMTRWMUEuNS41IDAgMCAxIDEgLjVoMTNhLjUuNSAwIDAgMSAuNS41djEzIi8+PC9zdmc+) no-repeat;opacity:.8;height:20px;left:0;position:absolute;width:15px}.shearphoto-zoomdist .shearphoto-zoomcentre{height:9px;left:50%;top:25px;position:absolute;width:10px;margin-left:-4px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSI5IiB2aWV3Qm94PSIwIDAgMTAgOSI+PHBhdGggZmlsbD0iIzk5OSIgZD0iTTUgLjUgOS45IDlILjF6Ii8+PC9zdmc+) no-repeat}.shearphoto-zoomdist .progress{border-radius:15px;background:#999;display:block;height:8px;margin-top:4px;overflow:hidden;width:100%}.shearphoto-primary{float:left}.shearphoto-scope{-webkit-user-select:none;-ms-user-select:none;user-select:none;overflow:hidden;position:relative;z-index:50;float:left;border-radius:0 8px 8px 0}.shearphoto-scope .shearphoto-bigimg{float:left;position:relative;z-index:51;will-change:transform}.shearphoto-scope .shearphoto-movebox{position:absolute;z-index:100}.shearphoto-scope .shearphoto-smallbox .shearphoto-dash{display:block;margin:-1px;width:100%;width:calc(100% + 2px);height:100%;height:calc(100% + 2px);opacity:.6;pointer-events:none}.shearphoto-scope .shearphoto-smallbox .shearphoto-dash rect{fill:none;stroke:#000;stroke-width:1;stroke-dasharray:4 4;animation:shearphoto-dash-move .8s linear infinite}@keyframes shearphoto-dash-move{to{stroke-dashoffset:-8}}.shearphoto-scope .shearphoto-movebox .shearphoto-handle{background:#000;border:1px solid #FFF;box-sizing:content-box;bottom:var(--shearphoto-handle-y);cursor:nw-resize;display:block;height:var(--shearphoto-handle-height);opacity:.5;overflow:hidden;position:absolute;right:var(--shearphoto-handle-x);width:var(--shearphoto-handle-width);z-index:105}.shearphoto-scope .shearphoto-movebox .shearphoto-h-bl{bottom:var(--shearphoto-handle-y);cursor:ne-resize;left:var(--shearphoto-handle-x)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-bm{bottom:var(--shearphoto-handle-y);cursor:n-resize;left:50%;margin-left:var(--shearphoto-handle-x)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-rm{bottom:auto;cursor:e-resize;height:var(--shearphoto-handle-width);margin-top:var(--shearphoto-handle-x);right:var(--shearphoto-handle-y);top:50%;width:var(--shearphoto-handle-height)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tr{cursor:ne-resize;right:var(--shearphoto-handle-x);top:var(--shearphoto-handle-y)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tl{cursor:nw-resize;left:var(--shearphoto-handle-x);top:var(--shearphoto-handle-y)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tm{cursor:n-resize;left:50%;margin-left:var(--shearphoto-handle-x);top:var(--shearphoto-handle-y)}.shearphoto-scope .shearphoto-movebox .shearphoto-h-lm{bottom:auto;cursor:e-resize;height:var(--shearphoto-handle-width);left:var(--shearphoto-handle-y);margin-top:var(--shearphoto-handle-x);right:auto;top:50%;width:var(--shearphoto-handle-height)}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-handle{border-radius:5px;border-radius:var(--shearphoto-handle-round-radius)}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tl,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tr,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-bl,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-br{right:auto;bottom:auto;margin:var(--shearphoto-handle-y) 0 0 var(--shearphoto-handle-x)}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tl{left:14.645%;top:14.645%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tr{left:85.355%;top:14.645%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-bl{left:14.645%;top:85.355%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-br{left:85.355%;top:85.355%}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-bm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-lm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-rm{background:#2299c7}.shearphoto-scope .shearphoto-relat{position:relative;z-index:60}.shearphoto-scope .shearphoto-smallbox{position:relative;z-index:100;box-sizing:border-box;border:1px solid rgba(255,255,255,.5)}.shearphoto-widget .shearphoto-point-clip{position:absolute;z-index:200;overflow:hidden;pointer-events:none}.shearphoto-widget .shearphoto-point-clip .point{left:0;top:0}.shearphoto-widget .point{width:100%;line-height:35px;position:absolute;z-index:200;background:transparent;text-shadow:0 1px 2px rgba(0,0,0,.75),0 0 6px rgba(0,0,0,.5);will-change:transform,opacity}.shearphoto-widget .point.shearphoto-point-switch-a{animation:shearphoto-point-switch-a .24s cubic-bezier(.22,1,.36,1)}.shearphoto-widget .point.shearphoto-point-switch-b{animation:shearphoto-point-switch-b .24s cubic-bezier(.22,1,.36,1)}@keyframes shearphoto-point-switch-a{0%{opacity:0;transform:translate3d(0,-10px,0)}to{opacity:1;transform:translateZ(0)}}@keyframes shearphoto-point-switch-b{0%{opacity:0;transform:translate3d(0,-10px,0)}to{opacity:1;transform:translateZ(0)}}.shearphoto-widget .point:before{content:\"\";position:absolute;inset:0;background:var(--shearphoto-tip-bg);opacity:.4;z-index:-1;pointer-events:none}.shearphoto-widget .point i{display:flex;box-sizing:border-box;align-items:center;justify-content:center;height:12px;width:12px;float:left;margin:11px 7px 0 15px;border-radius:50%;color:#fff;box-shadow:0 0 0 1px #ffffffd9,0 1px 4px #0f172a52}.shearphoto-widget .point i[data-tip-icon=info]{background-color:#2563eb;background:linear-gradient(135deg,#60a5fa,#2563eb)}.shearphoto-widget .point i[data-tip-icon=success]{background-color:#16a34a;background:linear-gradient(135deg,#4ade80,#16a34a)}.shearphoto-widget .point i[data-tip-icon=wait]{background-color:#f59e0b;background:linear-gradient(135deg,#fde047,#f59e0b);color:#78350f}.shearphoto-widget .point i[data-tip-icon=error]{background-color:#dc2626;background:linear-gradient(135deg,#fb7185,#dc2626)}.shearphoto-widget .point i svg{display:block;width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:3.1;stroke-linecap:round;stroke-linejoin:round}.shearphoto-widget .point .shearphoto-point-text{display:block;margin-left:34px;padding-right:15px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-complete{overflow:hidden;position:absolute;width:100%;z-index:250;padding:10px 0 0 5px;box-sizing:border-box;border-radius:8px;background:url(data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAAZABkAAD/7AARRHVja3kAAQAEAAAASwAA/+4ADkFkb2JlAGTAAAAAAf/bAIQAAwICAgICAwICAwUDAwMFBQQDAwQFBgUFBQUFBggGBwcHBwYICAkKCgoJCAwMDAwMDA4ODg4OEBAQEBAQEBAQEAEDBAQGBgYMCAgMEg4MDhIUEBAQEBQREBAQEBARERAQEBAQEBEQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQ/8AAEQgAHgAeAwERAAIRAQMRAf/EAF8AAQEBAQAAAAAAAAAAAAAAAAEAAgkBAQAAAAAAAAAAAAAAAAAAAAAQAAIBAwMDBAMAAAAAAAAAAAERAgAhMUFREnEyQvBhgZGx0SIRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AOmRPORM8EkFC/x9UCQDEW6/s5oDiExJvtHXegeH891zfNkC80EZE8S7ZEdtTmgoykWI9QsqNBF5HdEI5LYoHTi9coL6WKAkPExcmiikDZjSgLnHcGdvcUFxhx5RLJJHUgetKCMTYo/KWTcFUAQQcskeWAb70Gt9l5ZS0oIc+btsRo96AIhZyHHQq2fxQf/Z) #ccc}.shearphoto-complete .shearphoto-complete-list{position:absolute;left:5px;right:5px;top:10px;display:flex;-webkit-overflow-scrolling:touch;flex-wrap:wrap;justify-content:flex-start;align-content:flex-start;align-items:flex-start;gap:10px;padding:6px;box-sizing:border-box;overflow:hidden}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar{width:8px}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-track{border-radius:4px;background:#0003}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-thumb{border-radius:4px;background:#000}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-thumb:hover{background:#333}@supports not selector(::-webkit-scrollbar){.shearphoto-complete .shearphoto-complete-list{scrollbar-width:thin;scrollbar-color:#000 rgba(0,0,0,.2)}}.shearphoto-complete .shearphoto-complete-txt{border-radius:14px;bottom:30px;box-shadow:0 12px 32px #00000029;position:absolute;right:30px;text-align:center;width:280px;max-width:calc(100% - 60px);padding:28px 0;box-sizing:border-box;background:#fff}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt{padding:14px 0;border-radius:12px}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt p{margin:6px 0 10px}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt a{line-height:36px}.shearphoto-complete .shearphoto-complete-txt a{display:block;font-size:14px;line-height:42px;width:132px;margin:0 auto;border-radius:8px;transition:background-color .15s ease,box-shadow .15s ease}.shearphoto-complete .shearphoto-complete-txt a:hover{box-shadow:0 4px 10px #0e9bd159}.shearphoto-complete .shearphoto-complete-txt p{color:#777;margin:10px 0}.shearphoto-complete .shearphoto-complete-txt strong{font-size:14px}.shearphoto-complete img{border:1px solid #FFF;box-shadow:0 0 4px 1px #00000080;display:block;box-sizing:border-box}.shearphoto-complete .shearphoto-complete-txt strong i{display:inline-flex;box-sizing:border-box;align-items:center;justify-content:center;height:16px;width:16px;vertical-align:middle;margin:-3px 5px 0 0;border-radius:50%;background-color:#16a34a;background:linear-gradient(135deg,#4ade80,#16a34a);color:#fff;font-size:11px;font-style:normal;font-weight:800;line-height:1;box-shadow:0 2px 5px #16a34a59,inset 0 1px #ffffff59}.shearphoto-complete .shearphoto-complete-txt strong i svg{display:block;width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.shearphoto-photoalbum{border:1px solid rgba(255,255,255,.3);border-radius:14px;box-shadow:0 0 10px #0f172a3d,0 0 28px #0f172a4d,0 0 64px #0f172a38;display:none;width:465px;max-width:calc(100% - 20px);max-height:290px;left:50%;top:50%;position:absolute;z-index:210;transform:translate(-50%,-50%);background-color:#0c88b8;background:radial-gradient(circle at 88% -12%,#ffffff2e,#fff0 55%),radial-gradient(circle at 2% 112%,#ffffff1f,#fff0 52%),linear-gradient(135deg,#0e9bd1,#0c88b8 55%,#0a7099);color:#fff;overflow:hidden;box-sizing:border-box;overscroll-behavior:contain}.shearphoto-photoalbum h1{background-color:transparent;background-image:linear-gradient(180deg,#064a683d,#064a681f 56%,#064a6800);color:#fff;font-size:14px;font-weight:600;height:46px;line-height:46px;padding:0 52px 0 14px;border-bottom:1px solid rgba(255,255,255,.12);box-sizing:border-box}.shearphoto-photoalbum .shearphoto-close{display:flex;align-items:center;justify-content:center;position:absolute;left:auto;right:8px;top:5px;width:36px;height:36px;box-sizing:border-box;border:1px solid rgba(255,255,255,.3);border-radius:50%;background-color:#ffffff1f;box-shadow:0 2px 6px #032d422e,inset 0 1px #ffffff2e;cursor:pointer;touch-action:manipulation;transition:background-color .18s ease,border-color .18s ease,box-shadow .18s ease,transform .18s ease}.shearphoto-photoalbum .shearphoto-close:hover{background-color:#ffffff2e;border-color:#ffffff75;box-shadow:0 4px 10px #032d4238,inset 0 1px #ffffff38}.shearphoto-photoalbum .shearphoto-close:active{background-color:#ffffff3d;transform:scale(.94)}.shearphoto-photoalbum .shearphoto-close:before,.shearphoto-photoalbum .shearphoto-close:after{content:\"\";position:absolute;left:50%;top:50%;width:14px;height:2px;border-radius:1px;background:#f5f6f8;transform:translate(-50%,-50%) rotate(45deg);transition:transform .18s ease,background-color .18s ease}.shearphoto-photoalbum .shearphoto-close:after{transform:translate(-50%,-50%) rotate(-45deg)}.shearphoto-photoalbum .shearphoto-close:hover:before{background:#fff;transform:translate(-50%,-50%) rotate(135deg)}.shearphoto-photoalbum .shearphoto-close:hover:after{background:#fff;transform:translate(-50%,-50%) rotate(45deg)}.shearphoto-photoalbum ul{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:12px;max-height:244px;overflow-y:auto;box-sizing:border-box;scrollbar-width:none;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.shearphoto-photoalbum ul::-webkit-scrollbar{width:0;height:0}.shearphoto-photoalbum .shearphoto-album-scroll{position:absolute;right:4px;top:46px;bottom:8px;width:4px;display:none;z-index:2;pointer-events:none;border-radius:2px;background:#ffffff38}.shearphoto-photoalbum .shearphoto-album-scroll i{position:absolute;left:0;top:0;width:100%;height:24px;border-radius:2px;background:#ffffffb3}.shearphoto-photoalbum ul li{position:relative;display:block;cursor:pointer;height:0;padding:0 0 100%;border-radius:10px;overflow:hidden;background:#075f8559;box-shadow:0 0 0 1px #fff3 inset}.shearphoto-photoalbum ul li img{position:absolute;left:0;top:0;display:block;width:100%;height:100%;object-fit:cover}.shearphoto-photoalbum ul li:hover{box-shadow:0 0 0 2px #fff inset}.shearphoto-cambox{position:fixed;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);z-index:2147483000;display:none;background:#16181d;border-radius:18px;box-shadow:0 24px 60px #0000008c,0 0 0 1px #ffffff14 inset;overflow:hidden;-webkit-user-select:none;-ms-user-select:none;user-select:none}.shearphoto-cambox[open],.shearphoto-cambox.shearphoto-cam-fallback{display:block}.shearphoto-cambox.shearphoto-cam-fallback{box-shadow:0 24px 60px #0000008c,0 0 0 9999px #0000008c,0 0 0 1px #ffffff14 inset}.shearphoto-cambox::backdrop{background:#0000008c}.shearphoto-cambox .shearphoto-cam-head{position:relative;height:54px;display:flex;align-items:center;justify-content:center;border-bottom:1px solid rgba(255,255,255,.06)}.shearphoto-cambox .shearphoto-cam-title{font-size:15px;font-weight:600;letter-spacing:.08em;color:#f5f6f8}.shearphoto-cambox .shearphoto-camclose{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:34px;height:34px;line-height:32px;text-align:center;font-size:24px;color:#aeb4c0;border-radius:50%;transition:background .15s ease,color .15s ease}.shearphoto-cambox .shearphoto-camclose:hover{background:#ffffff1a;color:#fff}.shearphoto-cambox .shearphoto-cam-stage{margin:0 16px;border-radius:12px;overflow:hidden;background:#000;aspect-ratio:4 / 3;position:relative}@media(max-height:480px){.shearphoto-cambox .shearphoto-cam-stage{aspect-ratio:auto;height:48vh;height:48dvh}}@supports not (aspect-ratio: 4 / 3){.shearphoto-cambox .shearphoto-cam-stage{position:relative;height:0;padding-top:75%}.shearphoto-cambox .shearphoto-camflash{position:absolute;left:0;top:0}}.shearphoto-cambox .shearphoto-camflash{width:100%;height:100%;background:#000}.shearphoto-cambox .shearphoto-cam-status{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#0000008c;color:#e9ecf2;font-size:14px;letter-spacing:.06em;z-index:2}.shearphoto-cambox .shearphoto-cam-status.shearphoto-cam-on{display:flex}.shearphoto-cambox .shearphoto-cam-spinner{width:34px;height:34px;box-sizing:border-box;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:#fff;animation:shearphoto-cam-spin .8s linear infinite}@keyframes shearphoto-cam-spin{to{transform:rotate(360deg)}}.shearphoto-cambox .shearphoto-camflash video{display:block;width:100%;height:100%;object-fit:contain;background:#000}.shearphoto-cambox .shearphoto-cambar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:16px 30px 22px}.shearphoto-cambox .shearphoto-setcam{justify-self:start;min-width:96px;height:38px;line-height:38px;padding:0 18px;box-sizing:border-box;border-radius:19px;background:#ffffff14;color:#d6dae2;font-size:13px;text-align:center;white-space:nowrap;transition:background .15s ease,color .15s ease}.shearphoto-cambox .shearphoto-setcam:hover{background:#ffffff29;color:#fff}.shearphoto-cambox .shearphoto-camok{justify-self:center;width:64px;height:64px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px #ffffff2e;transition:transform .15s ease,opacity .15s ease}.shearphoto-cambox .shearphoto-camok:hover{transform:scale(1.05)}.shearphoto-cambox .shearphoto-camok:active{transform:scale(.96)}.shearphoto-cambox .shearphoto-camok-inner{display:block;width:48px;height:48px;border-radius:50%;background:#eef0f4}.shearphoto-cambox .shearphoto-camok.shearphoto-cam-busy{opacity:.4;pointer-events:none;transform:none;box-shadow:0 0 0 4px #ffffff14}.shearphoto-cambox .shearphoto-cam-spacer{width:96px;height:38px}.shearphoto-effects.shearphoto-effects-busy{pointer-events:none;opacity:.6}.shearphoto-shearbar.shearphoto-toolbar-locked{pointer-events:none}.shearphoto-effects{color:#e5e9f0;overflow-x:hidden;width:var(--shearphoto-effects-width);max-width:var(--shearphoto-effects-max-width);display:none;float:left;border-radius:8px 0 0 8px;background-color:#39414f;background:linear-gradient(180deg,#3c4452,#333b48);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}.shearphoto-widget.shearphoto-effects-auto .shearphoto-effects{width:auto}.shearphoto-effects .shearphoto-effects-strong{display:block;position:sticky;top:0;z-index:2;height:38px;line-height:38px;font-size:13px;font-weight:600;letter-spacing:2px;text-align:center;color:#c3cede;background:#1b202a;border-bottom:1px solid rgba(255,255,255,.1);box-shadow:0 2px 8px #0000004d;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-effects a{position:relative;display:block;height:36px;line-height:36px;padding:0 25px 0 22px;font-size:13px;color:#e9eef7;text-shadow:none;border-bottom:1px solid rgba(0,0,0,.16);transition:background-color .18s ease,color .18s ease;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-effects a:before{content:\"\";position:absolute;left:10px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#8e9bb1;transition:background-color .18s ease,transform .18s ease}.shearphoto-effects a:hover{background:#ffffff1f;color:#fff}.shearphoto-effects a:hover:before{background:#7fa6ff}.shearphoto-effects .Aclick{background:#0e9bd1;color:#fff;font-weight:600;box-shadow:inset 3px 0 #7fd3ee}.shearphoto-effects a.Aclick:hover{background:#0e9bd1;color:#fff}.shearphoto-effects .Aclick:before{background:#fff;transform:scale(1.3)}.shearphoto-effects::-webkit-scrollbar{height:6px;width:6px}.shearphoto-effects::-webkit-scrollbar-thumb{background:#ffffff47;border:0;border-radius:3px;min-height:28px}.shearphoto-effects::-webkit-scrollbar-thumb:hover{background:#ffffff6b}.shearphoto-effects::-webkit-scrollbar-track-piece{background:transparent;border:0}.shearphoto-mobile{width:100%;max-width:100%}.shearphoto-mobile .shearphoto-selectbox{gap:12px;gap:clamp(8px,6%,40px);box-sizing:border-box;left:50%;top:0;transform:translate(-50%);width:100%;max-width:var(--shearphoto-mobile-select-width)}.shearphoto-mobile .shearphoto-selectbox:before{width:240px;height:284px;width:min(240px,calc(100% - 24px));height:min(284px,calc(100% - 24px));border:1px solid rgba(255,255,255,.85);background:#ffffff73}.shearphoto-mobile .shearphoto-selectbox.shearphoto-select-count-2:before{height:212px;height:min(212px,calc(100% - 24px))}.shearphoto-mobile .shearphoto-selectbox.shearphoto-select-count-1:before{height:140px;height:min(140px,calc(100% - 24px))}.shearphoto-mobile .shearphoto-selectimage,.shearphoto-mobile .shearphoto-photoloading,.shearphoto-mobile .shearphoto-camerasimage{flex:0 0 auto;width:168px;min-height:56px;padding:4px 10px 4px 12px;gap:8px;border-radius:8px;box-shadow:1px 2px 5px #3e404466}.shearphoto-mobile .shearphoto-entry-icon{width:22px;height:22px}.shearphoto-mobile .shearphoto-root{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:center;width:100%;max-width:100%}.shearphoto-mobile .shearphoto-primary{display:contents}.shearphoto-mobile .shearphoto-root:after{content:\"\";flex:0 0 100%;height:0;order:1;pointer-events:none}.shearphoto-mobile .shearphoto-scope{order:1;flex:0 0 auto;float:none;max-width:100%}.shearphoto-mobile.shearphoto-mobile-effects .shearphoto-scope{max-width:calc(100% - var(--shearphoto-effects-width))}.shearphoto-mobile .shearphoto-movebox .shearphoto-handle{overflow:visible}.shearphoto-mobile .shearphoto-movebox .shearphoto-handle:after{content:\"\";position:absolute;inset:-18px}.shearphoto-mobile .shearphoto-movebox .shearphoto-h-tl,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-tr,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-bl,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-br{z-index:106}.shearphoto-mobile .shearphoto-effects{order:1;flex:0 0 var(--shearphoto-effects-width);float:none;overflow-y:auto;-webkit-overflow-scrolling:touch}.shearphoto-mobile.shearphoto-effects-auto .shearphoto-effects{flex:0 0 auto;width:auto}.shearphoto-mobile.shearphoto-effects-auto .shearphoto-scope{max-width:100%}.shearphoto-mobile .shearphoto-effects .shearphoto-effects-strong{height:34px;line-height:34px;font-size:12px;letter-spacing:1px}.shearphoto-mobile .shearphoto-effects a{height:40px;line-height:40px;padding:0 25px 0 10px;font-size:12px}.shearphoto-widget.shearphoto-effects-auto .shearphoto-effects a{font-weight:400}.shearphoto-mobile .shearphoto-effects a:before{display:none}.shearphoto-mobile .shearphoto-effects::-webkit-scrollbar{width:4px}.shearphoto-mobile:not(.shearphoto-mobile-preview) .shearphoto-preview{display:none}.shearphoto-mobile .shearphoto-preview{order:1;flex:0 0 auto;max-width:100%;text-align:left;align-self:flex-start}.shearphoto-mobile .shearphoto-shearbar{order:2;flex:0 0 var(--shearphoto-mobile-row-width);width:var(--shearphoto-mobile-row-width);max-width:100%;margin-right:var(--shearphoto-mobile-preview-offset);padding:21px 0 0}.shearphoto-mobile .shearphoto-shearbar.shearphoto-shearbar-no-rotate{grid-template-areas:\"save save save\"}.shearphoto-mobile .shearphoto-leftrotate,.shearphoto-mobile .shearphoto-rightrotate{display:flex;float:none;min-width:0;padding:0 6px;font-size:13px;touch-action:manipulation}.shearphoto-mobile .shearphoto-zoomgroup{grid-area:zoom;gap:6px;width:100%;min-width:0}.shearphoto-mobile .shearphoto-zoomdist{min-width:0;height:40px;margin:2px 0 0}.shearphoto-mobile .shearphoto-zoombtn{width:32px;height:32px}.shearphoto-mobile .shearphoto-zoombtn svg{width:24px;height:24px}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoombar{z-index:3;margin-top:-2px}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoombar:before{content:\"\";position:absolute;left:50%;top:50%;width:28px;height:44px;transform:translate(-50%,-50%)}.shearphoto-mobile .shearphoto-zoomdist .progress{position:absolute;left:0;right:0;top:50%;margin-top:-4px;z-index:1}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoomcentre{z-index:2;top:29px}.shearphoto-mobile .shearphoto-psava{gap:32px;width:100%;padding:2px 0 0}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg,.shearphoto-mobile .shearphoto-psava .shearphoto-saveshear{position:relative;padding:0 16px;white-space:normal;touch-action:manipulation}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg:after,.shearphoto-mobile .shearphoto-psava .shearphoto-saveshear:after{content:\"\";position:absolute;inset:-8px 0}.shearphoto-mobile .shearphoto-photoalbum{width:auto;max-width:100%;max-height:30vh;max-height:30dvh}.shearphoto-mobile .shearphoto-photoalbum ul{gap:6px;padding:8px;max-height:calc(30vh - 46px);max-height:calc(30dvh - 46px)}.shearphoto-mobile .shearphoto-cambox{max-height:90vh;max-height:90dvh;overflow-y:auto}.shearphoto-mobile .shearphoto-cambox .shearphoto-cambar{padding:12px 16px 16px}.shearphoto-mobile .shearphoto-cambox .shearphoto-setcam{min-width:84px;max-width:100%;padding:0 10px;font-size:12px;overflow:hidden;text-overflow:ellipsis}.shearphoto-mobile .shearphoto-cambox .shearphoto-cam-spacer{width:64px}@media(max-width:380px){.shearphoto-mobile .shearphoto-cambox .shearphoto-cambar{padding:12px 6px 16px}.shearphoto-mobile .shearphoto-cambox .shearphoto-setcam{padding:0 5px;font-size:10.5px}}@supports not (display: contents){.shearphoto-mobile .shearphoto-primary{display:flex;flex-direction:column;flex:1 1 auto;float:none;width:auto;order:1}}@supports not (gap: 1px){.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage{margin-top:28px}.shearphoto-mobile .shearphoto-photoloading,.shearphoto-mobile .shearphoto-camerasimage{margin-top:24px}.shearphoto-shearbar .shearphoto-zoomgroup .shearphoto-zoombtn+.shearphoto-zoomdist,.shearphoto-shearbar .shearphoto-zoomgroup .shearphoto-zoomdist+.shearphoto-zoombtn{margin-left:10px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-shearbar .shearphoto-zoomgroup{margin:0 14px}.shearphoto-mobile .shearphoto-zoomgroup .shearphoto-zoombtn+.shearphoto-zoomdist,.shearphoto-mobile .shearphoto-zoomgroup .shearphoto-zoomdist+.shearphoto-zoombtn{margin-left:6px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-shearbar .shearphoto-psava .shearphoto-againimg{margin-right:32px}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg{margin-right:16px}}@supports not selector(:focus-visible){.shearphoto-widget a:focus{outline:2px solid #2F8CFF;outline-offset:2px}}@supports not (object-fit: cover){.shearphoto-photoalbum ul li img{left:50%;top:50%;width:auto;height:auto;min-width:100%;min-height:100%;transform:translate(-50%,-50%)}.shearphoto-cambox .shearphoto-camflash video{height:auto}}@supports not (display: grid){.shearphoto-photoalbum ul{display:flex;flex-wrap:wrap}.shearphoto-photoalbum ul li{width:calc(25% - 6px);margin:0 8px 8px 0}.shearphoto-mobile .shearphoto-photoalbum ul li{width:calc(25% - 4.5px);margin-right:6px;margin-bottom:6px}.shearphoto-photoalbum ul li:nth-child(4n),.shearphoto-mobile .shearphoto-photoalbum ul li:nth-child(4n){margin-right:0}.shearphoto-cambox .shearphoto-cambar,.shearphoto-mobile .shearphoto-shearbar{display:flex;justify-content:space-between}.shearphoto-mobile .shearphoto-leftrotate{order:1;flex:0 1 112px}.shearphoto-mobile .shearphoto-rightrotate{order:2;flex:0 1 112px}.shearphoto-mobile .shearphoto-zoomgroup{order:3;flex:0 0 100%;margin-top:12px}.shearphoto-mobile .shearphoto-psava{order:4;margin-top:12px}}html.shearphoto-touch-gesture,html.shearphoto-touch-gesture body{overscroll-behavior:none}.shearphoto-widget,.shearphoto-widget *{-webkit-touch-callout:none;-webkit-user-drag:none}.shearphoto-widget.shearphoto-saving .shearphoto-shearbar,.shearphoto-widget.shearphoto-saving .shearphoto-shearbar *{cursor:not-allowed}.shearphoto-widget,.shearphoto-root,.shearphoto-effects,.shearphoto-primary,.shearphoto-scope,.shearphoto-preview,.shearphoto-shearbar{transition:none}@media(prefers-reduced-motion:reduce){.shearphoto-scope .shearphoto-smallbox .shearphoto-dash rect,.shearphoto-widget .point.shearphoto-point-switch-a,.shearphoto-widget .point.shearphoto-point-switch-b,.shearphoto-cambox .shearphoto-cam-spinner{animation:none}}";
/*__shearphoto_css_end__*/
/*源文件是 shearphoto_common/core/shearphoto.css, 改完执行 npm run css:merge; 标记之间由脚本生成, 勿手改*/
let shearphotouid = 0;
/*存活实例集合：语言切换后特效名长度会变，需要通知每个实例按新文案重算布局*/
const LIVE_INSTANCES = new Set();
/*URL 去掉查询串与 hash: 核心基准地址、扩展名与格式判断共用同一剥离规则*/
const RE_URL_SUFFIX = /[?#]/;
function urlWithoutSuffix(url) {
	return String(url || "").split(RE_URL_SUFFIX)[0];
}
/*核心自身地址：ESM 固定以当前模块所在目录为参照*/
const CORE_BASE = new URL(".", import.meta.url).href;
/*运行时依赖版本号：用于 ?v= 查询串缓存失效，改动特效 / GIF / HEIC / UA 依赖文件时同步升级*/
const WORKER_VERSION = "3.0.23";
/*依赖模块文件名统一写死在这里：全部直接拼在 pluginUrl 参数后面，不做其他路径判断*/
const PLUGIN_FILES = {
	effects: "shearphoto-effects.js",
	gif: "shearphoto-gif.js",
	heic: "shearphoto-heic.js",
	ua: "shearphoto-ua.js",
	effectWorker: "shearphoto-worker.js",
	langDir: "lang/"
};
/*按需加载描述：文件、脚本去重 key / id 与错误文案统一收口，加载入口只传依赖名*/
const PLUGIN_RESOURCES = {
	effects: { file: PLUGIN_FILES.effects, key: "pslib", id: "shearphoto-effects-lib", error: "error.effect.noPsLib" },
	gif: { file: PLUGIN_FILES.gif, key: "gif-lib", id: "shearphoto-gif-lib", error: "error.gif.libLoad" },
	heic: { file: PLUGIN_FILES.heic, key: "heic-engine", id: "shearphoto-heic-decoder", error: "error.heic.decoderLoad" },
	ua: { file: PLUGIN_FILES.ua, id: "shearphoto-ua", error: "error.ua.load" }
};
/*依赖版本查询串: 依赖脚本、Worker 与语言包统一带版本号, 升级版本只改 WORKER_VERSION*/
const PLUGIN_VERSION_QUERY = "?v=" + WORKER_VERSION;
/*脚本类依赖默认加载超时: script 标签与动态 import 语言包共用同一时限, 避免 Promise 永久悬着*/
const SCRIPT_LOAD_TIMEOUT = 20000;
/*编辑区最小宽度：特效栏 + 预览占位把截图区压缩到极限时保留的可操作宽度*/
const MIN_SCOPE_WIDTH = 140;
/*预览格之间的间隔: CSS 与排列计算共用同一个值*/
const PREVIEW_GAP = 10;
/*预览区与截图区的左间距：宽度计算与 DOM 内联边距共用*/
const PREVIEW_MARGIN = 8;
/*预览单格宽高上限占容器可用宽度的比例*/
const PREVIEW_MAX_RATIO = 0.3;
/*外部预览固定白边框总宽: 2px x 2*/
/*完成界面图片间距：与 CSS 的 gap 同值，用于算出图片行总宽，判断要不要横向滚动*/
const COMPLETE_GAP = 10;
/*单张图显示长边的上限: 用户把 saveImgDimension 设得离谱时(如 25000)先压到这里,
  避免一张图就把界面撑破；各档之间的大小关系仍保留，用户能看出是不同尺寸*/
const COMPLETE_MAX_SIZE = 320;
/*单张图显示尺寸的下限：宽高都不小于这个值，太小的图看不见。
  下限优先于比例: 极端上限(如 25000 与 50)下小档位会被抬到下限,
  这时档位之间的比例不再精确，但每张图都看得见*/
const COMPLETE_MIN_SIZE = 10;
/*完成界面图片外发光: 4px 模糊 + 1px 扩散 + 1px 白边; 列表按它留内边距, 顶部阴影不会被裁掉*/
const COMPLETE_SHADOW = 6;
/*完成界面布局：与 CSS 的内边距、卡片位置、紧凑断点一一对应，脚本按这些值算可用区域*/
const COMPLETE_INSET = 5;
const COMPLETE_TOP = 10;
const COMPLETE_CARD_BOTTOM = 30;
/*完成卡片右侧留白: 与 CSS 里 right: 30px 同值, JS 改用 left 定位后要保持这个边距*/
const COMPLETE_CARD_RIGHT = 30;
const COMPLETE_CARD_GAP = 12;
const COMPLETE_COMPACT_H = 320;
/*扩展名 ↔ MIME: 导入识别与保存命名共用一张表, 模块级只建一次, 反向表由它派生*/
const EXT_TO_MIME = Object.assign(Object.create(null), {
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	jpe: "image/jpeg",
	jfif: "image/jpeg",
	png: "image/png",
	gif: "image/gif",
	webp: "image/webp",
	avif: "image/avif",
	avifs: "image/avif",
	jxl: "image/jxl",
	apng: "image/apng",
	bmp: "image/bmp",
	heic: "image/heic",
	heif: "image/heif",
	hif: "image/heic",
	heics: "image/heic",
	heifs: "image/heic"
});
/*内置选图入口支持的图片扩展名与文件选择器过滤：由扩展名表单向派生*/
const DEFAULT_UP_TYPES = Object.keys(EXT_TO_MIME);
/*图片格式别名分组：配置解析、保存源格式键与类型提示共用同一份规范分组*/
const IMAGE_TYPE_ALIASES = Object.assign(Object.create(null), {
	jpg: ["jpg", "jpeg", "jpe", "jfif"],
	heic: ["heic", "heif", "hif", "heics", "heifs"],
	avif: ["avif", "avifs"]
});
const IMAGE_TYPE_CANONICAL = (function() {
	const map = Object.create(null);
	Object.keys(IMAGE_TYPE_ALIASES).forEach(function(key) {
		const group = IMAGE_TYPE_ALIASES[key];
		for (let i = 0; i < group.length; i++) map[group[i]] = key;
	});
	return map;
})();
const IMAGE_ACCEPT = "image/*" + DEFAULT_UP_TYPES.map(function(ext) { return ",." + ext; }).join("");
/*loadFile 校验允许的静态格式 MIME; HEIC / HEIF 由独立分支处理*/
const LOAD_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/jxl", "image/apng", "image/bmp"];
/*常用正则提升为模块级常量，避免每次调用重复创建（行为与原字面量完全一致）*/
const RE_TRIM = /^\s+|\s+$/g;
const RE_LEADING_DOT = /^\./;
const RE_EXT = /\.([a-z0-9]+)$/;
const RE_HEIC_EXT = new RegExp("\\.(" + IMAGE_TYPE_ALIASES.heic.join("|") + ")$", "i");
const RE_HEIC_MIME = /^image\/hei[cf](-sequence)?$/;
const RE_APNG_EXT = /\.apng$/i;
const RE_GIF_EXT = /\.gif$/i;
const RE_HTML_ESCAPE = /[&<>"']/g;
const RE_PERCENT = /%\s*$/;
/*尺寸参数只接受十进制数字字符串（含小数、正负号和科学计数法），拒绝 0x10 等非十进制格式*/
const RE_SCOPE_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
/*transform 合成用：旋转与平移到已有字符串里就地替换*/
const RE_TRANSFORM_ROTATE = /rotate\((.*?)\)/i;
const RE_TRANSFORM_TRANSLATE = /translate\((.*?)\)/i;
/*data URL 头：允许无 MIME 的 data:;base64,...；错误明细的 data: 前缀与 MIME 解析共用*/
const RE_DATA_MIME = /^data:([^;,]*)/i;
/*data URL 中的图片 MIME: ImageSource 识别与 run 入口共用同一规则*/
const RE_DATA_IMAGE_MIME = /^data:(image\/[^;,]+)/i;
/*1x1 透明 GIF(内联 data URI): 主图与预览格的占位图; 不用空 src(会请求当前页、可能显示裂图), 也不用额外部署一张图*/
const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
/*默认截框比例: 1:1, 宽度/高度均为截图区宽度的 35%(百分比随截图区响应式变化)*/
const DEFAULT_PROPORTIONAL = [1, "35%", "35%"];
/*拉伸手柄描边宽度: CSS 中固定为 1px, 偏移计算需要按外框一半扣除描边*/
const CROP_HANDLE_BORDER = 1;
/*比例配置缺失或非法时的默认截框宽度（像素）*/
const DEFAULT_CROP_WIDTH = 130;
/*默认编辑区宽度：内容撑开型容器遇到可收缩 flex 兄弟时的保底可用宽度*/
const DEFAULT_SCOPE_WIDTH = 500;
/*保存静态图时特效与基准档裁剪顺序的合法取值*/
const EFFECT_CROP_ORDER_CROP_FIRST = "crop-first";
const EFFECT_CROP_ORDER_EFFECT_FIRST = "effect-first";
/*特效与裁剪顺序归一化: 只接受两个合法枚举, 其它值回退合法 fallback, fallback 也非法时回退 crop-first*/
function normalizeEffectCropOrder(value, fallback) {
	if (value === EFFECT_CROP_ORDER_CROP_FIRST || value === EFFECT_CROP_ORDER_EFFECT_FIRST) return value;
	return fallback === EFFECT_CROP_ORDER_EFFECT_FIRST ? EFFECT_CROP_ORDER_EFFECT_FIRST : EFFECT_CROP_ORDER_CROP_FIRST;
}
/*MIME 归一：小写、去参数、去首尾空白；统一供格式识别、输出格式和透明度判断复用*/
function normalizeMimeType(value) {
	if (!isString(value)) return "";
	const text = value.toLowerCase();
	const end = text.indexOf(";");
	return trimText(end < 0 ? text : text.slice(0, end));
}
/*配置枚举文本：仅字符串去首尾空白并转小写，非字符串按空串处理；各枚举参数归一化共用*/
function normalizeLowerText(value) {
	return trimText(value).toLowerCase();
}
/*可选值转显示文本：空值回落空字符串，其余转字符串；提示、属性转义与上传响应等共用*/
function toDisplayText(value) {
	return value == null ? "" : String(value);
}
/*字符串去首尾空白: 非字符串统一按空串处理; 配置归一、URL 校验与响应清理共用*/
function trimText(value) {
	return isString(value) ? value.replace(RE_TRIM, "") : "";
}
/*空操作函数：可复用引用，避免拖动等高频路径每次创建占位回调*/
function noop() {}
/*正则首处匹配替换成字面量：用 exec + slice 代替每次新建 replace 回调，也不解释替换串里的 $ 符号*/
function replaceFirstMatch(text, pattern, value) {
	const match = pattern.exec(text);
	return match ? text.slice(0, match.index) + value + text.slice(match.index + match[0].length) : null;
}
/*transform 片段更新：已有则就地替换，没有则追加到末尾*/
function upsertTransformPart(current, pattern, value) {
	const next = replaceFirstMatch(current, pattern, value);
	return next === null ? `${current} ${value}` : next;
}
/*类型判断工具：统一收口 typeof / Array.isArray 判断，业务代码只调用 isXxx 方法*/
const objectToString = Object.prototype.toString;
const hasOwn = Object.prototype.hasOwnProperty;
/*排除带 nodeType 的可调用宿主对象*/
function isFunction(value) {
	return typeof value === "function" && typeof value.nodeType !== "number";
}
function isNumber(value) {
	return typeof value === "number";
}
/*严格有限数字: 排除 NaN / Infinity, 不把数字字符串当数字*/
function isFiniteNumber(value) {
	return Number.isFinite(value);
}
function isString(value) {
	return typeof value === "string";
}
function isBoolean(value) {
	return typeof value === "boolean";
}
function isUndefined(value) {
	return typeof value === "undefined";
}
function isSymbol(value) {
	return typeof value === "symbol";
}
/*直接复用原生 Array.isArray*/
const isArray = Array.isArray;
function isObject(value) {
	return value !== null && typeof value === "object";
}
/*thenable 统一取 then 方法：Promise / 自定义异步对象共用判断，避免各处重复校验*/
function getThen(value) {
	if (value == null) return null;
	const then = value.then;
	return isFunction(then) ? then : null;
}
/*公开入口 options 类型校验: 默认参数只兜 undefined, 显式 null/非对象仍抛 TypeError*/
function assertOptions(options, name) {
	if (!isObject(options)) throw new TypeError(name + " options 必须是对象");
}

/*普通对象判断: 跨 realm 也成立, 收敛散落在各处的 toString 长判断(数组请直接用 Array.isArray)*/
function isPlainObject(value) {
	return objectToString.call(value) === "[object Object]";
}
/*公共命名空间：主线程各模块直接复用核心的类型判断与登记入口，不再额外加载公共运行时脚本*/
(function() {
	const namespace = window.shearphotos || (window.shearphotos = {});
	if (namespace.utils) return;
	namespace.utils = {
		isFunction: isFunction,
		isNumber: isNumber,
		isString: isString,
		isBoolean: isBoolean,
		isUndefined: isUndefined,
		isArray: isArray,
		isObject: isObject,
		publish: function(name, value) {
			namespace[name] = value;
			return value;
		}
	};
})();
/*帧调度能力探测只做一次：拖拽、缩放、布局等高频路径直接复用，不在事件里反复判断和查找 window 方法*/
const requestFrame = isFunction(window.requestAnimationFrame) ? window.requestAnimationFrame.bind(window) : false;
const cancelFrame = isFunction(window.cancelAnimationFrame) ? window.cancelAnimationFrame.bind(window) : false;
/*定时器统一收口: 登记时先清旧句柄, 清理后返回 0; 业务处只回写句柄, 不直接散落原生 setTimeout / clearTimeout*/
function setTimer(timer, callback, delay) {
	clearTimer(timer);
	return setTimeout(callback, delay);
}
function clearTimer(timer) {
	if (!timer) return 0;
	clearTimeout(timer);
	return 0;
}
/*取消对象字段上登记的定时器并复位为空值：提示、布局、遮罩、相机与空闲回收共用同一清退规则*/
function clearTimerRef(holder, field, empty) {
	clearTimer(holder[field]);
	holder[field] = empty;
}
/*取消对象上登记的单帧 rAF 并复位句柄：布局、保存启动、双指手势与拖动共用同一清理规则*/
function cancelFrameRef(holder, field) {
	const frameId = holder[field];
	if (!frameId) return;
	if (cancelFrame) cancelFrame(frameId);
	holder[field] = 0;
}
/*位图解码能力同样只探测一次：特效与 GIF 引用路径复用同一绑定函数*/
const createBitmap = isFunction(window.createImageBitmap) ? window.createImageBitmap.bind(window) : false;
/*样式注入：CORE_CSS 已提到文件顶部定义*/
let cssStyleNode = null;
/*挂载位置：title 后 -> 最后一个 meta 后 -> head 第一个；没有 head 时挂到 html 第一个*/
function mountCss(style) {
	const head = document.head;
	const parent = head || document.documentElement;
	const anchor = head && (head.querySelector("title") || head.querySelector("meta:last-of-type"));
	const before = anchor ? anchor.nextSibling : parent.firstChild;
	if (before === style || (style.parentNode === parent && style.nextSibling === before)) return;
	parent.insertBefore(style, before);
}
/*注入一次即可：多实例、多次 init 共用同一份样式；复用已有 #shearphoto-style，节点被页面清理移除后下次 init 会重新挂回；挂载成功后再缓存，失败可重试*/
function injectCss() {
	let style = cssStyleNode || document.getElementById("shearphoto-style");
	if (!style || style.tagName !== "STYLE") {
		style = document.createElement("style");
		style.id = "shearphoto-style";
	}
	if (style.textContent !== CORE_CSS) style.textContent = CORE_CSS;
	mountCss(style);
	cssStyleNode = style;
}
/*--------------------------样式注入结束-------------------------------------------------------------------------------*/
/*--------------------------界面文案（语言包）开始-------------------------------------------------------------------------------*/
/*语言字典表与内置中文包都使用无原型对象：语言代码与文案 key 都不会命中 Object.prototype 属性*/
const LANG = Object.assign(Object.create(null), {
	/*zh 是规范值：不改标点、不改省略号；其余语言按同一套 key 补进 LANG*/
	zh: Object.assign(Object.create(null), {
		"effect.original": "原图",
		"effect.smooth": "美肤",
		"effect.sketch": "素描",
		"effect.natural": "自然增强",
		"effect.natural.label": "自然增强",
		"effect.purple": "紫调",
		"effect.softfocus": "柔焦",
		"effect.retro": "复古",
		"effect.bw": "黑白",
		"effect.lomo": "仿lomo",
		"effect.brighten": "亮白增强",
		"effect.brighten.label": "亮白增强",
		"effect.fade": "灰白",
		"effect.gray": "灰色",
		"effect.autumn": "暖秋",
		"effect.woodcut": "木雕",
		"effect.grain": "粗糙",
		"ui.none": "无",
		"ui.pickImage": "选择图片",
		"ui.takePhoto": "拍摄照片",
		"ui.fromAlbum": "相册选取",
		"tip.albumLoading": "正在载入相册图片，请稍等……",
		"tip.saving": "正在保存，请稍等...",
		"tip.originalRestored": "已恢复原图",
		"tip.effectApplied": "{effect}效果已应用",
		"tip.effectBusy": "特效处理中，请稍等...",
		"tip.changingRatio": "正在更换截框比例......",
		"tip.dragHint": "可以拖动或拉伸蓝边框进行截图",
		"tip.creating": "图片已加载，正在创建截图环境，请稍等........",
		"tip.heicConverting": "正在转换 HEIC 图片，请稍等...",
		"tip.loading": "正在为你加载图片，请你稍等哦......",
		"tip.albumPick": "点击图片即可载入截图",
		"tip.chooseSource": "请选择本地照片、相册、拍照，进行截取头像",
		"tip.processing": "正在为你处理截图，稍等...",
		"tip.gifBuilding": "正在生成 GIF 动画，请稍等...",
		"tip.cancelled": "已取消！重新选择",
		"tip.complete": "截图完成！已返回！",
		"tip.submitCancelled": "已取消提交",
		"tip.workerReleased": "特效 Worker 已释放",
		"error.prefix": "错误：",
		"error.save.localFailed": "本地保存失败",
		"error.save.sendFailed": "保存请求发送失败",
		"error.save.network": "连接后端失败，可能超时或后端环境无法运行",
		"error.save.noResponse": "无法连接服务器",
		"error.save.failed": "截图保存失败",
		"error.save.badResponse": "后端返回内容无法解析",
		"error.save.notArray": "后端返回内容不是 JSON 数组",
		"error.save.badItem": "后端返回的数组项不是对象",
		"error.save.noBlob": "没有可保存的截图",
		"error.heic.decoderLoad": "HEIC 解码器加载失败",
		"error.heic.decoderBroken": "HEIC 解码器返回异常",
		"error.heic.convert": "HEIC 图片转换失败",
		"error.gif.libLoad": "GIF 编解码库加载失败",
		"error.script.load": "脚本加载失败：",
		"error.script.notReady": "脚本加载后未就绪：",
		"error.script.timeout": "脚本加载超时：",
		"error.ua.load": "UA 设备判断插件加载失败",
		"error.file.unsupported": "当前浏览器不支持读取文件",
		"error.file.read": "文件读取失败",
		"error.gif.unsupported": "当前浏览器不支持读取 GIF",
		"error.gif.download": "GIF 下载失败",
		"error.gif.missing": "GIF 源文件不存在",
		"error.gif.tooLarge": "GIF 帧数或尺寸过大，无法处理",
		"error.gif.frameRead": "GIF 帧读取失败",
		"error.gif.corrupt": "GIF 文件不完整或已损坏，无法读取",
		"error.gif.effectFrame": "GIF 帧特效处理失败",
		"error.effect.failed": "特效处理失败",
		"error.effect.unsupported": "当前浏览器不支持特效",
		"error.effect.read": "特效结果读取失败",
		"error.effect.engineLoad": "特效引擎加载失败",
		"error.local.unsupported": "当前浏览器不支持本地保存",
		"error.local.sizeRead": "本地截图尺寸读取失败",
		"error.local.read": "本地截图读取失败",
		"error.album.load": "相册图片载入失败",
		"error.gif.released": "GIF 原图已释放，请重新选择",
		"error.gif.effect": "GIF 特效处理失败",
		"error.effect.unsupportedThis": "当前浏览器不支持该特效",
		"error.effect.load": "特效加载失败",
		"error.gif.invalidOutputSize": "GIF 输出尺寸无效",
		"error.image.generate": "图片生成失败",
		"error.noImage": "请先导入图片",
		"error.busyCropping": "请先完成当前截图，或点重新选择",
		"error.effect.noName": "请指定要调用的特效名称",
		"error.effect.notFound": "未找到特效：",
		"error.image.notLoaded": "图片尚未载入",
		"error.image.badUrl": "请提供有效的图片地址",
		"error.image.typeDenied": "当前仅允许导入：",
		"error.image.wrongFile": "请选择正确图片",
		"error.image.read": "无法读取图片",
		"error.image.readDetail": "无法读取图片。请检查图片路径；AVIF / JXL 等新格式需要浏览器本身支持解码",
		"error.heic.unsupported": "当前浏览器不支持读取 HEIC 图片",
		"error.heic.read": "HEIC 图片读取失败",
		"error.heic.readCors": "HEIC 图片读取失败，请检查图片地址或跨域设置",
		"error.heic.convertHint": "HEIC 图片转换失败，请改用 JPG / PNG 图片",
		"error.gif.noAnim": "当前浏览器不支持 GIF 动画",
		"error.image.readRetry": "图片读取失败，请重试",
		"error.image.decode": "图片解码失败，可能格式不受支持或文件已损坏，请改用 JPG / PNG",
		"error.file.choose": "请选择一个图片文件",
		"error.file.chooseTypes": "请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片",
		"error.file.empty": "不能选择空字节文件",
		"error.file.tooBig": "图片不能大于",
		"error.file.localUnsupported": "当前浏览器不支持读取本地图片",
		"error.init.container": "shearphoto: 请为 init 提供有效的 container",
		"error.backend.env": "错误：请保证后端环境运行正常",
		"error.cam.insecure": "当前使用 HTTP 访问，浏览器禁止调用摄像头，请改用 http://localhost 或 HTTPS 地址打开",
		"error.cam.open": "无法打开摄像头：",
		"error.cam.capture": "拍照失败，请重试",
		"error.cam.switch": "切换摄像头失败：",
		"error.init.invalid": "shearphoto: init 参数无效",
		"error.init.duplicated": "shearphoto: 实例已初始化，如需重新初始化请先调用 destroy()",
		"error.init.destroyed": "shearphoto: 实例已销毁，请重新 new shearphoto",
		"error.init.saveImgDimension": "shearphoto: init 必须配置 saveImgDimension（输出尺寸上限数组，例如 [250, 100, 50]）",
		"error.upload.unsupported": "shearphoto: 当前浏览器不支持 HTML5 上传，请升级浏览器",
		"error.init.containerScope": "shearphoto: 缺少 container 或 scope 对象",
		"error.upload.noUrl": "请先在 init 的 uploadUrl 中配置截图接口地址，或调用时传入",
		"error.crop.fatal": "切割图片时严重报错，请更换浏览器试试，或者换张图片",
		"error.gif.build": "GIF 动画生成失败，请重试",
		"error.upload.unsupported2": "当前浏览器不支持 HTML5 上传，请升级浏览器",
		"error.image.formatUnsupported": "当前实例不支持该图片格式，请改用 JPG / PNG",
		"error.image.notImage": "你选择了非图片类型，或 图片路径有误",
		"error.cam.context": "H5 拍照需要安全上下文：请改用 HTTPS 或 localhost 访问",
		"error.cam.unsupported": "当前浏览器不支持 H5 拍照，请升级浏览器",
		"error.cam.noContainer": "拍照容器不存在",
		"error.cam.openFailed": "摄像头打开失败",
		"error.cam.timeout": "摄像头打开超时，请检查权限或设备后重试",
		"error.cam.cancelled": "摄像头打开已取消",
		"error.effect.noPsLib": "shearphoto-effects.js 加载后未找到 psLib",
		"error.worker.run": "特效 Worker 运行失败",
		"error.worker.unavailable": "Worker 不可用",
		"error.worker.exited": "Worker 已退出",
		"error.worker.timeout": "特效 Worker 超时",
		"ui.loading": "程序加载中......",
		"ui.effectsTitle": "剪裁特效",
		"ui.rotateLeft": "向左旋转",
		"ui.zoomOut": "缩小",
		"ui.zoomIn": "放大",
		"ui.rotateRight": "向右旋转",
		"ui.again": "重新选择",
		"ui.save": "保存截图",
		"ui.camera": "拍照",
		"ui.camStarting": "正在启动摄像头",
		"ui.close": "关闭",
		"ui.switchCamera": "切换摄像头",
		"ui.completeTitle": "恭喜你！截图成功",
		"ui.completeSizes": "以上是你图片的{count}种尺寸",
		"ui.done": "完成",
		"effect.smooth.label": "美肤效果",
		"effect.sketch.label": "素描效果",
		"effect.purple.label": "紫调效果",
		"effect.softfocus.label": "柔焦效果",
		"effect.retro.label": "复古效果",
		"effect.bw.label": "黑白效果",
		"effect.fade.label": "灰白效果",
		"effect.gray.label": "灰色效果",
		"effect.autumn.label": "暖秋效果",
		"effect.woodcut.label": "木雕效果",
		"effect.grain.label": "粗糙效果",
		"effect.applied": "已经是{effect}效果",
		"effect.applying": "正在应用{effect}效果…",
		"error.gif.tooManyFrames": "GIF 帧数过多（{frames} 帧），最多支持 {max} 帧",
		"error.crop.fatal.ascii": "错误：切割图片时严重报错,请更换浏览器试试，或者换张图片"
	})
});
/*缓存内置中文包：缺词回退与默认语言热路径直接复用*/
const ZH_LANG = LANG.zh;

/*当前语言：全局唯一，多实例以最后设置的为准*/
let currentLang = "zh";
/*当前语言包缓存: 切换语言或补注册时同步更新, t() 不必每次查表*/
let currentPack = ZH_LANG;
/*当前全局语言对应的字典写入版本：同语言字典被 addLang 覆盖后据此触发刷新*/
let currentLangSeq = 0;
/*全局语言请求序号：晚到的 init 语言包加载不得覆盖之后发生的新切换*/
let langGlobalRequest = 0;

/*占位符替换: 等价于 /\{(\w+)\}/g, 但避免每次取词都新建正则与替换回调*/
function formatLangText(text, args) {
	const length = text.length;
	let index = 0;
	let start = 0;
	let result = "";
	while (index < length) {
		if (text.charCodeAt(index) !== 123) {
			index++;
			continue;
		}
		let end = index + 1;
		let code = end < length ? text.charCodeAt(end) : 0;
		while (end < length && ((code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95)) {
			end++;
			code = end < length ? text.charCodeAt(end) : 0;
		}
		if (end > index + 1 && code === 125) {
			result += text.slice(start, index);
			const value = args[text.slice(index + 1, end)];
			result += value == null ? text.slice(index, end + 1) : String(value);
			index = end + 1;
			start = index;
			continue;
		}
		index++;
	}
	return result + text.slice(start);
}

/*按指定语言取词: 未注册回退 zh、缺词返回 key 本身; lang 省略用当前语言包缓存, 模板含占位符时才扫描替换*/
function translate(lang, key, args) {
	const pack = lang ? LANG[lang] || ZH_LANG : currentPack;
	let text = pack[key];
	if (text === undefined) text = ZH_LANG[key];
	if (text === undefined) return key;
	if (args && text.indexOf("{") >= 0) text = formatLangText(text, args);
	return text;
}

/*取词: args.lang 指定语言, 否则用当前语言; 占位符 {name} 换成 args.name, 缺参保留原样*/
function t(key, args) {
	return translate(args && args.lang, key, args);
}

/*带语言 key 的运行时错误: message 先按当前全局语言生成, 实例提示展示时再按实例语言重译;
   tail 用于拼在文案后的动态内容(如脚本 URL)*/
function langError(key, args, tail) {
	const error = new Error(t(key, args) + (tail || ""));
	error.langKey = key;
	if (args) error.langArgs = args;
	if (tail) error.langTail = tail;
	return error;
}
/*错误语言字段复用: Worker 错误回包与 HEIC 读取错误转交时统一保留可重译 key、参数与尾串*/
function copyErrorLang(target, source) {
	if (!source || !source.langKey) return target;
	target.langKey = source.langKey;
	if (source.langArgs) target.langArgs = source.langArgs;
	else delete target.langArgs;
	if (source.langTail) target.langTail = source.langTail;
	else delete target.langTail;
	return target;
}
/*--------------------------界面文案（语言包）结束-------------------------------------------------------------------------------*/

/*内置特效源表：[中文名, 名字键, 标签键]；中文名就是 StrEvent 规范标识。
  名字键给提示用（“美肤”），标签键给特效栏用（“美肤效果”）；没有独立标签的特效两者相同。
  加特效只改这一张表，名字映射与标签映射都从它派生，避免两份清单各改一遍*/
const EFFECT_ORIGINAL = ZH_LANG["effect.original"];
const EFFECT_SOURCES = [
	[EFFECT_ORIGINAL, "effect.original", "effect.original"],
	[ZH_LANG["effect.smooth"], "effect.smooth", "effect.smooth.label"],
	[ZH_LANG["effect.sketch"], "effect.sketch", "effect.sketch.label"],
	[ZH_LANG["effect.natural"], "effect.natural", "effect.natural.label"],
	[ZH_LANG["effect.purple"], "effect.purple", "effect.purple.label"],
	[ZH_LANG["effect.softfocus"], "effect.softfocus", "effect.softfocus.label"],
	[ZH_LANG["effect.retro"], "effect.retro", "effect.retro.label"],
	[ZH_LANG["effect.bw"], "effect.bw", "effect.bw.label"],
	[ZH_LANG["effect.lomo"], "effect.lomo", "effect.lomo"],
	[ZH_LANG["effect.brighten"], "effect.brighten", "effect.brighten.label"],
	[ZH_LANG["effect.fade"], "effect.fade", "effect.fade.label"],
	[ZH_LANG["effect.gray"], "effect.gray", "effect.gray.label"],
	[ZH_LANG["effect.autumn"], "effect.autumn", "effect.autumn.label"],
	[ZH_LANG["effect.woodcut"], "effect.woodcut", "effect.woodcut.label"],
	[ZH_LANG["effect.grain"], "effect.grain", "effect.grain.label"]
];

/*派生映射: StrEvent → 名字键 / 标签键, 取词与解析都走 O(1) 查表, 不再线性扫描*/
const EFFECT_NAME_KEY = Object.create(null);
const EFFECT_LABEL_KEY = Object.create(null);
for (let effectIndex = 0; effectIndex < EFFECT_SOURCES.length; effectIndex++) {
	const effectEntry = EFFECT_SOURCES[effectIndex];
	EFFECT_NAME_KEY[effectEntry[0]] = effectEntry[1];
	EFFECT_LABEL_KEY[effectEntry[0]] = effectEntry[2];
}

/*特效名取词: id 是 StrEvent 或外部传入的名字, 命中映射就按目标语言取名(省略用当前语言), 否则原样返回*/
function effectName(id, lang) {
	const key = EFFECT_NAME_KEY[id];
	return key ? translate(lang, key) : id;
}

/*特效标签: StrEvent 永远是中文标识, 显示文案按目标语言现取(省略时用当前语言); 找不到原样返回*/
function effectLabel(name, lang) {
	const key = EFFECT_LABEL_KEY[name];
	return key ? translate(lang, key) : name;
}

/*触摸手势期间禁用页面下拉刷新，避免 iOS/微信把拖动识别成刷新手势后取消触摸*/
let gestureLockCount = 0;
function lockPageGesture() {
	gestureLockCount++;
	const root = document.documentElement;
	if (gestureLockCount === 1 && root) addClass(root, "shearphoto-touch-gesture");
}
function unlockPageGesture() {
	if (gestureLockCount < 1) return;
	gestureLockCount--;
	const root = document.documentElement;
	if (gestureLockCount === 0 && root) removeClass(root, "shearphoto-touch-gesture");
}

/*判断是否为触摸事件: 部分安卓 WebView 的 touchstart 也会带 button=0, 不能只看 button*/
function isTouchEvent(event) {
	return !!(event && event.touches && isNumber(event.touches.length));
}

/*取消可取消事件的浏览器默认行为，多处事件拦截共用*/
function preventDefaultEvent(event) {
	if (event && event.cancelable && isFunction(event.preventDefault)) event.preventDefault();
}

/*安全读取第一个触点: touches 为空时退回 changedTouches, 避免个别安卓 WebView 抛异常*/
function firstTouchPoint(event, clientXY) {
	let touch = event.touches && event.touches[0];
	if (!touch) touch = event.changedTouches && event.changedTouches[0];
	return touch ? touch[clientXY] : isNumber(event[clientXY]) ? event[clientXY] : 0;
}

function dragMousePoint(event, clientXY) {
	return event[clientXY];
}

/*拖动/拉伸统一事件模型: 触摸走 touch, 鼠标走 mouse; 模型对象与 eveMold 数组全局固定复用*/
const DRAG_TOUCH_MOLD = {
	touch: true,
	point: firstTouchPoint,
	events: ["touchstart", "touchmove", "touchend", firstTouchPoint]
};
const DRAG_MOUSE_MOLD = {
	touch: false,
	point: dragMousePoint,
	events: ["mousedown", "mousemove", "mouseup", dragMousePoint]
};

function dragEventMold(event) {
	return isTouchEvent(event) ? DRAG_TOUCH_MOLD : DRAG_MOUSE_MOLD;
}

/*鼠标/触摸统一坐标读取：裁剪拖动、拉伸、放大镜悬停共用同一套事件模型与坐标提取*/
function pointerPoint(event, out) {
	const mold = dragEventMold(event);
	const point = out || {};
	const read = mold.point;
	point.mold = mold;
	point.clientX = read(event, "clientX");
	point.clientY = read(event, "clientY");
	return point;
}

/*Selection 对象每个 window 唯一；核心只绑定一个 window，模块加载时缓存一次，鼠标拖动共用清理*/
const WINDOW_SELECTION = window.getSelection ? window.getSelection() : null;
function clearWindowSelection() {
	if (WINDOW_SELECTION && WINDOW_SELECTION.rangeCount) WINDOW_SELECTION.removeAllRanges();
}

/*按帧合并最后一次事件值：拖拽/拉伸、双指缩放与放大镜悬停共用同一套 rAF 合并、补帧与取消逻辑*/
class FrameBatcher {
	constructor() {
		this._pendingValue = null;
		this._rafId = 0;
		this._frame = this._onFrame.bind(this);
	}
	_cancelFrame() {
		cancelFrameRef(this, "_rafId");
	}
	_onFrame() {
		this._rafId = 0;
		this.flush();
	}
	flush() {
		const value = this._pendingValue;
		if (!value) return;
		this._cancelFrame();
		this._pendingValue = null;
		this.applyFrame(value);
	}
	cancel() {
		this._cancelFrame();
		this._pendingValue = null;
	}
	enqueue(value) {
		this._pendingValue = value;
		if (this._rafId) return;
		if (requestFrame) this._rafId = requestFrame(this._frame);
		else this.flush();
	}
}

/*
 * 拖动处理器：鼠标与触摸移动统一按帧合并，每帧只应用最后一次坐标；
 * 拉伸手柄和移动截框共用同一套右键、双指屏蔽和结束逻辑。
 * 每次拖动需要独立状态，不能提升为模块级函数，按 D3 用 class 承载状态。
 */
class DragMoveHandler extends FrameBatcher {
	constructor(this_, apply, state) {
		super();
		this._this = this_;
		this._apply = apply;
		this._state = state;
		/*记录绑定时使用的事件数组，清理一律用记录值，避免 eveMold 被新手势覆盖后删错监听*/
		this._events = this_.eveMold;
	}
	applyFrame(eve) {
		this._apply(this._state, eve);
	}
	handleEvent(eve) {
		const this_ = this._this;
		if (this_.pinchActive) return false;
		if (eve.button > 1) {
			finishDrag(this_);
			return false;
		}
		if (isTouchEvent(eve)) {
			/*没有有效触点的事件直接忽略，避免拿到 0 坐标导致截框闪跳*/
			if (!eve.touches.length && !(eve.changedTouches && eve.changedTouches.length)) return false;
			preventDefaultEvent(eve);
		} else {
			clearWindowSelection();
		}
		/*鼠标与触摸统一合并到下一帧执行，高回报率鼠标也不会在一帧内重复写 DOM*/
		this.enqueue(eve);
		return false;
	}
}

/*按拉伸手柄方向与截框比例计算本帧外框尺寸，结果写入 state 复用，避免逐帧返回新数组*/
function computeCropResizeSize(instance, state, rawW, rawH) {
	const min = instance.min;
	if (!state.ratio) {
		if (state.free === "H") {
			state.width = state.startW;
			state.height = clampRange(rawH, min, state.maxH);
		} else if (state.free === "W") {
			state.width = clampRange(rawW, min, state.maxW);
			state.height = state.startH;
		} else {
			state.width = clampRange(rawW, min, state.maxW);
			state.height = clampRange(rawH, min, state.maxH);
		}
		return;
	}
	const ratio = state.ratio;
	const maxW = Math.floor(state.maxW);
	const maxH = Math.floor(state.maxH);
	let minW = Math.min(min, maxW);
	let minH = Math.min(min, maxH);
	let axis = state.axis;
	let iW;
	let iH;
	if (axis === "auto") {
		/*四角比例拉伸按横纵位移较大的方向驱动，避免水平拖动时高度不变导致完全拉不动*/
		axis = Math.abs(rawW - state.startW) > Math.abs(rawH - state.startH) ? "W" : "H";
	}
	if (axis === "W") {
		iW = Math.round(rawW);
		iH = Math.round(iW / ratio);
		iW = Math.round(iH * ratio);
	} else {
		iH = Math.round(rawH);
		iW = Math.round(iH * ratio);
		iH = Math.round(iW / ratio);
	}
	/*最小尺寸也要受另一条边的可用空间限制，否则比例与边界会来回拉扯*/
	minH = Math.min(minH, Math.max(1, Math.floor(maxW / ratio)));
	minW = Math.min(minW, Math.max(1, Math.floor(maxH * ratio)));
	for (let guard = 0; guard < 20; guard++) {
		if (iH > maxH) {
			iH = maxH;
			iW = Math.round(iH * ratio);
			if (iW > maxW) {
				iH = Math.max(1, Math.floor(maxW / ratio));
				iW = Math.round(iH * ratio);
			}
		} else if (iW > maxW) {
			iW = maxW;
			/*用 floor 保证回算后的宽度不会又超过 MaxW, 同时保持整数比例*/
			iH = Math.max(1, Math.floor(iW / ratio));
			iW = Math.round(iH * ratio);
		} else if (iH < minH) {
			iH = minH;
			iW = Math.round(iH * ratio);
		} else if (iW < minW) {
			iW = minW;
			iH = Math.round(iW / ratio);
		} else {
			state.width = iW;
			state.height = iH;
			return;
		}
	}
	/*比例和最小/最大尺寸互相冲突时，最后再做一次独立边界限制*/
	state.width = clampRange(iW, minW, maxW);
	state.height = clampRange(iH, minH, maxH);
}

/*按本次拉伸的锚点与图片边界计算截框位置, 位置有变化时才写 DOM, 双轴变化合并成一次写入*/
function applyCropResizePosition(instance, state, width, height) {
	const oldLeft = instance.formLeft;
	const oldTop = instance.formTop;
	let left = oldLeft;
	let top = oldTop;
	if (state.strLL === "LL") left = Math.round(state.startLeft + state.startW - width);
	else if (state.strLL === "ML") left = state.startLeft + (state.startW - width) / 2;
	if (state.strTT === "TT") top = Math.round(state.startTop + state.startH - height);
	else if (state.strTT === "MT") top = state.startTop + (state.startH - height) / 2;
	/*拉伸过程中位置可能被顶出图片，统一夹回图片范围*/
	left = clampRange(left, 0, instance.relatW - width);
	top = clampRange(top, 0, instance.relatH - height);
	const leftChanged = left !== oldLeft;
	const topChanged = top !== oldTop;
	if (!leftChanged && !topChanged) return;
	instance.formLeft = left;
	instance.formTop = top;
	const parent = state.formParent;
	if (leftChanged && topChanged) state.html5.setLT(parent, left + "px", top + "px");
	else if (leftChanged) state.html5.setL(parent, left + "px");
	else state.html5.setT(parent, top + "px");
}

/*拉伸拖动逐帧处理：原 DomMove 内闭包，按显式 state 传参提升为共享函数*/
function applyCropResizeDrag(state, eve) {
	const this_ = state.this_;
	if (this_.pinchActive) return false;
	const point = state.point;
	const rawW = state.pnw * (point(eve, "clientX") - state.disX);
	const rawH = state.pnh * (point(eve, "clientY") - state.disY);
	computeCropResizeSize(this_, state, rawW, rawH);
	/*computeCropResizeSize 已在可用空间 maxW/maxH 内收口，直接复用本帧尺寸*/
	const width = state.width;
	const height = state.height;
	applyCropResizePosition(this_, state, width, height);
	/*位置已被拉伸修改，同步记录，避免下次缩放跳回旧位置*/
	syncSaveOffset(this_);
	this_._cropRestore = false;
	setCropFrameSize(this_, width, height, false);
	setFormSize(this_, this_.formW, this_.formH);
	this_.MovePhoto(true, 0, 0);
	return false;
}

/*移动组件拖动逐帧处理：原 DomMove 内闭包，按显式 state 传参提升为共享函数*/
function applyMoveDivDrag(state, eve) {
	const this_ = state.this_;
	if (this_.pinchActive) return false;
	const point = state.point;
	const iL = clampRange(point(eve, "clientX") - state.disX, 0, state.maxL);
	const iT = clampRange(point(eve, "clientY") - state.disY, 0, state.maxT);
	state.html5.setLT(state.argform, iL + "px", iT + "px");
	const moveFun = state.MoveFun;
	if (state.MoveCtx) moveFun(state.MoveCtx, iL, iT);
	else moveFun(iL, iT);
	return false;
}

/*移除已绑定的拖动结束监听并释放页面手势锁；旧手势残留与正常结束共用*/
function detachDragEnd(this_, up) {
	const events = up._events;
	if (up._pageLocked) {
		up._pageLocked = false;
		unlockPageGesture();
	}
	this_.delEvent(document, events[2], up);
	this_.delEvent(window, events[2], up);
	this_.delEvent(window, "blur", up);
	if (events[0] === "touchstart") this_.delEvent(document, "touchcancel", up);
}

/*绑定拖动结束事件: document / window 双绑, 触摸同时锁页面手势*/
function bindDragEnd(this_) {
	const events = this_.eveMold;
	if (this_.DomUpEve) detachDragEnd(this_, this_.DomUpEve);
	const up = this_.DomUpEve = this_.DomUp();
	up._events = events;
	this_.addEvent(document, events[2], up);
	this_.addEvent(window, events[2], up);
	this_.addEvent(window, "blur", up);
	if (events[0] === "touchstart") {
		up._pageLocked = true;
		lockPageGesture();
		this_.addEvent(document, "touchcancel", up);
	}
}

/*登记本次拖动的移动处理器并绑定 document 移动监听*/
function attachDragMove(this_, move) {
	this_.DomMoveEve = move;
	this_.addEvent(document, move._events[1], move);
}

/*启动一次拖动：截框拉伸与移动组件共用取消旧移动、绑定结束监听和创建移动处理器的流程*/
function startDragMove(this_, apply, state) {
	cancelDragMove(this_);
	bindDragEnd(this_);
	return new DragMoveHandler(this_, apply, state);
}

/*取消进行中的拖动移动监听与待执行帧，供解绑、重启手势与销毁共用；
  keepListener=true 用于销毁前已统一解绑文档监听的情况，只取消帧不再重复 off*/
function cancelDragMove(this_, keepListener) {
	const move = this_.DomMoveEve;
	if (!move) return;
	/*取消合并到下一帧的残留移动，避免解绑后旧坐标仍写回 DOM*/
	move.cancel();
	if (keepListener !== true) this_.delEvent(document, move._events[1], move);
}

/*执行并清空实例上的一次性解绑回调(MoveDivEve / zoomEve), 避免重复解绑*/
function clearEveHandler(instance, field) {
	const handler = instance[field];
	if (!isFunction(handler)) return;
	handler.call(instance);
	instance[field] = false;
}

/*解绑拖动事件并解除触摸手势锁，结束后不再响应残留事件*/
function unbindDrag(this_) {
	const up = this_.DomUpEve;
	cancelDragMove(this_);
	if (up) detachDragEnd(this_, up);
	this_.DomMoveEve = false;
	this_.DomUpEve = false;
	this_.eveMold = false;
}

/*解绑截框/移动组件的拖拽与缩放监听并清掉手势光标，换图、重选、重置共用*/
function releaseCropDrag(this_) {
	applyInstanceCursor(this_.arg, "");
	unbindDrag(this_);
	if (this_.MoveDiv) {
		unbindDrag(this_.MoveDiv);
		this_.MoveDiv = false;
	}
	clearEveHandler(this_, "MoveDivEve");
	clearEveHandler(this_, "zoomEve");
}

/*事件监听器判定: 支持函数与带 handleEvent 的监听对象(class 处理器实例)*/
function isEventListener(handler) {
	return isFunction(handler) || !!(handler && isFunction(handler.handleEvent));
}

/*监听选项归一成捕获标记: on/off 与登记表清理三处共用同一套判断*/
function eventCapture(options) {
	return isBoolean(options) ? options : !!(options && options.capture);
}

/*触摸/手势事件名判断: isTouch:false 时统一跳过绑定，所有触摸相关事件都不执行*/
function isTouchEventName(type) {
	return type.indexOf("touch") === 0 || type.indexOf("gesture") === 0;
}

/*实例级 isTouch 开关判断: 各模式与内部拖动组件共用同一套跳过规则*/
function skipTouchEvents(arg) {
	return arg.isTouch === false;
}

/*PointerEvent 是否来自触摸: 全局触摸兜底与放大镜 pointer 监听共用同一判断*/
function isTouchPointerEvent(event) {
	return event.pointerType === "touch";
}

/*isTouch:false 的全局触摸兜底: 拦截触摸 pointerdown 派生的兼容鼠标事件，并阻止触摸补发的 click；
  鼠标 pointerdown 会重置标记，键盘/脚本触发的 click(detail=0)不受影响*/
class TouchGuardHandler {
	constructor() {
		this._suppressClick = false;
	}
	handleEvent(event) {
		if (event.type === "click") {
			const suppressClick = this._suppressClick;
			this._suppressClick = false;
			const touchClick = isTouchPointerEvent(event) ||
				!!(event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents) ||
				(suppressClick && event.detail !== 0);
			if (!touchClick) return;
			preventDefaultEvent(event);
			event.stopPropagation();
			return;
		}
		this._suppressClick = isTouchPointerEvent(event);
		if (this._suppressClick) preventDefaultEvent(event);
	}
}

/*无 PointerEvent 旧浏览器兜底：被动监听触摸时间戳，首次触摸后才懒绑鼠标捕获拦截，不阻止页面滚动*/
const LEGACY_TOUCH_SUPPRESS_MS = 700;
function createLegacyTouchGuard(widget, records) {
	let suppressUntil = 0, mouseBound = false;
	function handleEvent(event) {
		const type = event.type;
		if (type === "touchstart") {
			suppressUntil = Infinity;
			if (!mouseBound) {
				mouseBound = true;
				on(widget, { mousedown: handleEvent, mousemove: handleEvent, click: handleEvent }, { capture: true }, undefined, records);
			}
			return;
		}
		if (!suppressUntil) return;
		if (type === "touchend" || type === "touchcancel") {
			if (!event.touches.length) suppressUntil = Date.now() + LEGACY_TOUCH_SUPPRESS_MS;
			return;
		}
		if (Date.now() < suppressUntil) {
			preventDefaultEvent(event);
			event.stopPropagation();
		} else suppressUntil = 0;
	}
	on(widget, { touchstart: handleEvent, touchend: handleEvent, touchcancel: handleEvent }, { capture: true, passive: true }, undefined, records);
}

/*DOM 事件工具: 支持单事件与事件映射, 统一走 addEventListener/removeEventListener:
  on(target, "click", handler, options)
  on(target, { click: handler, change: [handler, options] }, options)
  off(target, "click", handler, options)
  off(target, { click: handler, change: [handler, options] }, options)
  records 为实例监听登记表：传入时统一记录/清理，避免 addEvent/delEvent 再重复遍历事件映射。
  触摸事件未显式传 options 时默认 passive:false, 避免 iOS 拖动页面跟着滚动*/
function on(target, type, handler, options, records, skipTouch) {
	if (!target || !isFunction(target.addEventListener)) return false;
	if (isObject(type)) {
		const baseOptions = handler;
		const keys = Object.keys(type);
		let bound = false;
		for (let i = 0; i < keys.length; i++) {
			const event = keys[i], value = type[event];
			if (isEventListener(value)) {
				bound = on(target, event, value, baseOptions, records, skipTouch) || bound;
			} else if (isArray(value) && isEventListener(value[0])) {
				bound = on(target, event, value[0], value.length > 1 ? value[1] : baseOptions, records, skipTouch) || bound;
			}
		}
		return bound;
	}
	if (skipTouch && isTouchEventName(type)) return false;
	if (!isEventListener(handler)) return false;
	if (options !== undefined) {
		try {
			target.addEventListener(type, handler, options);
		} catch (e) {
			if (!isObject(options)) return false;
			target.addEventListener(type, handler, !!options.capture);
		}
	} else if (type === "touchstart" || type === "touchmove") {
		try {
			target.addEventListener(type, handler, { passive: false });
		} catch (e) {
			target.addEventListener(type, handler, false);
		}
	} else {
		target.addEventListener(type, handler, false);
	}
	if (records) records.push({ obj: target, type: type, fun: handler, options: options });
	return true;
}

function off(target, type, handler, options, records) {
	if (isObject(type)) {
		const baseOptions = handler;
		const keys = Object.keys(type);
		for (let i = 0; i < keys.length; i++) {
			const event = keys[i], value = type[event];
			if (isEventListener(value)) off(target, event, value, baseOptions, records);
			else if (isArray(value) && isEventListener(value[0])) off(target, event, value[0], value.length > 1 ? value[1] : baseOptions, records);
		}
		return;
	}
	if (!isEventListener(handler)) return;
	const capture = eventCapture(options);
	if (target && isFunction(target.removeEventListener)) {
		target.removeEventListener(type, handler, capture);
	}
	if (!records || !records.length) return;
	for (let i = records.length - 1; i >= 0; i--) {
		const rec = records[i];
		if (rec.obj === target && rec.type === type && rec.fun === handler && eventCapture(rec.options) === capture) {
			records.splice(i, 1);
		}
	}
}

/*一次性 load / error 双监听处理器：对象监听替代每次新建两个闭包，触发后自动解绑*/
class LoadErrorHandler {
	constructor(obj, onLoad, onError) {
		this._obj = obj;
		this._onLoad = onLoad;
		this._onError = onError;
		this._done = false;
	}
	handleEvent(event) {
		if (this._done) return;
		this._done = true;
		const obj = this._obj;
		off(obj, "load", this);
		off(obj, "error", this);
		if (event && event.type === "error") this._onError.call(obj, obj, event);
		else this._onLoad.call(obj, obj, event);
	}
}
/*一次性 load / error 双监听：任一事件触发后自动解绑两个监听，临时对象与回调不长期相互持有*/
function bindLoadError(obj, onLoad, onError) {
	if (!obj || !isFunction(obj.addEventListener)) return;
	const handler = new LoadErrorHandler(obj, onLoad, onError);
	on(obj, "load", handler);
	on(obj, "error", handler);
}

/*拖拽按下公共前导：阻止默认行为、过滤双指/空触点、记录事件模式与起点坐标。
  返回 null 表示本次按下应忽略; active=false 表示非左键需走结束流程*/
function dragGestureStart(this_, event) {
	/*保存期间不启动裁剪拖动，不拦截默认行为，页面仍可正常滚动*/
	if (this_._saving) return null;
	const point = pointerPoint(event);
	preventDefaultEvent(event);
	/*双指手势交给 bindPinch, 异常空触点直接忽略*/
	if (point.mold.touch && event.touches.length !== 1) return null;
	this_.eveMold = point.mold.events;
	return {
		clientX: point.clientX,
		clientY: point.clientY,
		active: point.mold.touch || event.button < 2
	};
}

/*拖拽结束处理器: 先补最后一帧, 再执行可选清理, 最后解绑; document/window 双绑只生效一次。
  done 状态与实例每次拖动独立, 不能提升为模块级函数, 按 D3 用 class 承载; DOM 监听直接注册该对象(handleEvent)*/
function afterCropDragEnd(this_) {
	const arg = this_.arg;
	if (!arg) return;
	try {
		if (isFunction(arg.UpFun)) arg.UpFun();
	} finally {
		if (this_.arg) this_.DelPointerShape();
	}
}

class DragEndHandler {
	constructor(this_, afterFlush = noop) {
		this._this = this_;
		this._afterFlush = afterFlush;
		this._done = false;
		this._pageLocked = false;
		/*记录绑定时使用的事件数组，清理一律用记录值*/
		this._events = null;
	}
	handleEvent() {
		return this.finish();
	}
	finish() {
		if (this._done) return false;
		this._done = true;
		const this_ = this._this;
		/*先把合并到下一帧、还没执行的最后一次移动补上，避免松手停在上一帧；
		  回调异常或回调内销毁实例时也必须解绑本次拖动，不能把监听与触摸锁留在页面上*/
		try {
			if (this_.DomMoveEve) this_.DomMoveEve.flush();
			this._afterFlush(this_);
		} finally {
			unbindDrag(this_);
		}
		return false;
	}
}

/*结束本次拖动：已登记 DomUpEve 时直接复用它，避免重复创建处理器*/
function finishDrag(this_) {
	const handler = this_.DomUpEve;
	if (handler) return handler.finish();
	if (this_.DomMoveEve) this_.DomMoveEve.flush();
	unbindDrag(this_);
	return false;
}

/*区间夹紧统一入口：上限优先，与各处原有夹紧身序一致*/
function clampRange(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

/*八向拉伸手柄配置: queryDom.to 按键自动生成; 新增方向还需同步 buildWidgetHTML 中的手柄节点。
  pnw/pnh 坐标方向; ll/tt 锚点模式(NO 固定、LL/TT 对边锚定、ML/MT 中心锚定);
  maxW/maxH 可用空间算法; axis 比例模式主驱动边(W/H 固定, auto 四角按横纵位移较大方向驱动);
  free 自由模式可动方向; cursor 指针样式*/
const RESIZE_HANDLES = {
	BottomRight: { pnw: 1, pnh: 1, ll: "NO", tt: "NO", maxW: "right", maxH: "bottom", axis: "auto", free: "WH", cursor: "nw-resize" },
	TopRight: { pnw: 1, pnh: -1, ll: "NO", tt: "TT", maxW: "right", maxH: "top", axis: "auto", free: "WH", cursor: "ne-resize" },
	Bottomleft: { pnw: -1, pnh: 1, ll: "LL", tt: "NO", maxW: "left", maxH: "bottom", axis: "auto", free: "WH", cursor: "ne-resize" },
	Topleft: { pnw: -1, pnh: -1, ll: "LL", tt: "TT", maxW: "left", maxH: "top", axis: "auto", free: "WH", cursor: "nw-resize" },
	Topmiddle: { pnw: 1, pnh: -1, ll: "ML", tt: "TT", maxW: "centerW", maxH: "top", axis: "H", free: "H", cursor: "n-resize" },
	leftmiddle: { pnw: -1, pnh: -1, ll: "LL", tt: "MT", maxW: "left", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Rightmiddle: { pnw: 1, pnh: 1, ll: "NO", tt: "MT", maxW: "right", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Bottommiddle: { pnw: 1, pnh: 1, ll: "ML", tt: "NO", maxW: "centerW", maxH: "bottom", axis: "H", free: "H", cursor: "n-resize" }
};
const RESIZE_HANDLE_KEYS = Object.keys(RESIZE_HANDLES);

/*按锚点模式计算该方向可用空间：边距 / 对边距离 / 中心对称扩展*/
function resizeMaxSpace(mode, left, top, w, h, relatW, relatH) {
	switch (mode) {
		case "right": return relatW - left;
		case "left": return left + w;
		case "centerW": return Math.min(left, relatW - left - w) * 2 + w;
		case "bottom": return relatH - top;
		case "top": return top + h;
		case "centerH": return Math.min(top, relatH - top - h) * 2 + h;
	}
}

function shearClone(source) {
	const target = {};
	const keys = Object.keys(source);
	for (let i = 0; i < keys.length; i++) {
		target[keys[i]] = source[keys[i]];
	}
	return target;
}

/*数值解析: Symbol 等无法隐式转成字符串的输入统一回退 NaN, 避免 parseFloat 抛异常*/
function safeParseFloat(value) {
	if (isSymbol(value)) return NaN;
	return parseFloat(value);
}

/*宽松有限数字入口：配置数值、CSS 长度等脏值统一复用；非法/NaN/Infinity 返回 false*/
function parseFiniteNumber(value) {
	const number = safeParseFloat(value);
	return isFiniteNumber(number) ? number : false;
}

/*相册项地址: 字符串直接用, 对象取 src / url; 只去首尾空白, 不拼任何前缀*/
function albumAddress(item, key) {
	return trimText(isString(item) ? item : item && item[key]);
}

/*创建离屏 canvas 并一次设好尺寸：宽高必须在取上下文前赋值，避免画布被重置*/
function createCanvas(width, height) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}
/*读取图片像素尺寸: naturalWidth 优先, 非法/非正数归 0 并取整; 返回 [宽, 高]*/
function imagePixelSize(image) {
	const width = image && (image.naturalWidth || image.width);
	const height = image && (image.naturalHeight || image.height);
	return [
		Math.round(positiveNumberOr(width, 0)),
		Math.round(positiveNumberOr(height, 0))
	];
}

/*HTML 属性转义表：模块级复用，避免每次替换都新建映射对象*/
const HTML_ESCAPE_MAP = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;"
};
function escapeHtmlChar(ch) {
	return HTML_ESCAPE_MAP[ch];
}
/*转义写入 HTML 属性的配置值，避免相册地址里的引号破坏结构或注入标签*/
function escapeAttribute(value) {
	return toDisplayText(value).replace(RE_HTML_ESCAPE, escapeHtmlChar);
}

/*错误明细里的地址: data URL 可能非常长, 只保留前缀, 避免错误对象占用大量内存*/
function errorUrlText(url) {
	const text = String(url || "");
	return RE_DATA_MIME.test(text) && text.length > 96 ? text.slice(0, 96) + "..." : text;
}

/*HEIC / HEIF 判断: 优先看 MIME, 部分浏览器会给空类型或 application/octet-stream, 需要同时看扩展名*/
function isHeicType(type) {
	return RE_HEIC_MIME.test(normalizeMimeType(type));
}

function isHeicName(name) {
	return RE_HEIC_EXT.test(String(name || ""));
}

const MIME_TO_EXT = (function() {
	const map = Object.create(null);
	Object.keys(EXT_TO_MIME).forEach(function(ext) {
		const mime = EXT_TO_MIME[ext];
		if (!map[mime]) map[mime] = ext === "jpg" ? "jpeg" : ext;
	});
	/*与历史输出保持一致的别名*/
	map["image/jpg"] = "jpeg";
	map["image/avif-sequence"] = "avif";
	map["image/avifs"] = "avif";
	map["image/x-avif"] = "avif";
	map["image/x-jxl"] = "jxl";
	map["image/x-ms-bmp"] = "bmp";
	map["image/x-bmp"] = "bmp";
	map["image/heic-sequence"] = "heic";
	map["image/heif-sequence"] = "heif";
	return map;
})();

/*图片 MIME 别名归一: describeFile 与透明度判断共用同一份别名表, 避免多处维护*/
function canonicalImageMime(type) {
	const mime = normalizeMimeType(type);
	const ext = MIME_TO_EXT[mime];
	return ext ? EXT_TO_MIME[ext] : mime;
}

/*根据扩展名推断 MIME; 部分浏览器对 AVIF / JXL 等格式会返回空类型或 octet-stream*/
function getImageTypeByName(name) {
	const match = String(name || "").toLowerCase().match(RE_EXT),
		ext = match ? match[1] : "";
	return EXT_TO_MIME[ext] || "";
}

function getImageExtension(name) {
	const match = urlWithoutSuffix(name).toLowerCase().match(RE_EXT);
	return match ? match[1] : "";
}

function getExtensionByType(type) {
	const mime = normalizeMimeType(type);
	/*未知 image/* 子类型按主扩展名兜底，如 image/svg+xml -> svg*/
	return MIME_TO_EXT[mime] || (mime.indexOf("image/") === 0 ? mime.slice(6).split("+")[0] : "");
}

/*配置字符串 / 数组转列表；其它类型无效*/
function imageTypeList(value) {
	if (isString(value)) return value.split(",");
	if (isArray(value)) return value;
	return null;
}

/*解析单个类型项：返回展开别名后的扩展名数组，通配符返回 "*"，空项返回 null*/
function parseImageTypeItem(value) {
	let item = normalizeMimeType(toDisplayText(value)).replace(RE_LEADING_DOT, "");
	if (!item) return null;
	if (item === "*" || item === "image/*") return "*";
	if (item.indexOf("image/") === 0) {
		item = getExtensionByType(item);
		if (!item) return null;
	}
	const canonical = IMAGE_TYPE_CANONICAL[item];
	if (canonical) return IMAGE_TYPE_ALIASES[canonical].slice();
	return [item];
}

/*把 imageTypes 配置解析成类型项分组; false / 空值 / 无法解析返回 null, 通配符保留 "*"*/
function parseImageTypeGroups(value) {
	let list;
	let group;
	let i;
	const groups = [];
	list = imageTypeList(value);
	if (!list) return null;
	for (i = 0; i < list.length; i++) {
		group = parseImageTypeItem(list[i]);
		if (group) groups.push(group);
	}
	return groups.length ? groups : null;
}

/*把 imageTypes 配置统一成小写扩展名数组; false / 空值 / * 表示全部支持*/
function normalizeImageTypes(value) {
	const groups = parseImageTypeGroups(value);
	let group;
	let i;
	let j;
	const unique = [];
	const seen = Object.create(null);
	if (!groups) return false;
	for (i = 0; i < groups.length; i++) {
		group = groups[i];
		if (group === "*") return false;
		for (j = 0; j < group.length; j++) {
			if (!seen[group[j]]) {
				seen[group[j]] = true;
				unique.push(group[j]);
			}
		}
	}
	return unique;
}

/*排除配置里是否含通配符：排除 "*" 表示排除全部类型，不能按 normalizeImageTypes 的“全部允许”处理*/
function hasImageTypeWildcard(value) {
	const groups = parseImageTypeGroups(value);
	return !!groups && groups.indexOf("*") >= 0;
}

/*从允许列表中移除排除类型，返回新数组；空数组表示所有类型都被排除*/
function subtractImageTypes(allowed, exclude) {
	const result = [];
	let i;
	for (i = 0; i < allowed.length; i++) {
		if (!exclude.includes(allowed[i])) result.push(allowed[i]);
	}
	return result;
}

/*输出尺寸上限数组: 每项表示一张图的宽和高上限, 0 表示该张不限制; 数组长度就是输出数量。
  init 已校验 saveImgDimension 非空，这里只做数值归一化，不再准备默认值*/
function normalizeSaveImgDimension(value) {
	let list;
	const result = [];
	let i;
	if (isNumber(value)) return [Math.round(positiveNumberOr(value, 0))];
	list = isString(value) ? value.split(",") : value;
	for (i = 0; i < list.length; i++) {
		result.push(Math.round(positiveNumberOr(list[i], 0)));
	}
	return result;
}

/*按 saveImgDimension 顺序计算每档目标尺寸；每档独立计算，不受顺序影响*/
function planSaveImgDimension(baseW, baseH, limits, pair) {
	const plan = [];
	let i;
	let limit;
	let size;
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		size = getOutputSize(baseW, baseH, limit, pair);
		plan.push({
			width: size.width,
			height: size.height,
			limit: limit
		});
	}
	return plan;
}

/*按上限算单档输出宽高：只缩不放，比例对推导；和 CtxDrawImage 内部计算保持一致*/
function getOutputSize(baseW, baseH, limit, pair) {
	const size = fitSizeFromBase(baseW, baseH, pair, limit);
	return {
		width: size[0],
		height: size[1]
	};
}

/*释放画布位图，避免大图长期占用内存*/
function releaseCanvas(canvas) {
	if (canvas) canvas.width = canvas.height = 0;
}

/*raw RGBA 写入新建 canvas: 优先零拷贝包装 ImageData, 不支持时退回 createImageData 拷贝; 失败自动释放画布*/
function rawToCanvas(raw) {
	const width = raw.width;
	const height = raw.height;
	const canvas = createCanvas(width, height);
	try {
		const ctx = canvas.getContext("2d");
		let imageData;
		try {
			imageData = new ImageData(raw.data, width, height);
		} catch (error) {
			imageData = ctx.createImageData(width, height);
			imageData.data.set(raw.data);
		}
		ctx.putImageData(imageData, 0, 0);
	} catch (error) {
		releaseCanvas(canvas);
		throw error;
	}
	return canvas;
}

/*取最大实际输出上限; 0 表示不限制, 按原生尺寸处理*/
function maxOutputLimit(limits) {
	let i, limit, max = 0;
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		if (limit <= 0) return 0;
		if (limit > max) max = limit;
	}
	return max;
}

/*取基准档上限: native = 原生尺寸; 其余值统一按最大实际输出档*/
function getBaseLimit(arg, limits) {
	return arg && arg.baseTier === "native" ? 0 : maxOutputLimit(limits);
}

/*输出尺寸的复用键*/
function outputKey(width, height) {
	return `${width}x${height}`;
}

/*保存地址解析: 外部调用可传 uploadUrl 临时覆盖 init 配置; localSave 模式不需要地址*/
function resolveSaveUrl(arg, uploadUrl) {
	const url = trimText(uploadUrl);
	return url || arg.uploadUrl;
}

/*按 saveImgDimension 顺序生成唯一档位与展开索引：相同目标宽高只保留一份*/
function planUniqueTiers(baseW, baseH, limits, pair) {
	const plan = planSaveImgDimension(baseW, baseH, limits, pair);
	const tiers = [];
	const tierIndexByKey = Object.create(null);
	const tierPlan = [];
	let i;
	let target;
	let key;
	let index;
	for (i = 0; i < plan.length; i++) {
		target = plan[i];
		key = outputKey(target.width, target.height);
		index = tierIndexByKey[key];
		if (index === undefined) {
			index = tiers.length;
			tierIndexByKey[key] = index;
			tiers.push(target);
		}
		tierPlan.push(index);
	}
	return { tiers: tiers, tierPlan: tierPlan };
}

/*档位输出统一结构: expandTierOutputs 依赖 blob / width / height / reused 四个字段*/
function createTierOutput(blob, width, height) {
	return {
		blob: blob,
		width: width,
		height: height,
		reused: false
	};
}

/*把唯一档位结果按原始档位顺序展开：重复档位复用同一 Blob 并标记 reused*/
function expandTierOutputs(tierPlan, uniqueOutputs) {
	const seen = new Array(uniqueOutputs.length);
	const outputs = [];
	let i;
	let index;
	let item;
	for (i = 0; i < tierPlan.length; i++) {
		index = tierPlan[i];
		item = uniqueOutputs[index];
		if (seen[index]) {
			outputs.push({
				blob: item.blob,
				width: item.width,
				height: item.height,
				reused: true
			});
			continue;
		}
		seen[index] = true;
		outputs.push(item);
	}
	return outputs;
}

/*按 saveImgDimension 顺序执行：目标尺寸相同才复用，和顺序无关；产出尺寸须与目标一致*/
function runOutputLimits(limits, baseW, baseH, pair, produce, done) {
	const tierInfo = planUniqueTiers(baseW, baseH, limits, pair);
	const uniqueOutputs = [];
	let index = 0;

	function step() {
		if (index >= tierInfo.tiers.length) {
			done(expandTierOutputs(tierInfo.tierPlan, uniqueOutputs));
			return;
		}
		produce(tierInfo.tiers[index], function(output) {
			uniqueOutputs.push(output);
			index++;
			step();
		});
	}

	step();
}

/*支持透明通道的图片格式：这些输出不能铺白底，否则 alpha 会被抹掉*/
const ALPHA_IMAGE_TYPES = {
	"image/png": true,
	"image/apng": true,
	"image/webp": true,
	"image/gif": true,
	"image/avif": true,
	"image/jxl": true,
	"image/heic": true,
	"image/heif": true,
	/*32 位 BMP 可带 alpha; 浏览器不支持编码时会回退成 PNG*/
	"image/bmp": true
};

/*输出格式是否支持透明通道: 先按共享 MIME 别名归一, 支持 alpha 的格式保留透明, 其余(如 JPEG)必须铺白压平*/
function outputKeepsAlpha(type) {
	return ALPHA_IMAGE_TYPES[canonicalImageMime(type)] === true;
}

/*不支持 alpha 的输出统一用白底压平；底色和绘制方式只在这里维护*/
const OPAQUE_FILL = "#FFFFFF";

function fillOpaqueBackground(ctx, width, height, keepAlpha) {
	if (keepAlpha) return;
	ctx.fillStyle = OPAQUE_FILL;
	ctx.fillRect(0, 0, width, height);
}

/*当前实例的输出是否需要保留透明，调用方不再直接依赖 ImagesType 字段*/
function outputAlphaEnabled(html5) {
	return !!(html5 && outputKeepsAlpha(html5.ImagesType));
}

/*保存流程复用的常量与轻量工具：旋转映射、提交字段黑名单、尺寸兜底与 Blob 判断*/
const SEND_ROTATION_MAP = Object.assign(Object.create(null), {
	1: 270,
	2: 180,
	3: 90,
	90: 270,
	180: 180,
	270: 90
});
const BUILTIN_SUBMIT_FIELDS = Object.assign(Object.create(null), {
	shearphotoiw: true,
	shearphotoih: true,
	shearphotofw: true,
	shearphotofh: true,
	shearphotop: true,
	upImg: true
});

function isBlobOrFile(value) {
	const type = objectToString.call(value);
	return type === "[object Blob]" || type === "[object File]";
}

/*saveImgType 归一化: 全局只认 "jpg"/"png"/"auto"("jpeg" 等同 jpg), 对象按源格式映射;
  非法值返回 false, 由 init 回退 defaults.saveImgType, 不再在这里重复写默认值*/
function normalizeSaveImgType(value) {
	const map = Object.create(null);
	let keys;
	let has = false;
	let i;
	let sourceKey;
	let target;
	if (isString(value)) return normalizeSaveImgTarget(value);
	if (!isPlainObject(value)) return false;
	keys = Object.keys(value);
	for (i = 0; i < keys.length; i++) {
		sourceKey = saveImgSourceKey(keys[i]);
		if (!sourceKey) continue;
		target = normalizeSaveImgTarget(value[keys[i]]);
		if (!target) continue;
		map[sourceKey] = target;
		has = true;
	}
	return has ? map : false;
}

/*保存目标合法值与输出 MIME 共用一张无原型表*/
const SAVE_TARGET_MIME = Object.assign(Object.create(null), {
	jpg: "image/jpeg",
	png: "image/png"
});

/*saveImgType 的目标值: 只认 jpg / png / auto, "jpeg" 等同 jpg*/
function normalizeSaveImgTarget(value) {
	let text = normalizeLowerText(value);
	if (text === "jpeg") text = "jpg";
	return text === "auto" || SAVE_TARGET_MIME[text] ? text : false;
}

/*saveImgType 的源格式键: mime 或扩展名统一成小写扩展名, jpeg / jpe / jfif 归一成 jpg, heif 系列归一成 heic, avifs 归一成 avif*/
function saveImgSourceKey(source) {
	const text = normalizeMimeType(source);
	const ext = text.indexOf("image/") === 0 ? getExtensionByType(text) : text.replace(RE_LEADING_DOT, "");
	return IMAGE_TYPE_CANONICAL[ext] || ext;
}

/*按 saveImgType 计算强制输出格式: 返回 "jpg" / "png", false 表示跟随源格式;
  对象里的 "*" 匹配未列出的源格式，精确键与显式 "auto" 优先*/
function resolveForcedSaveType(arg, sourceType) {
	const rule = arg && arg.saveImgType;
	let key;
	let target;
	if (!rule || rule === "auto") return false;
	if (isString(rule)) return SAVE_TARGET_MIME[rule] ? rule : false;
	key = saveImgSourceKey(sourceType);
	target = key && hasOwn.call(rule, key) ? rule[key] : rule["*"];
	return SAVE_TARGET_MIME[target] ? target : false;
}

/*强制格式对应的输出 MIME; 未强制时原样返回兜底 MIME*/
function saveImgMime(forced, fallback) {
	return SAVE_TARGET_MIME[forced] || fallback;
}

/*auto 模式下按源格式决定默认输出: PNG / APNG 保持 PNG 透明, WebP / GIF 保持自身, 其余转 JPEG*/
function defaultSaveMime(sourceType) {
	const type = normalizeMimeType(sourceType);
	if (type === "image/png" || type === "image/apng") return "image/png";
	if (type === "image/webp" || type === "image/gif") return type;
	return "image/jpeg";
}

/*切断当前 GIF 动画源: 统一走 releaseGifSource(含 blob: 地址撤销与 BOLBID 清理); freeze 为 true 时标记加载后冻结第一帧*/
function detachGifAnimation(instance, freeze) {
	releaseGifSource(instance);
	if (freeze) instance._freezeGifFirstFrame = true;
}

/*强制静态 GIF 冻结首帧: 直接 canvas.toBlob 产出静态 PNG Blob, 避免 base64 常驻;
  跨域污染(toBlob 抛错/返回 null)回退原地址; 无 canvas.toBlob 的老浏览器走 dataURL 兜底。*/
function freezeGifFirstFrameBlob(image, fallbackUrl) {
	return new Promise(function(resolve) {
		let canvas = null;
		try {
			const size = imagePixelSize(image);
			canvas = createCanvas(Math.max(1, size[0]), Math.max(1, size[1]));
			canvas.getContext("2d").drawImage(image, 0, 0);
		} catch (error) {
			if (canvas) releaseCanvas(canvas);
			resolve({ blob: false, url: fallbackUrl });
			return;
		}
		if (isFunction(canvas.toBlob)) {
			let settled = false;
			try {
				canvas.toBlob(function(blob) {
					if (settled) return;
					settled = true;
					releaseCanvas(canvas);
					resolve(blob ? { blob: blob, url: "" } : { blob: false, url: fallbackUrl });
				}, "image/png");
				return;
			} catch (error) {
				/*toBlob 同步抛错按失败处理，与返回 null 一样走原地址兜底*/
				if (!settled) {
					settled = true;
					releaseCanvas(canvas);
					resolve({ blob: false, url: fallbackUrl });
				}
				return;
			}
		}
		/*无 toBlob 老浏览器兜底*/
		let url = "";
		try { url = canvas.toDataURL("image/png"); } catch (error) { url = ""; }
		releaseCanvas(canvas);
		resolve({ blob: false, url: url || fallbackUrl });
	});
}

/*记录当前运行图三元组；每次新建数组，保留 finishSaveSuccess 的引用比较语义*/
function setRunImageUrl(instance, url) {
	instance.runImgUrl = [url, null, true];
}

/*强制静态 GIF 冻结结果落地: 直接拿静态 PNG Blob 建唯一 objectURL, 并同步原图/预览字段。
  frozen = { blob: Blob|false, url: string|false }；返回最终可加载地址，
  跨域污染(blob=false 且 url=原 GIF 地址)时回退原地址。*/
function applyFrozenGifFrame(instance, image, frozen) {
	const html5 = instance && instance.HTML5;
	const inputBlob = frozen && isBlobOrFile(frozen.blob) ? frozen.blob : false;
	const inputUrl = frozen && isString(frozen.url) ? frozen.url : (isString(frozen) ? frozen : false);
	if (!html5) return inputBlob || inputUrl || false;
	const URLFun = urlApiOf(html5);
	let blob = inputBlob;
	/*老浏览器 dataURL 兜底(现代浏览器 frozen.blob 直接存在, 不走 dataUrlToBlob)*/
	if (!blob && inputUrl && inputUrl.indexOf("data:image/") === 0) {
		try { blob = dataUrlToBlob(inputUrl, "image/png"); } catch (error) { blob = false; }
	}
	const frozenBlobUrl = blob ? createBlobUrl(URLFun, blob) : "";
	if (!frozenBlobUrl) {
		/*跨域污染回退原 URL(或转换/创建地址失败): 只同步预览包, 不创建 blob*/
		setPreviewPackage(html5, inputUrl || false, inputUrl || false);
		return inputUrl || false;
	}
	const oldSource = html5.originalSource;
	/* releaseOrigin 会清空 originalPackage/Width/Height，先取值再清理*/
	const originalPackage = html5.originalPackage;
	const imageSize = imagePixelSize(image);
	const originalWidth = imageSize[0] || html5.originalWidth;
	const originalHeight = imageSize[1] || html5.originalHeight;
	/*兜底：若旧 _gifUrl 仍指向另一个 blob: 地址，也一并撤销（正常 detachGifAnimation 已清空）*/
	const oldGifUrl = instance._gifUrl;
	if (oldGifUrl !== oldSource) revokeBlobUrl(URLFun, oldGifUrl);
	/*兜底：右侧预览原图模式为本地 GIF 缓存的地址也要随冻结结果清掉*/
	releaseGifOriginalUrl(instance, URLFun, oldSource, oldGifUrl);
	applyOriginDelivery(html5, createDelivery({
		url: frozenBlobUrl,
		objectUrl: true,
		package: originalPackage || blob,
		originalPackage: originalPackage || blob,
		width: originalWidth,
		height: originalHeight,
		previewBlob: blob,
		previewUrl: frozenBlobUrl
	}));
	/*运行态当前图地址同步为首帧静态 URL: 裁剪钩子与 SetProportional 复跑都不能再回到原动图*/
	setRunImageUrl(instance, frozenBlobUrl);
	/*交给 onload 在 enterEditStage 之后把 loader Image 切到这个静态 URL*/
	instance._frozenGifUrl = frozenBlobUrl;
	return frozenBlobUrl;
}

/*从源图/源帧裁出基准档画布; limit = 0 表示原生尺寸*/
function cropBaseCanvas(html5, instance, send, source, sourceW, sourceH, keepAlpha, limit) {
	const canvas = document.createElement("canvas");
	try {
		html5.CtxDrawImage(canvas.getContext("2d"), shearClone(send), canvas, instance, source, !!keepAlpha, limit || 0, sourceW, sourceH);
	} catch (error) {
		releaseCanvas(canvas);
		throw error;
	}
	return canvas;
}

/*把画布编码成 Blob: 底层统一走 canvasBlobCore, toBlob 返回空时保持 dataURL 兜底, 并回传宽高*/
function encodeCanvasBlob(html5, instance, canvas, success, fail) {
	const width = canvas.width,
		height = canvas.height,
		type = html5.ImagesType;
	canvasBlobCore(canvas, type, instance.arg.saveImgQuality, true, function(blob) {
		success(blob, width, height);
	}, fail);
}

/*输出比例口径：比例对 {a, b} 的 a/b 即输出宽:高，全链路统一按比例对推导尺寸*/
const RATIO_PAIR_MAX_DENOMINATOR = 100;
const RATIO_PAIR_EPSILON = 1e-6;

/*最大公约数*/
function gcdInt(a, b) {
	a = Math.abs(Math.round(a));
	b = Math.abs(Math.round(b));
	while (b) {
		const t = a % b;
		a = b;
		b = t;
	}
	return a || 1;
}

/*比例对写入指定对象：未传入时新建，高频路径可复用对象*/
function writeRatioPair(out, a, b) {
	if (!out) return { a: a, b: b };
	out.a = a;
	out.b = b;
	return out;
}

/*配置比例转约分整数对：在分母上限内找误差不超过容差的最简分数，找不到则保留浮点比例*/
function ratioPairFromNumber(p, out) {
	for (let d = 1; d <= RATIO_PAIR_MAX_DENOMINATOR; d++) {
		const n = Math.round(p * d);
		if (n > 0 && Math.abs(p * d - n) <= RATIO_PAIR_EPSILON * d) {
			const g = gcdInt(n, d);
			return writeRatioPair(out, n / g, d / g);
		}
	}
	return writeRatioPair(out, p, 1);
}

/*规范比例对：配置了锁定比例取配置值，自由比例取截框整数外框约分；宽高无效时按 1:1*/
function resolveRatioPair(proportion, frameW, frameH, out) {
	const p = positiveNumberOr(proportion, 0);
	if (p > 0) return ratioPairFromNumber(p, out);
	frameW = Math.round(safeParseFloat(frameW) || 0);
	frameH = Math.round(safeParseFloat(frameH) || 0);
	if (hasValidSize(frameW, frameH)) {
		const g = gcdInt(frameW, frameH);
		return writeRatioPair(out, frameW / g, frameH / g);
	}
	return writeRatioPair(out, 1, 1);
}

/*从 sendArray 取比例对: 优先用采样写入的 RW/RH; 外部构造的 sendArray 按 P 或 IW:IH 推导*/
function ratioPairOf(send) {
	if (send.RW > 0 && send.RH > 0) return { a: send.RW, b: send.RH };
	return resolveRatioPair(send.P, send.IW, send.IH);
}

/*正数优先：非法或非正数回退到调用方给的有效值*/
function positiveNumberOr(value, fallback) {
	const number = parseFiniteNumber(value);
	return number !== false && number > 0 ? number : fallback;
}

/*按比例与最小边计算最小工作宽高: 宽高都不小于 min, 比例尽量保持*/
function minWorkingSize(ratio, min) {
	let w = min;
	let h = min;
	if (ratio > 0) {
		w = Math.round(min * ratio);
		if (w < min) {
			w = min;
			h = Math.round(w / ratio);
		}
	}
	return [w, h];
}

/*全链路唯一尺寸公式：长边只缩不放并取整一次，短边按比例对推导，方向以比例对为准*/
function fitSizeFromBase(baseW, baseH, pair, limit) {
	baseW = Math.max(1, positiveNumberOr(baseW, 1));
	baseH = Math.max(1, positiveNumberOr(baseH, 1));
	const wide = pair.a >= pair.b;
	const longPart = wide ? pair.a : pair.b;
	const shortPart = wide ? pair.b : pair.a;
	let longSide = Math.max(baseW, baseH);
	if (limit > 0 && longSide > limit) longSide = limit;
	longSide = Math.max(1, Math.round(longSide));
	const shortSide = Math.max(1, Math.round(longSide * shortPart / longPart));
	return wide ? [longSide, shortSide] : [shortSide, longSide];
}

/*是否双图模式：原图与压缩预览分离，保存时需把预览坐标映射到原图坐标*/
function hasSeparateOriginal(html5) {
	return !!(html5 && html5.separateOriginal && html5.originalSource &&
		hasValidSize(html5.originalWidth, html5.originalHeight));
}

/*读取当前截框/图片显示状态, 写入预览坐标系裁剪参数; CoordinateData 与 cropChange 共用同一份几何口径*/
function readCropSend(instance, send, pairOut, cropOut) {
	const arg = instance.arg;
	const proportion = arg.proportional[0];
	const formW = instance.formAllW;
	const formH = instance.formAllH;
	const mappedRotate = SEND_ROTATION_MAP[instance.rotate];
	const rotate = mappedRotate === undefined ? instance.rotate : mappedRotate;
	const pair = resolveRatioPair(proportion, formW, formH, pairOut);
	const img = arg.ImgMain;
	const form = arg.form;
	const quarter = isQuarterTurn(rotate);
	const baseW = instance.ImgOWidth;
	const baseH = instance.ImgOHeight;
	/*显示旋转后的整图坐标系宽高: 90/270 时交换; 裁剪坐标统一以该视觉坐标系为准*/
	const visualW = quarter ? baseH : baseW;
	const visualH = quarter ? baseW : baseH;
	let x;
	let y;
	let size;
	let screenLeft;
	let screenTop;
	let imgRect;
	let formRect;
	if (img && form && isFunction(img.getBoundingClientRect) && isFunction(form.getBoundingClientRect)) {
		imgRect = img.getBoundingClientRect();
		formRect = form.getBoundingClientRect();
	}
	/*所有旋转角度都用真实渲染矩形换算：旋转后的图片视觉框相对容器有半像素级偏移，
	  只靠 ImgDomL 算术会在 90/270 度产生 1px 以上裁剪偏差。
	  左右/上下边分别四舍五入后再相减得到输出宽高，保证四边与截框所见一致，
	  不按比例对二次推导短边导致右边/下边少裁 1px*/
	if (imgRect && imgRect.width > 0 && imgRect.height > 0 && formRect && formRect.width > 0 && formRect.height > 0) {
		const scaleX = visualW / imgRect.width;
		const scaleY = visualH / imgRect.height;
		screenLeft = formRect.left - imgRect.left;
		screenTop = formRect.top - imgRect.top;
		const left = screenLeft * scaleX;
		const top = screenTop * scaleY;
		const right = (formRect.right - imgRect.left) * scaleX;
		const bottom = (formRect.bottom - imgRect.top) * scaleY;
		x = Math.max(0, Math.min(visualW - 1, Math.round(left)));
		y = Math.max(0, Math.min(visualH - 1, Math.round(top)));
		size = [
			Math.max(1, Math.min(visualW, Math.round(right)) - x),
			Math.max(1, Math.min(visualH, Math.round(bottom)) - y)
		];
	} else {
		/*无布局环境兜底：按实例几何字段和老口径换算*/
		const scale = baseW / (quarter ? instance.ImgHeight : instance.ImgWidth);
		const longSide = Math.max(formW, formH) * scale;
		screenLeft = instance.formLeft - instance.ImgMainL;
		screenTop = instance.formTop - instance.ImgMainT;
		x = Math.round((Math.abs(instance.ImgDomL) - instance.cropBorder) * scale);
		y = Math.round((Math.abs(instance.ImgDomT) - instance.cropBorder) * scale);
		size = fitSizeFromBase(longSide, longSide, pair, 0);
	}
	if (cropOut) {
		cropOut.left = screenLeft;
		cropOut.top = screenTop;
	}
	send.R = rotate;
	send.X = x;
	send.Y = y;
	send.IW = size[0];
	send.IH = size[1];
	send.P = proportion;
	send.RW = pair.a;
	send.RH = pair.b;
	return send;
}

/*裁剪参数默认形状：对象池复用与临时输出共用同一字段顺序*/
function createCropSendState() {
	return { R: 0, X: 0, Y: 0, IW: 0, IH: 0, P: 0, RW: 1, RH: 1 };
}

/*写入旋转与比例字段, X/Y/IW/IH 由调用方按各自坐标系传入*/
function writeCropGeometry(out, send, x, y, width, height) {
	out.R = send.R;
	out.X = x;
	out.Y = y;
	out.IW = width;
	out.IH = height;
	out.P = send.P;
	out.RW = send.RW;
	out.RH = send.RH;
	return out;
}

/*把预览坐标系裁剪参数映射到原图坐标系; target 传入时复用对象。
  按旋转后的视觉横纵轴分别缩放，左右/上下边独立取整并限制在原图范围内，避免压缩预览比例取整产生累计偏差*/
function mapCropSend(send, previewWidth, previewHeight, baseWidth, baseHeight, target) {
	const quarter = isQuarterTurn(send.R);
	const visualPreviewW = quarter ? previewHeight : previewWidth;
	const visualPreviewH = quarter ? previewWidth : previewHeight;
	const visualBaseW = quarter ? baseHeight : baseWidth;
	const visualBaseH = quarter ? baseWidth : baseHeight;
	if (!hasValidSize(visualPreviewW, visualPreviewH) || !hasValidSize(visualBaseW, visualBaseH)) {
		return writeCropGeometry(target || createCropSendState(), send, send.X, send.Y, send.IW, send.IH);
	}
	const scaleX = visualBaseW / visualPreviewW;
	const scaleY = visualBaseH / visualPreviewH;
	let left = Math.round(send.X * scaleX);
	let right = Math.round((send.X + send.IW) * scaleX);
	let top = Math.round(send.Y * scaleY);
	let bottom = Math.round((send.Y + send.IH) * scaleY);
	left = clampRange(left, 0, visualBaseW - 1);
	right = clampRange(right, left + 1, visualBaseW);
	top = clampRange(top, 0, visualBaseH - 1);
	bottom = clampRange(bottom, top + 1, visualBaseH);
	return writeCropGeometry(target || createCropSendState(), send, left, top, right - left, bottom - top);
}

/*GIF 保存公共坐标映射: Worker 路径与主线程兜底共用同一份预览尺寸来源与映射顺序;
   每次返回新 cropSend, 调用方可按本次保存修改 IW/IH, 不能跨次共享*/
function gifSaveCrop(instance, send, sourceW, sourceH) {
	const previewW = instance.ImgOWidth || 0;
	const previewH = instance.ImgOHeight || 0;
	return {
		pair: ratioPairOf(send),
		cropSend: mapCropSend(send, previewW, previewH, sourceW, sourceH)
	};
}

/*按保存画布的旋转映射反推原图坐标系下的裁剪矩形，结果直接写入 image 参数对象*/
function writeCropRect(send, baseWidth, baseHeight, image) {
	const width = send.IW;
	const height = send.IH;
	let cropWidth;
	let cropHeight;
	let left;
	let top;
	if (send.R === 90) {
		left = baseWidth - send.Y - height;
		top = send.X;
		cropWidth = height;
		cropHeight = width;
	} else if (send.R === 180) {
		left = baseWidth - send.X - width;
		top = baseHeight - send.Y - height;
		cropWidth = width;
		cropHeight = height;
	} else if (send.R === 270) {
		left = send.Y;
		top = baseHeight - send.X - width;
		cropWidth = height;
		cropHeight = width;
	} else {
		left = send.X;
		top = send.Y;
		cropWidth = width;
		cropHeight = height;
	}
	cropWidth = clampRange(cropWidth, 1, baseWidth);
	cropHeight = clampRange(cropHeight, 1, baseHeight);
	image.cropWidth = cropWidth;
	image.cropHeight = cropHeight;
	image.cropX = clampRange(left, 0, baseWidth - cropWidth);
	image.cropY = clampRange(top, 0, baseHeight - cropHeight);
}

/*释放静态图的全部原图/预览对象地址与真身引用; 只处理静态图字段, GIF 的 BOLBID/_gifUrl 由 releaseGifSource 管*/
function releaseOrigin(html5) {
	if (!html5) return;
	const URLFun = html5.URL;
	/*当前显示的特效结果 URL: 只有 BOLBIDBlob 存在才说明 BOLBID 归特效管线管*/
	if (html5.BOLBIDBlob) releaseBlobUrl(html5);
	/*压缩预览 Blob 的 objectURL(双图模式常驻, 换图/销毁时必须撤销)*/
	if (html5.previewObjectUrl) revokeBlobUrl(URLFun, html5.previewObjectUrl);
	/*原图 objectURL*/
	if (html5.originalObjectUrl) revokeBlobUrl(URLFun, html5.originalSource);
	releasePendingDelivery(html5);
	html5.originalSource = false;
	html5.originalObjectUrl = false;
	html5.originalPackage = false;
	html5.originalWidth = 0;
	html5.originalHeight = 0;
	html5.previewBlob = false;
	html5.previewObjectUrl = false;
	html5.separateOriginal = false;
}

/*替换取图 Image：先中止上一张图仍在进行的加载/解码，再换成新图或 false；换图、重置、失败与销毁共用*/
function replaceLoaderImage(html5, nextImage) {
	const previous = html5.Images;
	if (previous && previous.src) previous.src = "";
	html5.Images = nextImage;
}

/*释放主图 Blob 地址与对应 Blob 引用：撤销后立刻清空，避免同一地址被重复撤销或长期占内存*/
function releaseBlobUrl(html5) {
	if (!html5) return;
	revokeBlobUrl(html5.URL, html5.BOLBID);
	html5.BOLBID = false;
	html5.BOLBIDBlob = false;
}

/*只有 blob: 前缀才是本插件创建的临时地址; http(s)/data 等原地址不撤销*/
function isBlobUrl(value) {
	return isString(value) && /^blob:/i.test(value);
}

/*统一创建 Blob 地址：能力缺失、抛错或返回空串都按失败返回空串，调用方据此走失败清理*/
function createBlobUrl(URLFun, blob) {
	if (!URLFun || !isFunction(URLFun.createObjectURL)) return "";
	try {
		const url = URLFun.createObjectURL(blob);
		return isString(url) ? url : "";
	} catch (error) {
		return "";
	}
}

/*仅撤销本插件创建的 blob: 地址; URL 能力缺失或地址无效时静默跳过*/
function revokeBlobUrl(URLFun, url) {
	if (!isBlobUrl(url) || !URLFun || !isFunction(URLFun.revokeObjectURL)) return false;
	try {
		URLFun.revokeObjectURL(url);
		return true;
	} catch (error) {
		return false;
	}
}

/*释放右侧预览原图模式缓存的本地 GIF 原图 objectURL; 与已撤销地址相同则跳过, 避免重复撤销*/
function releaseGifOriginalUrl(instance, URLFun, skipA, skipB) {
	const url = instance._gifOriginalObjectUrl;
	if (url && url !== skipA && url !== skipB) revokeBlobUrl(URLFun, url);
	instance._gifOriginalObjectUrl = false;
}

/*释放 GIF 原图、Blob 地址与特效缓存：主线程帧缓存和 Blob 地址一并清掉，避免停留到下次换图*/
function releaseGifSource(instance) {
	GifEngine.release(instance);
	/*Worker 存活时仅清它内部的 GIF 解码/编码/画布缓存，保留 Worker 与已加载依赖供后续复用*/
	shearphoto.effectWorker.clearGifCache();
	const html5 = instance.HTML5;
	const url = instance._gifUrl;
	const remote = instance._gifRemoteUrl;
	const remoteBlob = isBlobUrl(remote);
	revokeBlobUrl(html5.URL, url);
	/*dataURL GIF 转出的临时地址同样要撤销; http(s) 远端原地址不撤销*/
	if (remote !== url) revokeBlobUrl(html5.URL, remote);
	/*右侧预览原图模式按需创建的本地 GIF 原文件地址同样归这里统一撤销*/
	releaseGifOriginalUrl(instance, html5.URL, url, remote);
	if (html5.BOLBID === url || (remoteBlob && html5.BOLBID === remote)) html5.BOLBID = false;
	instance._gifSource = false;
	instance._gifUrl = false;
	instance._gifRemoteUrl = false;
	instance._gifOriginalWidth = 0;
	instance._gifOriginalHeight = 0;
	instance._gifPreviewPackage = false;
}

/*主图换 Blob 地址: 同一个 Blob 直接复用已有 BOLBID, 避免同图重新建 URL/重新解码; 换了 Blob 才撤销旧的*/
function setMainImageSource(html5, blob) {
	if (!html5) return false;
	if (html5.BOLBID && html5.BOLBIDBlob === blob) return html5.BOLBID;
	const url = createBlobUrl(html5.URL, blob);
	if (!url) return false;
	releaseBlobUrl(html5);
	html5.BOLBID = url;
	html5.BOLBIDBlob = blob;
	return url;
}

function isImageBitmap(value) {
	return typeof ImageBitmap !== "undefined" && value instanceof ImageBitmap;
}

/*释放 ImageBitmap: 非位图或没有 close 方法时静默跳过*/
function closeBitmap(bitmap) {
	if (bitmap && isFunction(bitmap.close)) bitmap.close();
}

/*base64 → 字节：原生 fromBase64 能力只探测一次，不存在或解析失败时回退 atob*/
const HAS_UINT8_FROM_BASE64 = typeof Uint8Array.fromBase64 === "function";
function decodeBase64Bytes(payload) {
	if (HAS_UINT8_FROM_BASE64) {
		let bytes;
		try {
			bytes = Uint8Array.fromBase64(payload);
		} catch (error) {
			bytes = false;
		}
		if (bytes !== false) return bytes;
	}
	const binary = atob(payload);
	const len = binary.length;
	const bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

/*仅在 canvas.toBlob 不可用时兜底: dataURL → 1 个 Blob(无额外字符串常驻)*/
function dataUrlToBlob(dataUrl, type) {
	const text = String(dataUrl || "");
	const comma = text.indexOf(",");
	let header = "";
	let body = text;
	if (comma >= 0) {
		header = text.slice(0, comma);
		body = text.slice(comma + 1);
	}
	const mime = RE_DATA_MIME.exec(header);
	const fallbackType = type || (mime && mime[1]) || "image/jpeg";
	if (header.indexOf(";base64") < 0) {
		return new Blob([decodeURIComponent(body)], { type: fallbackType });
	}
	return new Blob([decodeBase64Bytes(body)], { type: fallbackType });
}

/*dataURL 兜底转换: toDataURL 失败直接回到调用方失败出口*/
function canvasDataUrlBlob(canvas, type, quality, success, fail) {
	try {
		const dataUrl = canvas.toDataURL(type, quality);
		if (!isString(dataUrl) || dataUrl.indexOf("data:") !== 0 || dataUrl.length <= 5) {
			throw langError("error.effect.failed");
		}
		success(dataUrlToBlob(dataUrl, type));
	} catch (error) {
		fail(error);
	}
}

/*画布编码统一实现: 优先 toBlob; 不支持或同步异常时走 dataURL→Blob 兜底
  fallbackOnNull=true 时 toBlob 返回空也回退 dataURL, false 时保留 error.effect.failed 失败态*/
function canvasBlobCore(canvas, type, quality, fallbackOnNull, success, fail) {
	if (isFunction(canvas.toBlob)) {
		try {
			canvas.toBlob(function(blob) {
				if (blob) {
					success(blob);
				} else if (fallbackOnNull) {
					canvasDataUrlBlob(canvas, type, quality, success, fail);
				} else {
					fail(langError("error.effect.failed"));
				}
			}, type, quality);
			return;
		} catch (error) {
			/*toBlob 同步异常与不支持一样回退 dataURL, 由兜底决定成功或失败*/
			canvasDataUrlBlob(canvas, type, quality, success, fail);
		}
	} else {
		canvasDataUrlBlob(canvas, type, quality, success, fail);
	}
}

/*画布编码统一出口: 优先 toBlob(直接产出唯一一份 Blob); 不支持或异常才走 dataURL→Blob 兜底*/
function blobFromCanvas(canvas, type, quality) {
	return new Promise(function(resolve, reject) {
		canvasBlobCore(canvas, type, isNumber(quality) ? quality : 0.9, false, resolve, reject);
	});
}

/*交付对象被废弃（令牌失效 / 守卫拦截）时，把已经创建的 objectURL 撤销，避免泄漏*/
function releaseDelivery(delivery, html5) {
	if (!delivery) return;
	const URLFun = urlApiOf(html5);
	if (delivery.objectUrl) revokeBlobUrl(URLFun, delivery.url);
	if (delivery.previewBlob && delivery.previewUrl !== delivery.url) revokeBlobUrl(URLFun, delivery.previewUrl);
}
/*丢弃尚未被 run 消费的一次性交付：撤销其 objectURL 并清字段，避免异常/重置路径遗留地址*/
function releasePendingDelivery(html5) {
	if (!html5 || !html5.pendingDelivery) return;
	releaseDelivery(html5.pendingDelivery, html5);
	html5.pendingDelivery = false;
}

/*
 * 把一次交付(delivery)登记到 HTML5 字段:
 *   delivery = {
 *     blob: 原图 File/Blob|false,          // 唯一真身（保持原样，不转换）
 *     url: 原图可加载地址,                  // objectURL / 远端 URL / 老浏览器 dataURL
 *     objectUrl: bool,                     // url 是否需要 revoke
 *     package: 原图包(File/Blob/URL|false),
 *     originalPackage: 展示用原图包（强制静态 GIF 保留原 File/URL 时使用，可省略）,
 *     width, height: 原图像素尺寸(未知填 0, 之后 enterEditStage 补齐),
 *     previewBlob: 压缩预览 Blob|false,     // 双图压缩预览，或强制静态 GIF 的首帧静态预览
 *     previewUrl: 预览可加载地址,            // 独立预览=objectURL(previewBlob)，否则=url
 *     separateOriginal: bool               // 是否双图模式
 *   }
 */
/*交付对象统一工厂: 只负责固定字段结构, 不负责创建/释放 URL; originalPackage 仅在显式传入时保留键*/
function createDelivery(fields) {
	const url = fields.url === undefined ? "" : fields.url;
	const delivery = {
		blob: fields.blob === undefined ? false : fields.blob,
		url: url,
		objectUrl: !!fields.objectUrl,
		package: fields.package === undefined ? false : fields.package,
		width: fields.width === undefined ? 0 : fields.width,
		height: fields.height === undefined ? 0 : fields.height,
		previewBlob: fields.previewBlob === undefined ? false : fields.previewBlob,
		previewUrl: fields.previewUrl === undefined ? url : fields.previewUrl,
		separateOriginal: !!fields.separateOriginal
	};
	if (fields.originalPackage !== undefined) delivery.originalPackage = fields.originalPackage;
	return delivery;
}

function applyOriginDelivery(html5, delivery) {
	if (!html5 || !delivery) return;
	releaseOrigin(html5);
	const previewBlob = delivery.previewBlob || false;
	const separate = !!(delivery.separateOriginal && previewBlob && delivery.blob);
	const url = delivery.previewUrl || delivery.url || false;
	html5.originalSource = delivery.url || false;
	html5.originalObjectUrl = !!delivery.objectUrl;
	html5.originalPackage = delivery.originalPackage || delivery.blob || delivery.package || previewBlob || false;
	html5.originalWidth = Math.max(0, Math.round(safeParseFloat(delivery.width) || 0));
	html5.originalHeight = Math.max(0, Math.round(safeParseFloat(delivery.height) || 0));
	/*预览 Blob 不区分是否双图：强制静态 GIF 单图交付时它是首帧静态预览，恢复原图/复跑仍要回到这个指针*/
	html5.previewBlob = previewBlob;
	html5.previewObjectUrl = separate ? (delivery.previewUrl || false) : false;
	html5.separateOriginal = separate;
	html5.BOLBID = false;
	/*预览包: 双图=压缩预览 Blob; 单图=原图 File/Blob(或远端 URL); 强制静态 GIF=转码预览 Blob*/
	setPreviewPackage(html5, previewBlob || delivery.blob || delivery.package || url, url);
}

/*原地复跑：当前地址就是已载入原图/预览/特效地址时，返回应沿用的预览地址；否则返回 false*/
function reusableOriginUrl(html5, url) {
	if (!html5 || !isString(url) || !html5.originalSource) return false;
	const curPreview = html5.previewObjectUrl || html5.originalSource;
	const effectUrl = (html5.BOLBID && html5.BOLBIDBlob) ? html5.BOLBID : false;
	if (effectUrl && url === effectUrl) return effectUrl;
	if (url === curPreview || url === html5.originalSource ||
		(html5.previewPackage && url === html5.previewPackage.url)) return curPreview;
	return false;
}

/*读取 / 解码的异步实现: 读取、下载、HEIC 转码、GIF 压缩均为 await; 对外仍是 success / fail 回调, guard 在每个 await 之后复查*/
const openImageSource = async function(options) {
	const instance = options.instance, html5 = options.html5, arg = options.arg || {},
		source = options.source,
		/*init 已统一归一化过 loadImgZip，这里直接复用，不再重复归一化*/
		zip = arg.loadImgZip,
		info = ImageSource.detect(source, options.mime),
		/*data: 形式不走 HEIC 特判（按普通图尝试解码）*/
		isHeicSource = info.isHeic && info.kind !== "data",
		/*强制输出格式由入口解析后传下来（如本地文件导入）；没传时按 HEIC 源格式自己解析一次*/
		heicForced = isHeicSource ?
			(options.forcedSaveType !== undefined ? options.forcedSaveType : resolveForcedSaveType(arg, "image/heic")) : false,
		/*远端 URL 与 File/Blob 静态交付共用的默认目标格式*/
		staticTargetType = options.type || info.mime || "image/jpeg";
	/*内部失败原因码：不是用户可见文案，用常量避免被错误文案快照按字面量采集*/
	const REASON_FETCH = "fetch", REASON_CONVERT = "convert", REASON_GIF = "gif", REASON_ZIP = "zip";
	let settled = false;
	/*内部失败标记: 只带 reason, 不生成用户可见文案, 避免被错误文案快照采集*/
	function reasonError(reason) { const error = new Error(); error.reason = reason; return error; }
	function blocked() { return isFunction(options.guard) && !options.guard(); }
	function fail(reason, detail) {
		if (blocked()) return;
		settled = true;
		if (isFunction(options.fail)) options.fail(reason, detail);
	}
	/*GIF 动图入口仍用 (previewUrl, false) 两参；静态图统一走 deliver(delivery)*/
	function done(previewUrl, original) {
		if (blocked()) return;
		settled = true;
		if (html5) html5.pendingDelivery = false;
		if (isFunction(options.success)) options.success(previewUrl, original);
	}
	function deliver(delivery, previewUrl) {
		if (blocked()) { releaseDelivery(delivery, html5); return; }
		settled = true;
		if (!options.direct && html5) {
			releasePendingDelivery(html5);
			html5.pendingDelivery = delivery;
		}
		if (isFunction(options.success)) options.success(previewUrl || delivery.previewUrl || delivery.url, delivery);
	}
	const URLFun = urlApiOf(html5);
	const canBlobUrl = !!(URLFun && isFunction(URLFun.createObjectURL));
	const readAsDataUrl = function(target) {
		return new Promise(function(resolve, reject) {
			if (!window.FileReader) { reject(reasonError("read")); return; }
			readBlobViaReader(target, "readAsDataURL", resolve, function() {
				reject(reasonError("read"));
			});
		});
	};
	const decodeHeic = function(blob) {
		return new Promise(function(resolve, reject) {
			convertHeic(blob, resolve, function(error) { reject(error || reasonError(REASON_CONVERT)); });
		});
	};
	/*只解码一次探测尺寸；调用方用完必须把 img.src 置空释放解码*/
	const measure = function(url) {
		return new Promise(function(resolve, reject) {
			const img = new window.Image();
			bindLoadError(img, function() {
				const size = imagePixelSize(img);
				if (!hasValidSize(size[0], size[1])) { img.src = ""; reject(reasonError(REASON_ZIP)); return; }
				resolve({ img: img, width: size[0], height: size[1] });
			}, function() {
				img.src = "";
				reject(reasonError(REASON_ZIP));
			});
			img.src = url;
		});
	};
	/*
	 * 静态图统一交付: 原图 File/Blob 是唯一真身(零拷贝, 只建 1 个 objectURL);
	 * loadImgZip 判定命中压缩时，额外产出唯一 1 份 previewBlob 与其 objectURL。
	 */
	const deliverStatic = async function(blob, sourceMime, targetType, keepOriginal) {
		if (!isBlobOrFile(blob)) { fail(REASON_ZIP); return; }
		if (!canBlobUrl) {
			/*极老浏览器没有 Blob URL: 退回 dataURL(1 份字符串, 不做 Blob 副本)*/
			let dataUrl;
			try { dataUrl = await readAsDataUrl(blob); } catch (error) { fail("read"); return; }
			if (blocked()) return;
			deliver(createDelivery({
				blob: keepOriginal ? blob : false,
				url: dataUrl,
				package: keepOriginal ? blob : false,
				originalPackage: blob
			}), dataUrl);
			return;
		}
		const originUrl = createBlobUrl(URLFun, blob);
		if (!originUrl) {
			fail("read");
			return;
		}
		const delivery = createDelivery({
			blob: keepOriginal ? blob : false,
			url: originUrl,
			objectUrl: true,
			package: keepOriginal ? blob : false,
			originalPackage: blob
		});
		/*未开启 loadImgZip 且需要保留原图：纯直通，内存里只有这一份原图*/
		if (!zip && keepOriginal) { deliver(delivery, originUrl); return; }
		/*需要探测尺寸: loadImgZip 压缩判定 / 强制静态 GIF 转码*/
		let measured;
		try { measured = await measure(originUrl); } catch (error) {
			releaseDelivery(delivery, html5);
			fail(error && error.reason === REASON_ZIP ? REASON_ZIP : "read", error);
			return;
		}
		if (blocked()) { measured.img.src = ""; releaseDelivery(delivery, html5); return; }
		const width = measured.width, height = measured.height, probeImg = measured.img;
		delivery.width = width;
		delivery.height = height;
		const maxOut = zip ? zip[0] : 0;
		/*质量口径: loadImgZip=false 时 quality 走 0.85*/
		const quality = zip ? zip[1] : 0.85;
		/*拍照预览只用于编辑展示：配置 quality=1 重编码可能比原图更大，按调用方上限收敛预览质量*/
		const encodeQuality = isNumber(options.previewQuality) && options.previewQuality > 0 && quality > options.previewQuality ?
			options.previewQuality : quality;
		/*走到这里时 keepOriginal 为真必然已有 zip: !zip 的直通在上方已返回*/
		const sameType = saveImgSourceKey(sourceMime) === saveImgSourceKey(targetType);
		const noResize = !maxOut || (width <= maxOut && height <= maxOut);
		const passThrough = keepOriginal && sameType && noResize &&
			(quality === 1 || String(targetType).toLowerCase() === "image/png");
		if (passThrough) {
			probeImg.src = "";
			deliver(delivery, originUrl);
			return;
		}
		let drawW = width, drawH = height;
		if (!noResize) {
			const ratio = Math.min(maxOut / width, maxOut / height);
			drawW = Math.max(1, Math.round(width * ratio));
			drawH = Math.max(1, Math.round(height * ratio));
		}
		let canvas = null;
		let previewBlob;
		try {
			canvas = createCanvas(drawW, drawH);
			const ctx = canvas.getContext("2d");
			/*白底判断：按实际编码目标格式决定是否保留透明*/
			const keepAlpha = outputKeepsAlpha(targetType);
			fillOpaqueBackground(ctx, drawW, drawH, keepAlpha);
			ctx.drawImage(probeImg, 0, 0, width, height, 0, 0, drawW, drawH);
			/*drawImage 是同步拷贝，画完立刻断开探测 Image 的全尺寸解码，不等 toBlob 异步编码结束*/
			probeImg.src = "";
			previewBlob = await blobFromCanvas(canvas, targetType, encodeQuality);
		} catch (error) {
			probeImg.src = "";
			releaseCanvas(canvas);
			releaseDelivery(delivery, html5);
			fail(REASON_ZIP, error);
			return;
		}
		releaseCanvas(canvas);
		if (blocked()) { releaseDelivery(delivery, html5); return; }
		const previewUrl = createBlobUrl(URLFun, previewBlob);
		if (!previewUrl) {
			releaseDelivery(delivery, html5);
			fail(REASON_ZIP);
			return;
		}
		if (keepOriginal) {
			/*双图模式: 1 份原图 File/Blob(仅指针)+ 1 份压缩预览 Blob*/
			delivery.previewBlob = previewBlob;
			delivery.previewUrl = previewUrl;
			delivery.separateOriginal = true;
			deliver(delivery, previewUrl);
			return;
		}
		/*不保留原图作为保存基准（强制静态 GIF 等）：撤销原图地址，转码后的静态预览就是唯一基准；
  原始包仍通过 delivery.originalPackage 作为原图包引用保留*/
		revokeBlobUrl(URLFun, originUrl);
		delivery.url = previewUrl;
		delivery.previewBlob = previewBlob;
		delivery.previewUrl = previewUrl;
		deliver(delivery, previewUrl);
	};
	/*HEIC 先转 PNG: 转出的 PNG Blob 作为唯一原图真身, 不保留 HEIC 原件*/
	async function convert(blob) {
		let pngBlob;
		try { pngBlob = await decodeHeic(blob); } catch (error) { fail(REASON_CONVERT, error); return; }
		if (blocked()) return;
		if (html5) html5.ImagesType = saveImgMime(heicForced, "image/jpeg");
		/*原图包 = 转出的 PNG Blob; loadImgZip 决定是否再压缩预览*/
		await deliverStatic(pngBlob, (pngBlob && pngBlob.type) || "image/png",
			saveImgMime(heicForced, "image/png"), options.originalBlob !== null);
	}
	/*GIF 动图：保留原文件，压缩结果只用于预览*/
	async function gif(file) {
		if (!instance) { fail(REASON_GIF); return; }
		let objectUrl = createBlobUrl(URLFun, file);
		if (!objectUrl) { fail(REASON_GIF); return; }
		/*交付被守卫拦截/令牌失效时，若当前 GIF 状态仍归本轮地址所有则统一回收，避免遗留 objectURL*/
		const releaseOwned = function() {
			if (instance._gifUrl === objectUrl) releaseGifSource(instance);
		};
		/*GIF 原图就是源文件本身；清掉上一张静态图残留的原图、预览包与运行态引用*/
		instance.releaseMemory({ gif: true, origin: true, fields: true });
		html5.ImagesType = "image/gif";
		instance._gifSource = file; instance._gifUrl = objectUrl; instance._gifRemoteUrl = false;
		html5.BOLBID = objectUrl;
		let blob;
		try {
			blob = await new Promise(function(resolve) { compressGifSource(instance, zip, resolve); });
		} catch (error) {
			if (!blocked()) { releaseGifSource(instance); fail(REASON_GIF, error); }
			else releaseOwned();
			return;
		}
		if (blocked() || instance._destroyed) {
			releaseOwned();
			return;
		}
		if (blob) {
			const nextUrl = createBlobUrl(URLFun, blob);
			if (!nextUrl) {
				releaseGifSource(instance);
				fail(REASON_GIF);
				return;
			}
			revokeBlobUrl(URLFun, instance._gifUrl);
			objectUrl = nextUrl;
			/*压缩图只用于编辑预览; _gifSource 仍保留原文件, 保存以原图为来源*/
			applyGifCompressedPreview(instance, blob, objectUrl);
		} else {
			setPreviewPackage(html5, file, objectUrl);
			instance._gifPreviewPackage = file;
		}
		done(objectUrl, false);
	}
	try {
		if (isHeicSource) {
			if (info.kind === "url") {
				let blob;
				try { blob = await fetchSourceWithAbort(instance, source); } catch (error) { fail(REASON_FETCH, error); return; }
				if (blocked()) return;
				await convert(blob);
			} else {
				await convert(source);
			}
			return;
		}
		if (info.kind === "url") {
			if (!zip || !isFunction(window.fetch)) {
				/*远端静态图不压缩：不下载、不复制，直接引用原地址（仅 1 份 URL 字符串）*/
				deliver(createDelivery({
					url: source,
					package: source
				}), source);
				return;
			}
			let blob;
			try { blob = await fetchSourceWithAbort(instance, source); } catch (error) { fail(REASON_FETCH, error); return; }
			if (blocked()) return;
			await deliverStatic(blob, blob.type || info.mime || staticTargetType, staticTargetType, true);
			return;
		}
		if (info.isGif && options.keepGif && info.kind === "file") { await gif(source); return; }
		if (info.kind === "data") {
			/*base64 入口: 一次性转 Blob, 随后字符串不再保留(不进入 originalPackage)*/
			const sourceMime = info.mime;
			let blob = false;
			if (html5 && isFunction(html5.FormBlob)) {
				try { blob = html5.FormBlob(source); } catch (error) { blob = false; }
			}
			if (!blob) { fail(REASON_ZIP); return; }
			if (blocked()) return;
			if (html5 && !html5.ImagesType) html5.ImagesType = sourceMime;
			await deliverStatic(blob, sourceMime, options.type || sourceMime, options.originalBlob !== null);
			return;
		}
		/*File / Blob: 零读取、零 base64, 直接把 File/Blob 句柄当唯一原图真身*/
		const sourceMime = (isBlobOrFile(source) && source.type) || info.mime || staticTargetType;
		if (html5 && !html5.ImagesType) html5.ImagesType = sourceMime;
		await deliverStatic(source, sourceMime, staticTargetType, options.originalBlob !== null);
	} catch (error) {
		/*已交付后的回调/内部异常必须继续抛出，不能静默吞掉；未交付的业务失败仍走 fail*/
		if (settled) throw error;
		const reason = error && error.reason ? error.reason : "read";
		fail(reason, error);
	}
};

/*
 * ImageSource: 图片读取 / 解码统一入口。
 * 本地文件、Blob、base64、远端地址、HEIC、GIF 都先在这里归一成同一份来源描述，
 * 再走同一条「读取 → loadImgZip → 记录原图基准」管线; Stage 只接收可加载的地址。
 *
 * open(options):
 *   instance     剪切实例(GIF 动画源等实例级状态需要)
 *   html5        剪切实例的 HTML5 对象
 *   arg          实例配置(saveImgType / loadImgZip)
 *   source       File / Blob / 字符串地址
 *   mime         来源 MIME; 省略时从 source 或扩展名推断
 *   type         目标输出 MIME
 *   originalBlob 需要保留的原图; null 表示不保留(强制静态 GIF); 省略时保留源本身
 *   direct       true 时不写 pendingDelivery, 交付对象直接交给 success 回调(远端压缩场景)
 *   keepGif      true 时 GIF 走动画管线（本地文件导入）
 *   guard        返回 false 时中止（并发加载令牌校验）
 *   success      function(previewUrl, delivery)
 *   fail         function(reason, detail), reason 为 fetch / convert / read / zip / gif
 */
const ImageSource = {
	/*识别来源类别与格式: kind 为 file / blob / data / url*/
	detect: function(source, mime) {
		const text = isString(source) ? source : "";
		let kind = text ? "url" : "file";
		let name = "";
		let dataType = null;
		let type = normalizeMimeType(mime);
		let ext;
		if (text) {
			dataType = RE_DATA_IMAGE_MIME.exec(text);
			if (dataType) {
				kind = "data";
				type = dataType[1].toLowerCase();
			} else if (isBlobUrl(text)) {
				kind = "blob";
			}
		} else if (source) {
			name = source.name || "";
			if (!type && source.type) type = normalizeMimeType(source.type);
		}
		/*扩展名兜底：部分浏览器对 HEIC / AVIF / JXL 返回空 MIME 或 octet-stream*/
		if (!type) {
			ext = getImageExtension(kind === "file" ? name : text);
			if (ext) type = EXT_TO_MIME[ext] || "";
		}
		return {
			kind: kind,
			mime: type,
			name: name,
			isGif: isGifType(type) || isGifUrl(text),
			isHeic: isHeicType(type) || isHeicName(name) || (kind !== "data" && isHeicUrl(text))
		};
	},
	/*File / Blob 归一: MIME 别名、扩展名兜底、HEIC 判定与输出 MIME*/
	describeFile: function(file, mime, arg) {
		let type = canonicalImageMime(mime);
		const name = file && file.name;
		const fileName = String(name || "");
		let heic;
		let forced;
		let saveType;
		if (!type || type === "application/octet-stream") type = getImageTypeByName(name) || type;
		if (type === "image/png" && RE_APNG_EXT.test(fileName)) type = "image/apng";
		heic = isHeicType(type) || isHeicName(name);
		forced = resolveForcedSaveType(arg, heic ? "image/heic" : type);
		/*APNG 是 PNG 家族且支持透明, auto 默认输出 PNG; 其余非 PNG/WebP 源格式默认 JPEG*/
		saveType = saveImgMime(forced, defaultSaveMime(type));
		return {
			mime: type,
			isHeic: heic,
			forcedSaveType: forced,
			saveType: saveType
		};
	},
	/*读取 / 解码：所有来源在这里分流，成功只回一个可加载地址；异步实现见 openImageSource*/
	open: function(options) {
		openImageSource(options).catch(function(error) {
			/*旧令牌/已销毁的请求不再上报；已交付后的异常必须显式暴露*/
			if (isFunction(options.guard) && !options.guard()) return;
			const instance = options.instance;
			if (instance && !instance._destroyed) {
				emitLangError(instance, "load", "IMAGE_SOURCE_ERROR", "error.crop.fatal", error);
			}
		});
		return true;
	}
};

/*统一图片源入口: 固定注入实例/HTML5/参数, loadImgZip 直接复用实例已归一化配置*/
function openImageSourceFor(instance, options) {
	return ImageSource.open(Object.assign({
		instance: instance,
		html5: instance.HTML5,
		arg: instance.arg
	}, options));
}

/*
 * StageGeometry: 编辑区几何的唯一实现。
 * 只做纯计算：宽高比、边框双倍宽、旋转后的尺寸/偏移、transform 合成。
 * 取图与 DOM 初始化仍由 run / preview 负责，这里不读写实例状态。
 */
const StageGeometry = {
	/*宽高比: 高度无效时返回 0, 调用方沿用原有守卫*/
	scale: function(width, height) {
		return height > 0 ? width / height : 0;
	},
	/*边框双倍宽：截框内容区与外框的差值*/
	borderDouble: function(border) {
		return positiveNumberOr(border, 0) * 2;
	},
	/*旋转后的显示尺寸: 90 / 270 交换宽高*/
	rotatedSize: function(width, height, rotate) {
		return isQuarterTurn(rotate) ? [height, width] : [width, height];
	},
	/*旋转补齐偏移: 90 / 270 时把旋转后的图片平移回截框中心(入参是旋转前尺寸)*/
	rotateOffset: function(width, height, rotate) {
		if (!isQuarterTurn(rotate)) return 0;
		return (rotate === 90 ? -1 : 1) * Math.round((height - width) * 0.5);
	},
	/*旋转后大图回中的平移量：按实例当前宽高计算，与 rotateOffset 的入参口径不同*/
	rotateSlate: function(width, height, rotate) {
		if (!isQuarterTurn(rotate)) return 0;
		return (rotate === 90 ? -1 : 1) * Math.round((width - height) * 0.5);
	},
	/*transform 合成：已有 rotate / translate 就地替换，否则追加*/
	composeRotate: function(current, rotate, shift) {
		return upsertTransformPart(upsertTransformPart(current, RE_TRANSFORM_ROTATE, rotate), RE_TRANSFORM_TRANSLATE, shift);
	},
	/*只替换 translate, 保留已有 rotate*/
	composeShift: function(current, shift) {
		return upsertTransformPart(current, RE_TRANSFORM_TRANSLATE, shift);
	}
};

/*旋转后主图 transform 合成：保留当前 rotate 并写入回中平移*/
function applyStageRotation(this_, IfRotate, ImgMain, rotate) {
	if (isQuarterTurn(IfRotate)) {
		const slate = StageGeometry.rotateSlate(this_.ImgWidth, this_.ImgHeight, IfRotate),
			str = `translate(${slate}px,${slate}px)`;
		ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, str);
		return slate;
	}
	ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, "translate(0,0)");
	return 0;
}

/*
 * StageSource: Stage 取图分流。
 * 已归一的地址在这里决定解码方式：远端 GIF 先压缩、普通远端图按 loadImgZip 压缩、
 * 其余直接交给 Image 解码。只写 image.src 与实例的取图状态，不碰裁剪、保存与特效。
 */
const StageSource = {
	attach: function(instance, image, relatImgUrl, options) {
		const token = options.token,
			html5 = instance.HTML5,
			arg = instance.arg;
		function alive() {
			return isLoadCurrent(instance, token);
		}
		/*地址可能在压缩后替换，同步回 run 的当前来源*/
		function assign(src) {
			relatImgUrl = src;
			options.setUrl(src);
			image.src = src;
		}
		/*已有 GIF 状态直接沿用当前显示地址（压缩预览或生效特效），不重复探测压缩、不覆盖当前画面*/
		if (options.reuseGifDisplay) {
			const pack = html5.previewPackage;
			assign(pack && pack.url ? pack.url : relatImgUrl);
			return;
		}
		if (instance._gifRemoteUrl) {
			compressGifSource(instance, arg.loadImgZip, function(blob) {
				if (!alive()) return;
				if (blob) {
					const URLFun = urlApiOf(html5);
					const objectUrl = createBlobUrl(URLFun, blob);
					if (objectUrl) {
						/*同一远端 GIF 重压缩/切换: 先撤销旧的压缩预览 blob URL(http(s) 远端地址不动)*/
						const oldGifUrl = instance._gifUrl;
						if (oldGifUrl !== objectUrl) revokeBlobUrl(URLFun, oldGifUrl);
						/*压缩图只用于编辑预览; _gifRemoteUrl 保留原地址, 保存时仍读取原 GIF*/
						applyGifCompressedPreview(instance, blob, objectUrl);
						setRunImageUrl(instance, objectUrl);
						assign(objectUrl);
						return;
					}
				}
				assign(relatImgUrl);
			});
			return;
		}
		/*普通 URL 图片按 loadImgZip 压缩; blob/data 预览、GIF 直接解码（HEIC 在 attach 前已分流）*/
		if (arg.loadImgZip && !isGifUrl(relatImgUrl) &&
			!/^(blob|data):/i.test(String(relatImgUrl)) && isFunction(window.fetch)) {
			const sourceUrlType = defaultSaveMime(instance.getImageType(relatImgUrl));
			/*saveImgType 强制时，压缩预览也直接用目标格式，保证所见即所得*/
			const urlType = saveImgMime(options.forcedSaveType, sourceUrlType);
			/*普通 URL 图片按 loadImgZip: 下载 → Blob → 前端压缩预览; 失败交给调用方回退直连*/
			openImageSourceFor(instance, {
				source: relatImgUrl,
				type: urlType,
				direct: true,
				guard: alive,
				success: function(previewUrl, delivery) {
					if (!alive()) {
						releaseDelivery(delivery, html5);
						return;
					}
					html5.ImagesType = urlType;
					/*新交付模型：把远端下载的 Blob 登记成原图真身 + 压缩预览*/
					applyOriginDelivery(html5, delivery);
					setRunImageUrl(instance, previewUrl);
					assign(previewUrl);
				},
				fail: function() {
					if (!alive()) return;
					assign(relatImgUrl);
				}
			});
			return;
		}
		image.src = relatImgUrl;
	}
};

/*
 * CropBox: 截框几何的唯一实现。
 * 只做纯计算：圆形开关的断点优先级、边框内外的尺寸换算、圆形虚线框与遮罩扩散坐标。
 * 不改实例状态; DOM 写入仍由 setinitial / syncCropMaskGeometry 负责。
 */
const CropBox = {
	/*当前断点截框是否圆形: 移动端优先 mobileRoundCrop, auto 跟随 roundCrop*/
	round: function(arg) {
		return resolveMobileSwitch(arg && arg.mobileUI, arg && arg.mobileRoundCrop, !!(arg && arg.roundCrop));
	},
	/*当前断点预览是否圆形: 移动端优先 mobilePreviewRound, auto 跟随 previewRound*/
	previewRound: function(arg) {
		return resolveMobileSwitch(arg && arg.mobileUI, arg && arg.mobilePreviewRound, !!(arg && arg.previewRound));
	},
	/*截框内容区：外框减去边框双倍宽*/
	inner: function(size, border) {
		return size - (border || 0);
	},
	/*截框内容区下限 1px*/
	innerClamped: function(size, border) {
		return Math.max(1, CropBox.inner(size, border));
	},
	/*截框外框：内容区加边框双倍宽*/
	outer: function(size, border) {
		return size + (border || 0);
	},
	/*截框最小边长: 不小于 min, 也不能小于边框+1*/
	minSide: function(min, border) {
		return Math.max(1, Math.round(min), Math.round(border || 0) + 1);
	},
	/*圆形虚线框坐标: 宽高各收 1px, 圆角取宽高一半; 传入 out 时原地写入复用*/
	dash: function(holeW, holeH, round, out) {
		const target = out || {};
		target.width = Math.max(1, holeW - 1);
		target.height = Math.max(1, holeH - 1);
		target.rx = round ? target.width / 2 : 0;
		target.ry = round ? target.height / 2 : 0;
		return target;
	},
	/*遮罩扩散：矩形按边中点；圆形按四角最远点，保证任意位置都不露角*/
	maskSpread: function(scopeW, scopeH, holeW, holeH, round) {
		let spread;
		if (round) {
			const dx = scopeW - holeW / 2;
			const dy = scopeH - holeH / 2;
			spread = Math.ceil(Math.sqrt(dx * dx + dy * dy) - Math.min(holeW, holeH) / 2) + 4;
		} else {
			spread = Math.max(scopeW - holeW, scopeH - holeH, 0) + 4;
		}
		return Math.max(spread, 0);
	}
};

/*按当前断点同步预览图/完成界面的圆形类名：只增删基础类与圆形类，保留完成层 compact 等其它状态类；
  传 cache 时缓存当前节点与圆形状态，高频刷新不变则直接跳过 DOM 读写*/
function syncPreviewRoundClass(el, base, arg, cache) {
	if (!el) return;
	const round = CropBox.previewRound(arg);
	if (cache && cache.roundEl === el && cache.round === round) return;
	addClass(el, base);
	toggleClass(el, base + "-round", round);
	if (cache) {
		cache.roundEl = el;
		cache.round = round;
	}
}

/*
 * Uploader: 上传与本地保存的唯一入口。
 * 本地保存把 Blob 转成结果地址；上传分支沿用 ExtendSubmitData / CanvasImg 的字段与顺序。
 */
const Uploader = {
	/*本地保存分支: createLocalSaveResults 回调即完成结果, 不再多包一层 Promise*/
	saveLocal: function(instance, session, outputs) {
		const urlApi = localUrlApi(instance);
		const failLocal = function(error) {
			if (saveSessionStale(instance, session)) return;
			const fallbackText = instanceT(instance, "error.save.localFailed");
			failSaveSession(instance, session, "SAVE_LOCAL_ERROR", fallbackText, error,
				instanceT(instance, "error.prefix") + errorTextFor(instance, error, "error.save.localFailed"));
		};
		try {
			createLocalSaveResults(session.blobs, outputs, function(local) {
				/*回调回来复查：期间可能已换图或取消保存，过期结果地址立即撤销*/
				if (saveSessionStale(instance, session)) {
					revokeObjectUrls(urlApi, local.urls);
					return;
				}
				settleSaveSession(instance, session);
				releaseLocalResults(instance);
				instance._localResultUrls = local.urls;
				finishSaveSuccess(instance, local.results, session.tipMuted);
			}, failLocal, urlApi);
		} catch (error) {
			failLocal(error);
		}
	},
	/*后端上传分支：提交内容由 CanvasImg 生成，字段顺序不在本层改动；MyAjax 只在真正上传时按需创建*/
	send: function(instance, session) {
		let carryState;
		const failSend = function(detail) {
			failSaveSession(instance, session, "SAVE_SEND_ERROR", instanceT(instance, "error.save.sendFailed"), detail, undefined);
		};
		try {
			if (!instance.MyAjax) instance.MyAjax = new shearphoto.MyAjax();
			carryState = instance.MyAjax.carry({
				url: session.saveUrl,
				data: session.resultData,
				type: "POST",
				timeout: instance.arg.saveTimeout,
				async: true,
				lock: true,
				complete: false,
				success: function(serverdata) {
					handleUploadSuccess(instance, session, serverdata);
				},
				error: function(code, text) {
					handleUploadFailure(instance, session, code, text);
				},
				cache: false
			});
		} catch (sendError) {
			/*与原同步 catch 一致: 这里不查 alive; 已同步成功的回调不再上报发送失败*/
			failSend(sendError);
			return;
		}
		if (carryState === false && session.token === instance._saveToken) failSend(null);
	},
	/*裁剪结果转提交内容: localSave 只校验 Blob; 上传分支沿用 CanvasImg 的字段顺序*/
	prepare: function(instance, sendArray, submitData, blobs, localSave) {
		if (localSave) {
			if (!blobs.length) throw langError("error.save.noBlob");
			return null;
		}
		return instance.HTML5.CanvasImg(sendArray, submitData, instance, blobs);
	}
};

/*上传成功：校验后端 JSON、业务错误与数组结构后走统一完成态*/
function handleUploadSuccess(instance, session, rawServerdata) {
	if (saveSessionStale(instance, session)) return;
	settleSaveSession(instance, session);
	const badResponse = function(textKey, detail) {
		notifySaveError(instance, "SAVE_BAD_RESPONSE", instanceT(instance, textKey), detail, undefined, session.tipMuted);
	};
	const serverdata = shearphoto.JsonString.StringToJson(rawServerdata);
	if (serverdata === false) {
		badResponse("error.save.badResponse", null);
		return;
	}
	if (serverdata["erro"]) {
		notifySaveError(instance, "SAVE_BACKEND_ERROR", serverdata["erro"], serverdata, undefined, session.tipMuted);
		return;
	}
	if (!isArray(serverdata)) {
		badResponse("error.save.notArray", serverdata);
		return;
	}
	for (let i = 0; i < serverdata.length; i++) {
		if (!isObject(serverdata[i])) {
			badResponse("error.save.badItem", serverdata);
			return;
		}
	}
	/*上传成功显示的是后端结果地址，释放上一轮本地保存遗留的结果图地址*/
	releaseLocalResults(instance);
	finishSaveSuccess(instance, serverdata, session.tipMuted);
}

/*上传网络失败: 0/504/505 或响应体为空都按“没收到响应”提示*/
function handleUploadFailure(instance, session, code, text) {
	if (saveSessionStale(instance, session)) return;
	/*0/504/505 为完全没收到响应; 非 2xx 但响应体为空(如静态服务器对 POST 返回 405)同样视为服务端没返回数据;
	  只有后端真正返回了内容（错误页、报错 JSON 等）才用统一保存失败文案*/
	const noResponse = code === 0 || code === 504 || code === 505 ||
		!trimText(toDisplayText(text));
	failSaveSession(instance, session, "SAVE_NETWORK_ERROR", instanceT(instance, "error.save.network"), code,
		noResponse ? instanceT(instance, "error.save.noResponse") : instanceT(instance, "error.save.failed"));
}

/*载入压缩参数: [最大边, 质量]; false 表示不缩放; 非法值回退 defaults.loadImgZip, 不再重复写默认值*/
function normalizeLoadImgZip(value) {
	let maxEdge;
	const fallback = shearphoto.defaults.loadImgZip;
	if (value === false) return false;
	if (isArray(value)) {
		maxEdge = positiveNumberOr(value[0], 0);
		if (maxEdge > 0) {
			return [Math.max(1, Math.round(maxEdge)), normalizeUnitRange(value[1], fallback[1])];
		}
	}
	return fallback.slice(0);
}

/*0~1 比例配置（质量、透明度等）: 非法值回退 fallback，合法值夹在 0~1*/
function normalizeUnitRange(value, fallback) {
	const number = parseFiniteNumber(value);
	return number === false ? fallback : clampRange(number, 0, 1);
}

/*字符串配置：非字符串回退 defaults 中同名参数*/
function normalizeStringOption(value, name) {
	return isString(value) ? value : shearphoto.defaults[name];
}

/*正数配置：大小、数量等；非法值回退 defaults 中同名参数*/
function normalizePositiveNumber(value, name) {
	return positiveNumberOr(value, shearphoto.defaults[name]);
}

/*max 配置：正数表示工作图最长边上限；"auto" 表示跟随截图区宽高；非法值回退 defaults.max*/
function normalizeMaxValue(value) {
	if (isString(value) && value.toLowerCase().replace(/\s+/g, "") === "auto") return "auto";
	const number = positiveNumberOr(value, 0);
	return number > 0 ? Math.round(number) : shearphoto.defaults.max;
}

/*是否 max="auto"（带空值保护）*/
function isAutoMax(arg) {
	return !!(arg && arg.max === "auto");
}

/*是否 90 / 270 这类需要交换宽高的奇数倍旋转*/
function isQuarterTurn(rotate) {
	return !!(rotate && rotate % 180);
}

/*更新任意预览视图的基准尺寸：复用同一个数组，避免 resize / 缩放时反复分配*/
function setPreviewWHFor(preview, width, height) {
	let wh;
	if (!preview) return;
	wh = preview.WH;
	if (!isArray(wh)) {
		preview.WH = [width, height];
		return;
	}
	if (wh[0] === width && wh[1] === height) return;
	wh[0] = width;
	wh[1] = height;
}

/*更新右侧预览基准尺寸*/
function setPreviewWH(instance, width, height) {
	setPreviewWHFor(instance && instance._preview, width, height);
}

/*按主图当前显示尺寸同步指定预览视图的基准宽高：右侧预览与外部预览共用*/
function syncPreviewWHFor(instance, preview) {
	const style = mainStyleOf(instance.arg);
	const width = style ? safeParseFloat(style.width) : 0;
	if (width > 0 && instance.ImgScales > 0) {
		setPreviewWHFor(preview, Math.round(width), Math.max(1, Math.round(width / instance.ImgScales)));
	}
}

/*解析工作图最大宽高: auto 取截图区可用尺寸, 旋转 90 / 270 时交换宽高限制*/
function resolveMaxSize(instance) {
	const arg = instance.arg;
	let boxW = instance.BoxW;
	let boxH = instance.BoxH;
	let max;
	if (isAutoMax(arg)) {
		if (!(boxW > 0) && arg.scope) boxW = arg.scope.offsetWidth;
		if (!(boxH > 0) && arg.scope) boxH = arg.scope.offsetHeight;
		if (!(boxW > 0) || !(boxH > 0)) return null;
		boxW = Math.round(boxW);
		boxH = Math.round(boxH);
		return StageGeometry.rotatedSize(boxW, boxH, instance.rotate);
	}
	max = safeParseFloat(arg.max);
	return [Math.round(max), Math.round(max)];
}

/*按最大宽高与 min 计算工作图显示尺寸: 保持宽高比; fill=true 时允许放大以贴合截图区*/
function computeWorkingSize(width, height, maxW, maxH, min, ratio, fill) {
	let scale = Math.min(fill ? Infinity : 1, maxW / width, maxH / height),
		w = Math.max(1, Math.round(width * scale)),
		h = Math.max(1, Math.round(height * scale));
	const minSize = minWorkingSize(ratio, min);
	const minW = minSize[0];
	const minH = minSize[1];
	if (w < minW) {
		w = minW;
		h = Math.max(1, Math.round(w * height / width));
	}
	if (h < minH) {
		h = minH;
		w = Math.max(1, Math.round(h * width / height));
	}
	/*auto 的硬约束: min 兜底后也不能超出截图区*/
	if (fill) {
		scale = Math.min(1, maxW / w, maxH / h);
		w = Math.max(1, Math.round(w * scale));
		h = Math.max(1, Math.round(h * scale));
	}
	return [w, h];
}

/*把 max 计算结果写回工作图; preserveScale=true 时保留当前缩放比例*/
function applyMaxWorkingSize(instance, naturalW, naturalH, preserveScale) {
	const arg = instance.arg;
	let max = resolveMaxSize(instance);
	const oldW = instance.ImgWidth;
	const oldH = instance.ImgHeight;
	let size;
	let scale = 1;
	let dw;
	let dh;
	if (!max) max = [naturalW, naturalH];
	if (preserveScale) scale = currentZoomScale(instance);
	size = computeWorkingSize(naturalW, naturalH, max[0], max[1], instance.min, arg.proportional[0], isAutoMax(arg));
	instance.artworkW = size[0];
	instance.artworkH = size[1];
	/*dw / dh 是未旋转的显示尺寸；旋转 90 / 270 时逻辑宽高需要交换*/
	dw = Math.max(1, Math.round(size[0] * scale));
	dh = Math.max(1, Math.round(size[1] * scale));
	const rotated = StageGeometry.rotatedSize(dw, dh, instance.rotate);
	/*工作图尺寸变化后同步预览基准: preview.WH 始终是未旋转的显示尺寸,
	  否则视口/截图区变化后预览仍按旧尺寸映射，会显示错误区域*/
	setPreviewWH(instance, dw, dh);
	/*载入新图时必须写入样式; resize 时尺寸没变则跳过 DOM 写入*/
	if (preserveScale && rotated[0] === oldW && rotated[1] === oldH) return false;
	/*旋转 90 / 270 时，旋转补偿位移跟工作图尺寸绑定；重算尺寸后必须按新尺寸更新，
	  否则从小视口切回 PC 时大图会偏离截图区正中*/
	syncImageWorkSize(instance, dw, dh);
	return true;
}

/*读取主图样式引用: 优先 arg 上缓存的 ImgMainStyle, 回退到 ImgMain.style*/
function mainStyleOf(arg) {
	return arg && (arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style));
}

/*主图换源统一入口：先清掉旧图的尺寸/位移/旋转样式，再写入新地址；
  新图切换与清空回占位图共用，避免加载期间旧图退回原始尺寸或残留样式*/
function replaceMainImageSource(arg, src) {
	mainStyleOf(arg).cssText = "";
	arg.ImgMain.src = src;
}

/*统一写入主图尺寸；值没变时跳过写入*/
function setImageSize(arg, width, height) {
	const mainStyle = mainStyleOf(arg),
		w = width + "px",
		h = height + "px";
	if (!mainStyle) return;
	if (mainStyle.width !== w) mainStyle.width = w;
	if (mainStyle.height !== h) mainStyle.height = h;
}

/*统一写入截框尺寸，复用缓存的 style 引用；值没变时跳过写入。
  尺寸变化后同步遮罩几何，拉伸与双指缩放会逐帧走到这里*/
/*按外框宽高统一写入截框四个尺寸字段; clampInner=true 时内容区下限 1px*/
function setCropFrameSize(instance, outerW, outerH, clampInner) {
	const border = instance.Mdouble;
	instance.formAllW = outerW;
	instance.formAllH = outerH;
	instance.formW = clampInner ? CropBox.innerClamped(outerW, border) : CropBox.inner(outerW, border);
	instance.formH = clampInner ? CropBox.innerClamped(outerH, border) : CropBox.inner(outerH, border);
}

/*只写入 MoveDiv 的截框外框尺寸; setFormSize 与 syncMoveDivBounds 共用*/
function setMoveDivSize(moveDiv, width, height, border) {
	if (!moveDiv) return;
	moveDiv.DivW = CropBox.outer(width, border);
	moveDiv.DivH = CropBox.outer(height, border);
}

/*按实例当前 relat / form 尺寸同步 MoveDiv 的完整边界字段*/
function syncMoveDivBounds(instance, moveDiv) {
	const target = moveDiv || instance.MoveDiv;
	if (!target) return;
	target.arg.MoveWidth = instance.relatW;
	target.arg.MoveHeight = instance.relatH;
	setMoveDivSize(target, instance.formW, instance.formH, instance.Mdouble);
}

function setFormSize(instance, width, height) {
	const arg = instance && instance.arg,
		style = arg && (arg.FormStyle || (arg.form && arg.form.style)),
		w = width + "px",
		h = height + "px";
	let changed = false;
	if (!style) return;
	if (style.width !== w) {
		style.width = w;
		changed = true;
	}
	if (style.height !== h) {
		style.height = h;
		changed = true;
	}
	if (changed) {
		setMoveDivSize(instance.MoveDiv, width, height, instance.Mdouble);
		if (arg._spCropActive) syncCropMaskGeometry(instance);
	}
}

/*统一写入截框位置并同步 saveL/saveT(坐标为相对图片容器的偏移), 供缩放、比例切换等复用*/
function setFormPosition(instance, left, top) {
	const arg = instance.arg;
	instance.formLeft = left;
	instance.formTop = top;
	instance.saveL = left + (instance.relatL || 0);
	instance.saveT = top + (instance.relatT || 0);
	instance.HTML5.setLT(instance.formParent || arg.form, left + "px", top + "px");
}

const MAGNIFIER_POINTER_KEY = "shearphoto-magnifier-core-pointer";
const MAGNIFIER_SCROLL_OPTIONS = { passive: true, capture: true };
const MAGNIFIER_RESTORE_OPTIONS = { passive: true, once: true };

/*多实例按挂载容器 id 分开存指针，避免同页多个放大镜互相覆盖刷新位置；容器无 id 时沿用原单实例 key*/
function magnifierPointerKey(instance) {
	const container = instance.arg && instance.arg.container;
	const id = container && container.id;
	return id ? MAGNIFIER_POINTER_KEY + ":" + id : MAGNIFIER_POINTER_KEY;
}

/*放大镜模式：读取并清除刷新前保存的指针位置；存储不可用时静默跳过*/
function readMagnifierPointer(key) {
	try {
		const raw = sessionStorage.getItem(key);
		if (raw) sessionStorage.removeItem(key);
		return raw;
	} catch (error) {
		return null;
	}
}

/*仅刷新/卸载前写一次，避免高频 mousemove 反复操作 storage*/
function saveMagnifierPointer(key, value) {
	try {
		if (value) sessionStorage.setItem(key, value);
		else sessionStorage.removeItem(key);
	} catch (error) {
		return;
	}
}

/*截框显隐统一入口：初始/选图界面隐藏，进入裁剪编辑显示；放大镜模式只在命中图片内显示*/
function setCropBoxVisible(instance, visible) {
	const box = instance.formParent || (instance.arg && instance.arg.form && instance.arg.form.parentNode);
	setStyleIfChanged(box, "visibility", visible ? "visible" : "hidden");
}

/*鼠标与单指触摸共用：截框中心跟随坐标、贴边夹紧并刷新预览*/
function magnifierFollow(instance, clientX, clientY, rect) {
	/*放大镜模式不支持拖动/拉伸与双指缩放，保存已禁用且销毁会取消待执行帧，仅保留布局就绪判断*/
	const width = instance.formAllW;
	const height = instance.formAllH;
	const relatW = instance.relatW;
	const relatH = instance.relatH;
	if (!instance.ImgWidth || !width || !height || !relatW || !relatH) return false;
	const x = clampRange(clientX - rect.left - width * .5, 0, relatW - width);
	const y = clampRange(clientY - rect.top - height * .5, 0, relatH - height);
	setCropBoxVisible(instance, true);
	if (x !== instance.formLeft || y !== instance.formTop) {
		setFormPosition(instance, x, y);
		instance.MovePhoto(true, 0, 0);
	}
	return true;
}

class MagnifierHoverHandler extends FrameBatcher {
	constructor(instance) {
		super();
		this._instance = instance;
		this._pointerKey = magnifierPointerKey(instance);
		/*高频移动复用同一个坐标对象，配合按帧合并避免每次 mousemove/touchmove 分配对象*/
		this._point = { mold: DRAG_MOUSE_MOLD, clientX: 0, clientY: 0 };
		this._inside = false;
		this._restoreRelat = null;
		this._exposeRaf = 0;
		this._onRestorePointerEvent = this._onRestorePointerEvent.bind(this);
		this._onExposeFrame = this._onExposeFrame.bind(this);
	}
	_relat(arg) {
		const current = arg || this._instance.arg;
		const relat = current && current.relat;
		return relat && isFunction(relat.getBoundingClientRect) ? relat : null;
	}
	removeRestoreListener() {
		if (!this._restoreRelat) return;
		window.removeEventListener("pointermove", this._onRestorePointerEvent);
		window.removeEventListener("pointerdown", this._onRestorePointerEvent);
		this._restoreRelat = null;
	}
	_onRestorePointerEvent(event) {
		const relat = this._restoreRelat;
		if (relat && !relat.contains(event.target)) this.hide(event);
	}
	/*状态切换时才通知；复用统一的事件 + option 回调派发；滚动监听只在放大镜激活期间存在*/
	setInside(inside, event) {
		this._inside = inside;
		const arg = this._instance.arg;
		cancelFrameRef(this, "_exposeRaf");
		if (inside && arg) window.addEventListener("scroll", this, MAGNIFIER_SCROLL_OPTIONS);
		else window.removeEventListener("scroll", this, true);
		if (!arg) return;
		const instance = this._instance;
		const name = inside ? "magnifierHoverIn" : "magnifierHoverOut";
		notifyEventAndHook(instance, name, arg[name], event, instance);
	}
	_clearPending() {
		cancelFrameRef(this, "_exposeRaf");
		this.removeRestoreListener();
		this.cancel();
	}
	hide(event) {
		this._clearPending();
		const instance = this._instance;
		instance.pinchState.magnifierTouch = false;
		setCropBoxVisible(instance, false);
		if (this._inside) this.setInside(false, event);
	}
	persist() {
		if (!this._inside || this._point.mold.touch) return;
		const relat = this._relat();
		if (!relat) return;
		const rect = relat.getBoundingClientRect();
		saveMagnifierPointer(this._pointerKey, (this._point.clientX - rect.left) + "," + (this._point.clientY - rect.top));
	}
	restore() {
		this.removeRestoreListener();
		const raw = readMagnifierPointer(this._pointerKey);
		if (!raw || this._inside) return;
		const relat = this._relat();
		const parts = raw.split(",");
		const dx = Number(parts[0]);
		const dy = Number(parts[1]);
		const rect = relat.getBoundingClientRect();
		const x = rect.left + dx;
		const y = rect.top + dy;
		if (!this.pointInRect(x, y, rect)) return;
		if (!this._followAt(x, y, rect)) return;
		/*刷新后浏览器不会补发 mouseleave：首次真实移动到区外或在图外按下时补收起*/
		this._restoreRelat = relat;
		window.addEventListener("pointermove", this._onRestorePointerEvent, MAGNIFIER_RESTORE_OPTIONS);
		window.addEventListener("pointerdown", this._onRestorePointerEvent, MAGNIFIER_RESTORE_OPTIONS);
		this.setInside(true);
	}
	/*新图布局完成后按最后指针重验悬停：仍在图内就重新对齐截框，已移出则收起并允许下次重新进入*/
	reapply() {
		if (!this._inside) return;
		this.applyFrame(this._point);
	}
	/*加载期间根节点隐藏收不到指针事件；显示后等下一帧按 :hover 兜底，鼠标已停在图上时按图片中心激活*/
	_activateExposed(relat) {
		if (!isFunction(relat.matches) || !relat.matches(":hover")) return;
		const rect = relat.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		const x = rect.left + rect.width * .5;
		const y = rect.top + rect.height * .5;
		if (this._followAt(x, y, rect)) this.setInside(true);
	}
	hoverExposed() {
		if (this._inside || this._exposeRaf) return;
		const arg = this._instance.arg;
		if (!arg || arg.isTouch !== false) return;
		const relat = this._relat(arg);
		if (!relat) return;
		if (!requestFrame) {
			this._activateExposed(relat);
			return;
		}
		this._exposeRaf = requestFrame(this._onExposeFrame);
	}
	_onExposeFrame() {
		this._exposeRaf = 0;
		this._activateExposed(this._relat());
	}
	_followAt(x, y, rect) {
		if (!magnifierFollow(this._instance, x, y, rect)) return false;
		const point = this._point;
		point.clientX = x;
		point.clientY = y;
		return true;
	}
	dispose() {
		this._clearPending();
		window.removeEventListener("scroll", this, true);
		this._inside = false;
	}
	applyFrame(point, event) {
		const relat = this._relat();
		if (!relat) return;
		const rect = relat.getBoundingClientRect();
		const x = point.clientX;
		const y = point.clientY;
		/*指针越出图片边界立即收起：触摸目标固定在 scope 上，或滚动让图片移离固定指针都靠这里兜底*/
		if (!this.pointInRect(x, y, rect)) {
			this.hide(event);
			return;
		}
		this._followAt(x, y, rect);
	}
	/*坐标是否在图片可见区域内：恢复指针与当前指针判断共用*/
	pointInRect(x, y, rect) {
		const left = rect.left;
		const top = rect.top;
		return x >= left && x <= left + rect.width &&
			y >= top && y <= top + rect.height;
	}
	/*鼠标与触摸移动共用的入队路径：复用同一坐标对象，仅在首次激活时通知进入*/
	_moveAt(clientX, clientY, mold, event) {
		const point = this._point;
		point.mold = mold;
		point.clientX = clientX;
		point.clientY = clientY;
		this.enqueue(point);
		if (!this._inside) this.setInside(true, event);
	}
	/*仅 isTouch:false 的 PointerEvent 路径使用：已按 pointerType 排除触摸，直接更新最新坐标*/
	pointerMove(event) {
		this._moveAt(event.clientX, event.clientY, DRAG_MOUSE_MOLD, event);
	}
	pointerLeave(event) {
		saveMagnifierPointer(this._pointerKey, "");
		this.hide(event);
	}
	handleEvent(event) {
		switch (event.type) {
			case "pointermove":
			case "mousemove":
			case "mouseenter":
				if (isTouchPointerEvent(event)) return;
				this.pointerMove(event);
				return;
			case "touchmove":
			case "touchstart":
				preventDefaultEvent(event);
				this._moveAt(firstTouchPoint(event, "clientX"), firstTouchPoint(event, "clientY"), DRAG_TOUCH_MOLD, event);
				return;
			case "pagehide":
				this.persist();
				return;
			case "resize":
				/*刷新后布局变化会补发 resize：仅激活态同步重定位，移出图外复用 applyFrame 的收起与事件通知；未激活直接忽略*/
				if (!this._inside) return;
				this.cancel();
				this.applyFrame(this._point, event);
				return;
			case "scroll":
				/*滚动只入队，越界判断与重新跟随统一在 applyFrame 按帧处理，避免每个 scroll 事件重复读布局*/
				if (this._inside) this.enqueue(this._point);
				return;
			case "pointerleave":
			case "mouseleave":
				if (isTouchPointerEvent(event)) return;
				this.pointerLeave(event);
				return;
		}
		this.hide(event);
	}
}

/*同步保存坐标：截框相对图片的位置 = 截框位置 + 图片相对偏移*/
function syncSaveOffset(instance) {
	instance.saveL = instance.formLeft + instance.relatL;
	instance.saveT = instance.formTop + instance.relatT;
}

/*改截框尺寸或位置时冻结大图: traverse 开启时 MovePhoto 会跟着算位移, 导致图片抖动*/
function movePhotoStill(instance) {
	const arg = instance.arg;
	const traverse = arg.traverse;
	arg.traverse = false;
	try {
		instance.MovePhoto(true, 0, 0);
	} finally {
		arg.traverse = traverse;
	}
}

/*缩放后同步工作图尺寸: ImgWidth/ImgHeight 为旋转后的逻辑宽高, style 与 preview.WH 用未旋转的显示宽高*/
function syncImageWorkSize(instance, width, height) {
	const rotated = instance.ImgRotateFun(width, height);
	instance.ImgWidth = rotated[0];
	instance.ImgHeight = rotated[1];
	setImageSize(instance.arg, width, height);
	setPreviewWH(instance, width, height);
}

/*当前缩放比例: 显示宽度 / 基准宽度; style.width 始终是未旋转尺寸, 旋转时同样适用*/
function currentZoomScale(instance) {
	const arg = instance && instance.arg;
	const style = mainStyleOf(arg);
	const width = style ? safeParseFloat(style.width) : 0;
	let scale;
	if (!(width > 0) || !(instance.artworkW > 0)) return 1;
	scale = parseFiniteNumber(width / instance.artworkW);
	return scale !== false && scale > 0 ? scale : 1;
}

/*即时预览尺寸项: number / 纯数字串 / 百分比串 -> [宽, 高]; [宽, 高] 缺高用宽; 保留原始值, 非法返回 false。
  固定像素不足 0.5px 四舍五入后为 0 无法显示，按非法处理；百分比等到布局时按挂载容器宽度解析*/
function previewSize(entry) {
	let width;
	let height;
	let w;
	let h;
	if (isArray(entry)) {
		width = entry[0];
		height = entry.length > 1 ? entry[1] : width;
	} else {
		width = height = entry;
	}
	w = parseDecimalSize(width, true);
	h = parseDecimalSize(height, true);
	if (w === false || h === false || !(w[0] > 0) || !(h[0] > 0)) return false;
	/*固定像素不足 0.5px 会四舍五入成 0，预览永远无法显示，直接视为非法项*/
	if ((!w[1] && w[0] < 0.5) || (!h[1] && h[0] < 0.5)) return false;
	return [width, height];
}

/*mobilePreview 的自动跟随语义: 初始化归一化与运行时回退共用同一判断*/
function isMobilePreviewAuto(value) {
	return value === true || normalizeLowerText(value) === "auto";
}

/*当前布局使用的预览配置: PC 用全局 preview; 移动端 mobilePreview 为 auto 时跟随全局, false 关闭, 数组则用自己的配置*/
function previewBaseFor(arg, mobileLayout) {
	let globalBase;
	if (!arg) return false;
	globalBase = arg._spBasePreview !== undefined ? arg._spBasePreview : arg.preview;
	if (!mobileLayout) return globalBase;
	const mobilePreview = arg.mobilePreview;
	if (isArray(mobilePreview)) return mobilePreview;
	if (mobilePreview === false) return false;
	if (isMobilePreviewAuto(mobilePreview)) return globalBase;
	/*初始化时已归一成数组；运行期直接改参数（未归一）时归一一次写回，避免每次布局生成新基准导致重复重建预览*/
	arg.mobilePreview = normalizePreview(mobilePreview);
	return arg.mobilePreview;
}

/*当前布局是否有可用的预览配置*/
function hasPreviewBase(base) {
	return isArray(base) && base.length > 0;
}

function previewEnabled(arg, mobileLayout) {
	return hasPreviewBase(previewBaseFor(arg, mobileLayout));
}

/*预览是否可见：无 DOM 或已隐藏都视为未开启，拖动逐帧与布局/旋转共用同一判断*/
function previewVisible(preview) {
	return !!(preview.dom && preview.dom.style.display !== "none");
}

/*即时预览配置: 统一成原始尺寸 pair 数组, 非法项跳过, false 保留; 非数组视为一张正方形预览*/
function normalizePreview(value) {
	const list = [];
	let pair;
	let i;
	if (value === false) return false;
	if (!isArray(value)) {
		pair = previewSize(value);
		return pair ? [pair] : [];
	}
	for (i = 0; i < value.length; i++) {
		pair = previewSize(value[i]);
		if (pair) list.push(pair);
	}
	return list;
}

/*深拷贝预览配置/像素 pair 数组：pair 逐项复制，非数组原样返回*/
function clonePreview(value) {
	const list = [];
	let i;
	if (!isArray(value)) return value;
	for (i = 0; i < value.length; i++) {
		list.push(isArray(value[i]) ? value[i].slice(0) : value[i]);
	}
	return list;
}

/*单个预览尺寸值转像素：百分比按挂载容器宽度换算，数字原样，四舍五入；非法值返回 0*/
function resolvePreviewPixel(value, containerWidth) {
	const number = positiveNumberOr(value, 0);
	return isPercentSize(value) ?
		Math.round(containerWidth * number / 100) : Math.round(number);
}

/*解析成像素 pair: 百分比 = 挂载容器宽度 x p / 100, 宽高都以挂载容器宽度为基准; 数字原样; 四舍五入*/
function resolvePreviewEntry(entry, containerWidth) {
	const pair = previewSize(entry);
	let width;
	let height;
	if (!pair) return false;
	width = resolvePreviewPixel(pair[0], containerWidth);
	height = resolvePreviewPixel(pair[1], containerWidth);
	if (!(width > 0) || !(height > 0)) return false;
	return [width, height];
}

/*预览排列：对已解析成像素的尺寸做换列计算，纯函数，不读配置、不解析百分比。
 先在一列里从上到下放，超过可用高度时换到右侧新的一列继续。
 previewBorder 为单格白边框占用的总宽度(桌面 2pxx2=4, 移动端 1pxx2=2)*/
function layoutPreviewSizes(sizes, limit, previewBorder) {
	const gap = PREVIEW_GAP;
	let colWidth = 0;
	let colHeight = 0;
	let totalWidth = 0;
	let columns = 0;
	let maxColHeight = 0;
	let outerW;
	let outerH;
	let need;
	let i;
	for (i = 0; i < sizes.length; i++) {
		outerW = sizes[i][0] + previewBorder;
		outerH = sizes[i][1] + previewBorder;
		need = colHeight > 0 ? colHeight + gap + outerH : outerH;
		if (colHeight > 0 && limit > 0 && need > limit) {
			/*当前列放不下：结算这一列，从右侧新列重新往下放*/
			totalWidth += (columns > 0 ? gap : 0) + colWidth;
			if (colHeight > maxColHeight) maxColHeight = colHeight;
			columns++;
			colWidth = outerW;
			colHeight = outerH;
		} else {
			if (outerW > colWidth) colWidth = outerW;
			colHeight = need;
		}
	}
	if (colHeight > 0) {
		totalWidth += (columns > 0 ? gap : 0) + colWidth;
		if (colHeight > maxColHeight) maxColHeight = colHeight;
		columns++;
	}
	return {
		width: totalWidth,
		height: limit > 0 ? limit : maxColHeight,
		contentHeight: maxColHeight,
		columns: columns,
		sizes: sizes
	};
}

/*把预览配置解析成像素 pair 列表；baseWidth 为挂载容器宽度（百分比基准）*/
function resolvePreviewList(preview, baseWidth) {
	const sizes = [];
	let entry;
	let i;
	if (!isArray(preview)) return sizes;
	for (i = 0; i < preview.length; i++) {
		entry = resolvePreviewEntry(preview[i], baseWidth);
		if (entry) sizes.push(entry);
	}
	return sizes;
}

/*预览像素解析缓存：键是「配置引用 + 基准宽度」，
  同一份配置在同一基准宽下只解析一次，响应式每轮不再重复解析百分比与字符串。
  缓存存解析结果，调用方要裁剪时自行拷贝，避免原地改写污染缓存*/
function previewPixelsCache(instance, preview, baseWidth) {
	const arg = instance && instance.arg;
	let cache;
	let result;
	if (!arg || !isArray(preview)) return [];
	cache = arg._spPreviewPixels;
	if (cache && cache.base === preview && cache.width === baseWidth) return cache.result;
	result = resolvePreviewList(preview, baseWidth);
	arg._spPreviewPixels = { base: preview, width: baseWidth, result: result };
	return result;
}

/*预览单格白边框占用的总宽度: 移动端 1pxx2, 桌面 2pxx2*/
function previewBorderWidth(mobileLayout) {
	return mobileLayout ? 2 : 4;
}

/*按 width x numerator / denominator 等比缩小一组像素尺寸, 最小 1px; 返回新数组, 不改输入*/
function scalePreviewSizes(sizes, numerator, denominator) {
	const list = [];
	let i;
	for (i = 0; i < sizes.length; i++) {
		list.push([
			Math.max(1, Math.floor(sizes[i][0] * numerator / denominator)),
			Math.max(1, Math.floor(sizes[i][1] * numerator / denominator))
		]);
	}
	return list;
}

/*像素尺寸按宽度预算缩小（原地改写），最多尝试 5 次；返回最终排列结果。
   预览已解析、单格已封顶时使用，调用方直接复用 sizes 作为最终预览尺寸*/
function shrinkPreviewToWidth(sizes, maxWidth, limit, previewBorder) {
	let layout = layoutPreviewSizes(sizes, limit, previewBorder);
	let scale;
	let attempt = 0;
	while (maxWidth > 0 && layout.width > maxWidth && attempt < 5) {
		scale = Math.min(0.95, maxWidth / layout.width);
		for (let i = 0; i < sizes.length; i++) {
			sizes[i][0] = Math.max(1, Math.floor(sizes[i][0] * scale));
			sizes[i][1] = Math.max(1, Math.floor(sizes[i][1] * scale));
		}
		layout = layoutPreviewSizes(sizes, limit, previewBorder);
		attempt++;
	}
	return layout;
}

/*预览排列: maxHeight 为可用高度(截图区高度), baseWidth 为百分比基准(挂载容器宽度);
  返回整体占位宽高和解析后的像素尺寸。移动端白边框 1px, 桌面 2px, 占位宽度按同一值计算*/
function previewLayout(arg, baseWidth, maxHeight) {
	const limit = maxHeight > 0 ? maxHeight : (safeParseFloat(arg.scopeHeight) || 0);
	return layoutPreviewSizes(resolvePreviewList(arg.preview, baseWidth), limit, previewBorderWidth(arg.mobileUI));
}

/*预览单格宽高上限: 超过上限的按上限裁掉(预览上限为 (容器宽度 - 特效区宽度) x PREVIEW_MAX_RATIO)*/
function capPreviewSizes(sizes, maxSize) {
	let i;
	let cap;
	if (!(maxSize > 0)) return sizes;
	cap = Math.max(1, Math.round(maxSize));
	for (i = 0; i < sizes.length; i++) {
		if (sizes[i][0] > maxSize) sizes[i][0] = cap;
		if (sizes[i][1] > maxSize) sizes[i][1] = cap;
	}
	return sizes;
}

/*截图区优先：按设定宽高给截图区留够位置，预览只能用剩下的宽度。
   从配置尺寸开始等比缩小，取放得下的最大尺寸（优先一列上下排，超过高度上限才换到右侧新列）*/
function fitPreviewToSpace(sizes, available, limit, previewBorder) {
	let scaled;
	let layout;
	let low = 1;
	let high = 9999;
	let best = false;
	let mid;
	if (!(available > 0) || !sizes.length) return false;
	layout = layoutPreviewSizes(sizes, limit, previewBorder);
	if (layout.width <= available) return layout;
	/*缩得越小排列越窄: 二分找「宽度 ≤ 可用宽度」的最大缩放比例(0.01% 精度),
	   避免按固定步长递减时跳过刚好放得下的尺寸，白白空出 1~2px*/
	while (low <= high) {
		mid = (low + high) >> 1;
		scaled = scalePreviewSizes(sizes, mid, 10000);
		layout = layoutPreviewSizes(scaled, limit, previewBorder);
		if (layout.width <= available) {
			best = layout;
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}
	return best;
}

/*按截图区宽高与可用总宽度给预览找剩余空间：截图区小于 room 才尝试，可用宽度取宽高余量较小值*/
function fitPreviewBesideScope(sizes, scopeWidth, scopeHeight, room, previewBorder) {
	if (scopeWidth >= room || scopeHeight >= room) return false;
	return fitPreviewToSpace(
		sizes,
		Math.min(room - scopeWidth, room - scopeHeight),
		scopeHeight,
		previewBorder
	);
}

/*设定尺寸本身占满可用宽度(例如 100% / auto)时的排版:
   预览换列取决于截图区高度，截图区高度又取决于预览宽度，从设定高度起算，迭代到尺寸稳定。
   先按设定高度初排，再按最终高度收尾；只缩不放，保证预览占位和截图区预留宽度一致*/
function fitPreviewScope(pixels, baseWidth, baseHeight, containerWidth, chromeWidth, previewBorder) {
	let layout;
	let size;
	let preview;
	let sizes;
	let next;
	if (!pixels || !pixels.length) return { preview: [], size: false, layout: false };
	const room = Math.max(0, containerWidth - chromeWidth);
	const budget = Math.max(0, room - MIN_SCOPE_WIDTH);
	const wantWidth = resolveScopeValue(baseWidth, containerWidth);
	let limit = resolveScopeSizeFromWidth(baseWidth, baseHeight, wantWidth, room).height;
	for (let pass = 0; pass < 4; pass++) {
		sizes = clonePreview(pixels);
		layout = shrinkPreviewToWidth(sizes, budget, limit, previewBorder);
		preview = sizes;
		size = resolveScopeSizeFromWidth(baseWidth, baseHeight, wantWidth, Math.max(0, room - layout.width));
		if (size.height === limit) break;
		limit = size.height;
	}
	/*收尾：按最终高度重新排列并按新宽度重算，沿用上一轮的尺寸继续缩，重复到尺寸稳定*/
	for (let pass = 0; pass < 6; pass++) {
		layout = shrinkPreviewToWidth(sizes, budget, size.height, previewBorder);
		preview = sizes;
		next = resolveScopeSizeFromWidth(baseWidth, baseHeight, wantWidth, Math.max(0, room - layout.width));
		if (next.width === size.width && next.height === size.height) {
			size = next;
			break;
		}
		size = next;
	}
	return { preview: preview, size: size, layout: layout };
}

/*预览尺寸是否已是像素：每一项都必须是「宽高两个纯整数且为正数」。
  带百分号的配置必须按容器宽度换算，不能当像素直接用；
  非整数是原始配置（解析时要四舍五入），也必须走解析路径；
  项里多于两个值时解析路径会归一成宽高两项，这里不归一就不能当像素用；
  响应式末尾 arg.preview 已写成像素，走这里直接排列，省掉一轮解析*/
function isPreviewPixelList(value) {
	let i;
	let part;
	if (!isArray(value)) return false;
	for (i = 0; i < value.length; i++) {
		if (!isArray(value[i])) return false;
		if (value[i].length !== 2) return false;
		for (part = 0; part < 2; part++) {
			const item = value[i][part];
			if (!isNumber(item)) return false;
			if (Math.floor(item) !== item) return false;
			if (!(item > 0)) return false;
		}
	}
	return true;
}

/*把排列结果写到预览 DOM: 宽度、高度没变时不重复写样式; 返回占位宽度。
  arg.preview 在排列时已是像素尺寸，直接排；不是像素（仍是原始配置）时按配置解析，
  此处没有百分比基准宽度，百分比项解析不出尺寸*/
function applyPreviewLayout(preview, arg) {
	const pixels = arg.preview;
	const layout = isPreviewPixelList(pixels) ?
		layoutPreviewSizes(pixels, safeParseFloat(arg.scopeHeight) || 0, previewBorderWidth(arg.mobileUI)) :
		previewLayout(arg, 0);
	const width = layout.width > 0 ? layout.width + "px" : "";
	const height = layout.height > 0 ? layout.height + "px" : "";
	setStyleSize(preview.dom, width, height);
	preview.domWidth = layout.width;
	return layout;
}

/*预览 DOM 跟随当前布局配置: PC 用全局 preview, 移动端按 mobilePreview 覆盖;
  配置变化时重建节点，配置没变时复用，避免切换断点后预览数量对不上*/
function syncPreviewDom(instance, arg) {
	const preview = instance._preview;
	const base = previewBaseFor(arg, !!arg.mobileUI);
	const enabled = hasPreviewBase(base);
	const previewCount = isArray(arg.preview) ? arg.preview.length : 0;
	const domCount = preview.domimg ? preview.domimg[1] : previewCount;
	let source = false;
	let image;
	let state;
	if (preview.dom && (!enabled || instance._previewBase !== base || domCount !== previewCount)) {
		/*重建前记住当前预览图地址, GIF / 特效后的地址也能沿用*/
		image = preview.dom.getElementsByTagName("img")[0];
		if (image && image.src && image.src !== BLANK_IMAGE) source = image.src;
		removeNode(preview.dom);
		clearPreviewDomRefs(preview);
		resetPreviewCaches(preview);
	}
	instance._previewBase = base;
	if (!enabled || !previewCount || preview.dom) return;
	preview.run(arg, instance);
	/*重建时可能还没有预览参数对象（例如首次在关闭预览的布局载图），按当前几何现建一份*/
	/*重建后图片节点是全新的: 旋转中的预览必须重写 rotate / translate, 否则跨断点后预览退回未旋转画面*/
	state = applyPreviewContentState(previewStateFor(instance, true), instance, undefined, source);
	preview.handle(state, true, arg);
}

/*预览 DOM 创建或重建后按同一容器宽度立即重排一轮；返回 true 表示已重新进入布局*/
function restartAfterPreviewSync(instance, containerWidth, retry, oldPreviewDom) {
	if (!instance._preview.dom || instance._preview.dom === oldPreviewDom) return false;
	instance.ResponsiveLayout(containerWidth, retry);
	return true;
}

/*预览图包：包与预览地址成对保存，只有地址仍对得上时才视为当前预览图包，换图后不会拿到旧包。
  source 保持原样(Blob / File / base64 / URL), 这里只存引用, 不做编码或格式转换*/
function setPreviewPackage(html5, source, url) {
	if (!html5 || !url) return;
	source = source || url;
	const pack = html5.previewPackage;
	if (pack) {
		pack.source = source;
		pack.url = url;
		return;
	}
	html5.previewPackage = {
		source: source,
		url: url
	};
}

/*确认预览地址有对应的包：没有包或地址已变化时退回地址本身，同样不做转换*/
function ensurePreviewPackage(html5, url) {
	if (!html5 || !url) return;
	if (!html5.previewPackage || html5.previewPackage.url !== url) setPreviewPackage(html5, url, url);
}

/*当前预览图包: 地址对得上返回记录的 Blob / File / base64 / URL, 对不上时原样返回当前预览地址*/
function currentPreviewPackage(instance, url) {
	const img = instance && instance.arg && instance.arg.ImgMain;
	const pack = instance && instance.HTML5 && instance.HTML5.previewPackage;
	if (pack) {
		if (pack.url === url) return pack.source;
		/*压缩后的预览地址可能只写在 ImgMain.src 上(如远端 GIF), 同样按地址匹配*/
		if (img && pack.url === img.src) return pack.source;
	}
	return url || false;
}

/*当前原图包：优先压缩前记录的原图，其次 GIF 原文件/原地址；没有独立原图时与预览图包是同一张图*/
function currentOriginalPackage(instance, previewPackage) {
	const html5 = instance && instance.HTML5;
	if (html5 && html5.originalPackage) return html5.originalPackage;
	if (instance && instance._gifSource) return instance._gifSource;
	if (instance && instance._gifRemoteUrl) return instance._gifRemoteUrl;
	return previewPackage;
}

/*右侧预览可用的原图地址: 静态图取已登记的原图地址, GIF 优先远端原地址, 本地 GIF 按需复用/创建唯一 objectURL*/
function originalPreviewUrl(instance) {
	const html5 = instance.HTML5;
	if (html5.originalSource) return html5.originalSource;
	if (instance._gifRemoteUrl) return instance._gifRemoteUrl;
	const gifSource = instance._gifSource;
	if (!gifSource) return false;
	let originalUrl = instance._gifOriginalObjectUrl;
	if (!originalUrl) {
		originalUrl = createBlobUrl(urlApiOf(html5), gifSource);
		instance._gifOriginalObjectUrl = originalUrl;
	}
	return originalUrl || false;
}

const EXTERNAL_PREVIEW_CLASS = "shearphoto-external-preview";
const PREVIEW_TILE_CLASS = "shearphoto-preview-tile";
const PREVIEW_CLIP_CLASS = "shearphoto-preview-clip";
const PREVIEW_TILE_SELECTOR = "." + PREVIEW_TILE_CLASS;
const PREVIEW_CLIP_SELECTOR = "." + PREVIEW_CLIP_CLASS;

/*预览实际显示的图片地址: 默认/指定 preview 用当前编辑图; original 且无生效特效时切原图,
  有特效时仍显示当前特效图；右侧预览与外部预览共用，source 缺省取右侧 previewSource*/
function previewDisplayUrl(instance, imageSource, sourceMode) {
	const arg = instance.arg;
	const source = sourceMode === undefined ? arg.previewSource : sourceMode;
	if (source !== "original" || instance.HTML5._effectName) return imageSource || currentPreviewImageUrl(instance);
	return originalPreviewUrl(instance) || imageSource || currentPreviewImageUrl(instance);
}

/*当前编辑预览图地址: 优先 run/特效记录的原始字符串，再兜底主图当前 src*/
function currentPreviewImageUrl(instance) {
	const arg = instance.arg;
	if (instance._previewImgUrl) return instance._previewImgUrl;
	if (instance.runImgUrl && isString(instance.runImgUrl[0]) && instance.runImgUrl[0]) return instance.runImgUrl[0];
	if (arg.ImgMain && isString(arg.ImgMain.src) && arg.ImgMain.src) return arg.ImgMain.src;
	return false;
}

/*外部预览尺寸配置: 缺省/空串/auto 表示铺满容器；其余只接受正数/纯数字串/百分比*/
function normalizeExternalPreviewSize(value) {
	if (value == null) return "auto";
	if (isString(value) && !trimText(value)) return "auto";
	return normalizeScopeValue(value);
}

/*把外部预览尺寸配置换算成像素：百分比相对容器宽/高，auto 取容器对应尺寸*/
function resolveExternalPreviewDimension(setting, base) {
	if (setting === "auto") return base > 0 ? Math.round(base) : 0;
	if (isString(setting)) return base > 0 ? Math.round(base * safeParseFloat(setting) / 100) : 0;
	return setting;
}

/*判断外部预览容器是否仍在文档中：不支持 isConnected 时回退 ownerDocument 查询*/
function externalPreviewContainerAttached(container) {
	if (!container) return false;
	if (isBoolean(container.isConnected)) return container.isConnected;
	const root = container.ownerDocument && container.ownerDocument.documentElement;
	return !root || !isFunction(root.contains) || root.contains(container);
}

/*量容器内容区尺寸：clientWidth/clientHeight 含 padding，扣除后再按百分比或 auto 计算预览尺寸*/
function measureExternalPreviewContainer(container) {
	let width = safeParseFloat(container.clientWidth);
	let height = safeParseFloat(container.clientHeight);
	let rect;
	let style;
	if (!(width > 0) || !(height > 0)) {
		if (isFunction(container.getBoundingClientRect)) {
			rect = container.getBoundingClientRect();
			if (!(width > 0)) width = safeParseFloat(rect && rect.width);
			if (!(height > 0)) height = safeParseFloat(rect && rect.height);
		}
	}
	if (!(width > 0)) width = safeParseFloat(container.offsetWidth);
	if (!(height > 0)) height = safeParseFloat(container.offsetHeight);
	style = computedStyleOf(container);
	if (style) {
		width = Math.max(0, width - horizontalPadding(style));
		height = Math.max(0, height - positiveCssNumber(style.paddingTop) - positiveCssNumber(style.paddingBottom));
	}
	return [width, height];
}

/*外部预览是否固定像素宽高：固定尺寸不依赖容器布局，可跳过 resize 监听与测量*/
function isFixedExternalPreviewSize(widthSetting, heightSetting) {
	return isNumber(widthSetting) && isNumber(heightSetting);
}

/*量容器并换算出有效外框尺寸：供创建、显示与响应式同步共用，无效返回 false*/
function resolveExternalPreviewFrame(container, widthSetting, heightSetting) {
	if (isFixedExternalPreviewSize(widthSetting, heightSetting)) return [widthSetting, heightSetting];
	const size = measureExternalPreviewContainer(container);
	const outerW = resolveExternalPreviewDimension(widthSetting, size[0]);
	const outerH = resolveExternalPreviewDimension(heightSetting, size[1]);
	return hasValidSize(outerW, outerH) ? [outerW, outerH] : false;
}

/*量外部预览外框：同容器隐藏态临时恢复 display 参与测量，失败藏回，成功清除隐藏标记*/
function resolveExternalPreviewFrameFor(ext, container, widthSetting, heightSetting) {
	const tempRestore = !!(ext && ext.status === "hidden" && ext.container === container);
	let frame;
	if (tempRestore) setExternalPreviewContainerDisplay(container, ext.containerDisplay);
	frame = resolveExternalPreviewFrame(container, widthSetting, heightSetting);
	if (tempRestore) {
		if (frame) ext.displayHidden = false;
		else setExternalPreviewContainerDisplay(container, "none");
	}
	return frame;
}

/*应用外部预览外框尺寸：无边框，宽高即用户传入尺寸*/
function applyExternalPreviewFrame(ext, outerW, outerH) {
	if (ext.outerWidth === outerW && ext.outerHeight === outerH) return false;
	ext.outerWidth = outerW;
	ext.outerHeight = outerH;
	ext.sizes = [[outerW, outerH]];
	const view = ext.view;
	if (view) {
		setStyleSize(view.dom, outerW + "px", outerH + "px");
	}
	return true;
}

/*恢复外部预览图片定位基础样式：清空图片样式后重新补回，保证容器裁剪仍然生效*/
function applyExternalPreviewImageStyle(img) {
	img.style.position = "absolute";
	img.style.left = "0";
	img.style.top = "0";
	img.style.display = "block";
	img.style.margin = "0";
	img.style.padding = "0";
	img.style.borderStyle = "none";
	img.style.maxWidth = "none";
	img.style.maxHeight = "none";
}

/*创建外部预览 DOM：只生成裁剪容器与单个图片，不带边框和多余包裹标签*/
function buildExternalPreviewView(ext, container) {
	const dom = document.createElement("div");
	dom.className = EXTERNAL_PREVIEW_CLASS;
	dom.setAttribute("aria-hidden", "true");
	dom.style.position = "relative";
	dom.style.overflow = "hidden";
	dom.style.boxSizing = "border-box";
	setStyleSize(dom, ext.outerWidth + "px", ext.outerHeight + "px");
	dom.style.margin = "0";
	dom.style.padding = "0";
	dom.style.borderStyle = "none";
	dom.style.maxWidth = "none";
	dom.style.maxHeight = "none";
	const img = document.createElement("img");
	img.alt = "";
	applyExternalPreviewImageStyle(img);
	dom.appendChild(img);
	container.appendChild(dom);
	const view = {
		dom: dom,
		domimg: [[img], 1],
		_clipNodes: [],
		clipRoot: true,
		WH: []
	};
	resetPreviewCaches(view);
	return view;
}

/*写外部预览容器 display：复用样式变更判断，hide/show/更新临时恢复共用，容器缺少 style 时跳过*/
function setExternalPreviewContainerDisplay(container, display) {
	if (container.style) setStyleIfChanged(container, "display", display);
}

/*恢复被 hide 隐藏的用户容器 display*/
function restoreExternalPreviewContainer(ext) {
	if (!ext.displayHidden) return;
	setExternalPreviewContainerDisplay(ext.container, ext.containerDisplay);
	ext.displayHidden = false;
}

/*统一更新外部预览状态与可见计数：隐藏/显示/删除/销毁共用*/
function setExternalPreviewStatus(instance, ext, status) {
	const wasVisible = ext.status === "visible";
	const nowVisible = status === "visible";
	if (wasVisible !== nowVisible) {
		instance._extVisibleCount = nowVisible ? instance._extVisibleCount + 1 : instance._extVisibleCount - 1;
	}
	ext.status = status;
}

function releaseExternalPreviewView(instance, ext) {
	const view = ext.view;
	stopExternalPreviewResize(ext);
	if (view) {
		/*删除节点前清空图片地址；后续 resetPreviewState 会统一清缓存与运行态引用*/
		clearPreviewImageNodes(view);
		removeNode(view.dom);
		resetPreviewState(view);
		instance._extViewCount -= 1;
	}
	ext.view = false;
	ext.round = false;
	ext.roundEl = false;
	ext.state = {};
	restoreExternalPreviewContainer(ext);
}

/*销毁全部外部预览：释放所有视图、运行态和容器引用*/
function destroyExternalPreview(instance) {
	const list = instance._extPreviews;
	let i;
	let target;
	if (!list) return;
	for (i = 0; i < list.length; i++) {
		target = list[i];
		releaseExternalPreviewView(instance, target);
		target.container = false;
		target.containerSpec = false;
	}
	instance._extVisibleCount = 0;
	instance._extViewCount = 0;
	instance._extPreviews = false;
}

/*单条外部预览是否处于可见状态：右侧预览关闭不影响这里，拖动/布局仍需刷新*/
function externalPreviewVisible(ext) {
	return ext.status === "visible";
}

/*当前是否存在任意可见外部预览：由可见计数 O(1) 判断，高频入口直接短路*/
function hasVisibleExternalPreview(instance) {
	return instance._extVisibleCount > 0;
}

/*外部预览图片置空：图片释放/切换前清掉 src 与节点样式，保留容器与预览壳*/
function clearExternalPreviewImage(ext) {
	const view = ext.view;
	const state = ext.state;
	if (clearPreviewImageNodes(view)) resetPreviewCaches(view);
	/*清空 cssText 会同时清掉定位样式，重新补回外部预览图片的绝对定位基础*/
	applyExternalPreviewImageStyle(view.domimg[0][0]);
	/*清掉运行态里的图源、旋转与渲染上下文引用，避免隐藏/删除后残留*/
	state.imgUrl = false;
	state.styleR = false;
	state.R = false;
	state.HTML3D = false;
}

/*切图/清理前清空全部外部预览图片：保留容器与预览壳，释放上一张图留在预览节点/运行态里的引用*/
function clearExternalPreviewImages(instance) {
	if (!(instance._extViewCount > 0)) return;
	for (let i = 0; i < instance._extPreviews.length; i++) {
		if (instance._extPreviews[i].view) clearExternalPreviewImage(instance._extPreviews[i]);
	}
}

/*预览基准宽高是否有效：外部预览刷新与旋转同步共用*/
function previewWHReady(wh) {
	return isArray(wh) && hasValidSize(wh[0], wh[1]);
}

/*截框几何是否就绪：右侧预览与外部预览渲染前共用*/
function previewCropGeometryReady(instance) {
	return instance.formAllW > 0 && instance.formAllH > 0 && isNumber(instance.ImgDomL) && isNumber(instance.ImgDomT);
}

/*刷新单条外部预览内容：调用方保证可见，复用右侧预览的状态、图源、旋转、尺寸与渲染 helper*/
function refreshExternalPreview(ext, instance, TF, syncWH, rotation) {
	const arg = instance.arg;
	const view = ext.view;
	syncPreviewRoundClass(view.dom, EXTERNAL_PREVIEW_CLASS, arg, ext);
	if (syncWH) {
		syncPreviewWHFor(instance, view);
		if (!previewWHReady(view.WH)) {
			setPreviewWHFor(view, Math.max(1, Math.round(instance.artworkW || instance.ImgWidth || 1)), Math.max(1, Math.round(instance.artworkH || instance.ImgHeight || 1)));
		}
	} else if (!previewWHReady(view.WH)) {
		clearExternalPreviewImage(ext);
		return;
	}
	if (!previewCropGeometryReady(instance) || !(instance.ImgWidth > 0) || !(instance.ImgHeight > 0)) {
		clearExternalPreviewImage(ext);
		return;
	}
	const state = applyPreviewContentState(writePreviewState(ext.state, instance, TF), instance, ext.source, false, rotation);
	renderPreviewNodes(view, instance, arg, ext.sizes, state);
}

/*刷新全部可见外部预览：拖动、响应式、旋转与钩子共用；旋转时复用右侧预览基准宽高*/
function refreshVisibleExternalPreviews(instance, TF, syncWH, rotation) {
	const list = instance._extPreviews;
	const sharedWH = rotation ? instance._preview.WH : false;
	const sharedReady = previewWHReady(sharedWH);
	let i;
	let ext;
	for (i = 0; i < list.length; i++) {
		ext = list[i];
		if (!externalPreviewVisible(ext)) continue;
		if (sharedReady) setPreviewWHFor(ext.view, sharedWH[0], sharedWH[1]);
		refreshExternalPreview(ext, instance, TF, syncWH, rotation);
	}
}

/*外部预览容器尺寸变化回调是否仍需同步：隐藏、删除与销毁后不再执行*/
function externalPreviewResizeActive(ext, instance) {
	return externalPreviewVisible(ext) && !instance._destroyed;
}

/*外部预览容器尺寸变化监听：仅监听非固定尺寸的可见预览，回调同步百分比/auto 尺寸*/
function observeExternalPreviewResize(ext, instance) {
	if (!isFunction(window.ResizeObserver)) return;
	if (isFixedExternalPreviewSize(ext.widthSetting, ext.heightSetting)) {
		stopExternalPreviewResize(ext);
		return;
	}
	if (!ext.resizeObserver) {
		const this_ = instance;
		/*ResizeObserver 回调只排队到下一帧，避免回调里写样式触发下一轮通知或强制重排*/
		ext.resizeStage = function() {
			ext.resizeRaf = 0;
			if (!externalPreviewResizeActive(ext, this_)) return;
			syncExternalPreviewLayout(ext, this_);
		};
		ext.resizeObserver = new window.ResizeObserver(function() {
			if (!externalPreviewResizeActive(ext, this_) || ext.resizeRaf) return;
			if (!requestFrame) {
				ext.resizeStage();
				return;
			}
			ext.resizeRaf = requestFrame(ext.resizeStage);
		});
	}
	if (ext.resizeTarget !== ext.container) {
		if (ext.resizeTarget) ext.resizeObserver.unobserve(ext.resizeTarget);
		ext.resizeObserver.observe(ext.container);
		ext.resizeTarget = ext.container;
	}
}

/*停止并释放外部预览容器尺寸监听：隐藏、删除、销毁与改为固定尺寸共用*/
function stopExternalPreviewResize(ext) {
	if (ext.resizeObserver) {
		ext.resizeObserver.disconnect();
		ext.resizeObserver = false;
	}
	cancelFrameRef(ext, "resizeRaf");
	ext.resizeStage = null;
	ext.resizeTarget = false;
}

/*单条外部预览宽高随容器尺寸更新：百分比/auto 使用，固定像素直接跳过*/
function syncExternalPreviewLayout(ext, instance) {
	let frame;
	if (isFixedExternalPreviewSize(ext.widthSetting, ext.heightSetting)) return;
	frame = resolveExternalPreviewFrame(ext.container, ext.widthSetting, ext.heightSetting);
	if (frame && applyExternalPreviewFrame(ext, frame[0], frame[1])) refreshExternalPreview(ext, instance, true, true);
}

/*同步全部可见外部预览布局：隐藏/删除的预览不测量不刷新*/
function syncVisibleExternalPreviewLayouts(instance) {
	const list = instance._extPreviews;
	let i;
	for (i = 0; i < list.length; i++) {
		if (externalPreviewVisible(list[i])) syncExternalPreviewLayout(list[i], instance);
	}
}

/*隐藏单条外部预览容器：记住原 inline display，show 时恢复*/
function hideExternalPreview(ext, instance) {
	if (ext.status === "deleted") return false;
	if (ext.status === "hidden") return true;
	stopExternalPreviewResize(ext);
	ext.containerDisplay = ext.container.style ? ext.container.style.display : "";
	ext.displayHidden = true;
	setExternalPreviewContainerDisplay(ext.container, "none");
	setExternalPreviewStatus(instance, ext, "hidden");
	return true;
}

/*确保外部预览视图存在且挂在目标容器：首次创建计入视图数，容器变化时迁移节点*/
function ensureExternalPreviewView(ext, instance, container) {
	if (!ext.view) {
		ext.view = buildExternalPreviewView(ext, container);
		instance._extViewCount += 1;
	} else if (ext.view.dom.parentNode !== container) {
		container.appendChild(ext.view.dom);
	}
}

/*挂载并显示外部预览：统一恢复旧容器、绑定目标容器、应用尺寸、建视图、更新状态并刷新内容*/
function activateExternalPreview(ext, instance, container, frame) {
	restoreExternalPreviewContainer(ext);
	ext.container = container;
	applyExternalPreviewFrame(ext, frame[0], frame[1]);
	ensureExternalPreviewView(ext, instance, container);
	setExternalPreviewStatus(instance, ext, "visible");
	observeExternalPreviewResize(ext, instance);
	refreshExternalPreview(ext, instance, true, true);
}

/*解析要显示的外部预览容器：当前选择器未命中或原容器已脱离文档时，按原容器 id 跟随同 id 新元素*/
function resolveExternalPreviewShowContainer(ext) {
	const container = resolveContainerElement(ext.containerSpec);
	const target = container || ext.container;
	if (externalPreviewContainerAttached(container)) return container;
	if (target && isString(target.id) && target.id && document.getElementById) {
		const byId = document.getElementById(target.id);
		if (externalPreviewContainerAttached(byId)) return byId;
	}
	return target;
}

/*显示单条外部预览：从隐藏容器或删除状态重新挂回界面；可见但容器已脱离文档时重新解析迁移*/
function showExternalPreview(ext, instance) {
	let container;
	let frame;
	if (ext.status === "visible" && externalPreviewContainerAttached(ext.container)) return true;
	container = resolveExternalPreviewShowContainer(ext);
	if (!externalPreviewContainerAttached(container)) return false;
	frame = resolveExternalPreviewFrameFor(ext, container, ext.widthSetting, ext.heightSetting);
	if (!frame) return false;
	activateExternalPreview(ext, instance, container, frame);
	return true;
}

/*删除单条外部预览界面：移除生成节点并恢复容器，配置保留供 show 恢复*/
function deleteExternalPreview(ext, instance) {
	if (ext.status === "deleted") return false;
	releaseExternalPreviewView(instance, ext);
	setExternalPreviewStatus(instance, ext, "deleted");
	return true;
}

/*按已解析容器查找已有外部预览：同容器或同 id 对应的当前元素视为同一预览*/
function findExternalPreview(instance, container, containerSpec) {
	const list = instance._extPreviews;
	let i;
	let ext;
	if (!list) return false;
	for (i = 0; i < list.length; i++) {
		ext = list[i];
		if (ext.container === container || ext.containerSpec === containerSpec) return ext;
		if (container && resolveContainerElement(ext.containerSpec) === container) return ext;
		if (container && ext.container && isString(ext.container.id) && ext.container.id && ext.container.id === container.id) return ext;
	}
	return false;
}

/*解析外部预览动作名：仅接受 delete / hide / show，忽略大小写与首尾空白*/
function resolveExternalPreviewAction(value) {
	if (!isString(value)) return false;
	const action = normalizeLowerText(value);
	return action === "delete" || action === "hide" || action === "show" ? action : false;
}

/*对单条外部预览执行动作：单参数与按容器双参数共用*/
function applyExternalPreviewAction(ext, instance, action) {
	if (action === "delete") return deleteExternalPreview(ext, instance);
	if (action === "hide") return hideExternalPreview(ext, instance);
	return showExternalPreview(ext, instance);
}

/*按容器单独控制外部预览：hide/show/delete 只作用于指定容器对应的一条预览*/
function runExternalPreviewAction(instance, containerSpec, actionValue) {
	const action = resolveExternalPreviewAction(actionValue);
	if (!action) return false;
	const container = resolveContainerElement(containerSpec);
	const ext = findExternalPreview(instance, container, containerSpec);
	return ext ? applyExternalPreviewAction(ext, instance, action) : false;
}

/*创建或更新外部预览：同容器复用更新，不同容器追加，可同时存在多个外部预览*/
function createOrUpdateExternalPreview(instance, options) {
	const container = resolveContainerElement(options.container);
	if (!container || !isFunction(container.appendChild)) return false;
	const widthSetting = normalizeExternalPreviewSize(options.width);
	const heightSetting = normalizeExternalPreviewSize(options.height);
	if (widthSetting === false || heightSetting === false) return false;
	const source = normalizePreviewSource(options.previewSource, "original");
	const oldExt = findExternalPreview(instance, container, options.container);
	const frame = resolveExternalPreviewFrameFor(oldExt, container, widthSetting, heightSetting);
	if (!frame) return false;
	const ext = oldExt || {
		status: "hidden",
		outerWidth: 0,
		outerHeight: 0,
		sizes: false,
		view: false,
		state: {},
		round: false,
		roundEl: false,
		displayHidden: false,
		containerDisplay: "",
		resizeObserver: false,
		resizeTarget: false,
		resizeRaf: 0,
		resizeStage: null
	};
	ext.containerSpec = options.container;
	ext.widthSetting = widthSetting;
	ext.heightSetting = heightSetting;
	ext.source = source;
	if (!oldExt) {
		if (instance._extPreviews) instance._extPreviews.push(ext);
		else instance._extPreviews = [ext];
	}
	activateExternalPreview(ext, instance, container, frame);
	return true;
}

/*“原图”特效：直接切回真原图，不重新编码、不写特效缓存。
  只读已记录的原始引用，绝不用当前特效图再生成一份“原图副本”*/
function restoreOriginalPreview(instance) {
	const html5 = instance.HTML5;
	/*有独立预览 Blob(双图压缩预览或强制静态 GIF 首帧)优先回到该指针; 单图无预览 Blob 时回到原图包/原图地址*/
	const url = html5.previewObjectUrl || html5.originalSource;
	if (!url) return false;
	const source = html5.previewBlob || (!html5.separateOriginal && html5.originalPackage) || url;
	/*当前预览若是特效生成的 Blob 地址，切回原图后立即释放，避免残留大图*/
	if (html5.BOLBID && html5.BOLBID !== url) releaseBlobUrl(html5);
	showEffectUrl(instance, url, source);
	return true;
}

/*截图框变化钩子缓存复位：清空去重键并释放基准图描述持有的图包引用；force 用于派发结束或销毁时跳过 active 守卫强制清理*/
function resetCropHookState(instance, force) {
	if (!force && !instance._cropHookActive) return;
	const crop = instance._cropHookCrop;
	const image = instance._cropHookImage;
	const rect = instance._cropHookRect;
	instance._cropHookKey = false;
	if (crop) {
		crop.left = crop.top = crop.width = crop.height = 0;
	}
	if (rect) {
		rect.cropWidth = rect.cropHeight = rect.cropX = rect.cropY = 0;
	}
	if (image) {
		image.cropWidth = image.cropHeight = image.cropX = image.cropY = image.originalWidth = image.originalHeight = 0;
		image.rotate = 0;
		image.effectName = "";
		image.previewPackage = false;
		image.originalPackage = false;
	}
}

/*复位裁剪运行态: 清恢复尺寸与静默标志；force 透传给钩子缓存复位，销毁时一次清完*/
function resetCropRuntimeState(instance, force) {
	instance._cropRestore = false;
	instance._cropQuiet = false;
	resetCropHookState(instance, force);
}

/*统一调用可吞异常的可选钩子：按原始参数个数调用，异常返回 undefined 不影响插件流程*/
function invokeHook(fn, instance, arg1, arg2) {
	try {
		return arguments.length > 3 ? fn.call(instance, arg1, arg2) : fn.call(instance, arg1);
	} catch (error) {
		return undefined;
	}
}

/*事件名到内部键缓存：钩子检查/派发高频路径不再重复拼字符串*/
const EVENT_KEYS = Object.create(null);
const EVENT_CROP_CHANGE = "ev:cropChange";
function eventKeyOf(name) {
	const text = String(name);
	return EVENT_KEYS[text] || (EVENT_KEYS[text] = "ev:" + text);
}

/*事件分发：先拷贝监听列表保持本轮快照；单个异常不影响其他监听器；
  回调内销毁、重选、换图、重置或重新 run 后(_loadToken 变化)立即停止剩余监听器*/
function dispatchEvent(instance, name, args, guard, guardArg) {
	let list = instance._events && instance._events[eventKeyOf(name)];
	let i;
	let canceled = false;
	if (!list || !list.length) return instance;
	const lifecycleToken = instance._loadToken;
	if (guard ? guard(instance, guardArg) : lifecycleAborted(instance, lifecycleToken)) return instance;
	list = list.slice();
	for (i = 0; i < list.length; i++) {
		try {
			if (list[i].apply(instance, args) === false) canceled = true;
		} catch (error) {
			/*单个监听器异常不影响其他监听器和插件后续流程*/
		}
		if (guard ? guard(instance, guardArg) : lifecycleAborted(instance, lifecycleToken)) break;
	}
	return canceled ? false : instance;
}

/*是否注册了指定事件的监听器：没有钩子时调用方直接跳过通知准备*/
function hasHookListener(instance, name) {
	const list = instance._events && instance._events[eventKeyOf(name)];
	return !!(list && list.length);
}

/*按 option 与剩余监听器同步 cropChange 开关：没有回调时清理裁剪钩子缓存并跳过整套裁剪钩子计算*/
function syncCropHookActive(instance) {
	const active = isFunction(instance.arg && instance.arg.cropChange) || hasHookListener(instance, "cropChange");
	if (!active && instance._cropHookActive) {
		if (instance._cropNotifying) instance._cropHookClearPending = true;
		else resetCropHookState(instance);
	}
	instance._cropHookActive = active;
}

/*事件 + option 回调统一派发：先派发实例事件，再执行 option 回调；
  两者都不存在时直接返回，回调内销毁/重选/换图/重置后立即停止后续通知。参数与原调用保持一致*/
function notifyEventAndHook(instance, name, hook, arg1, arg2) {
	const hasEvent = hasHookListener(instance, name);
	const hasHook = isFunction(hook);
	if (!hasEvent && !hasHook) return;
	const twoArgs = arguments.length > 4;
	if (hasEvent) {
		const lifecycleToken = instance._loadToken;
		if (twoArgs) instance.emit(name, arg1, arg2);
		else instance.emit(name, arg1);
		if (!hasHook || lifecycleAborted(instance, lifecycleToken)) return;
	}
	if (twoArgs) invokeHook(hook, instance, arg1, arg2);
	else invokeHook(hook, instance, arg1);
}

/*截图框变化钩子入口：钩子内调用会再次触发布局/比例的 API 时，先登记挂起重算，等本轮回调结束再按最终状态统一通知一次*/
function notifyCropChange(instance) {
	if (!instance || !instance.arg || !instance._cropHookActive) return;
	if (instance._cropNotifying) {
		instance._cropNotifyPending = true;
		return;
	}
	if (instance._cropQuiet) return;
	instance._cropNotifying = true;
	instance._cropNotifyPending = false;
	try {
		do {
			instance._cropNotifyPending = false;
			if (!notifyCropChangePass(instance)) break;
		} while (instance._cropNotifyPending && !instance._cropQuiet && instance._cropHookActive);
	} finally {
		instance._cropNotifying = false;
		instance._cropNotifyPending = false;
		if (instance._cropHookClearPending) {
			instance._cropHookClearPending = false;
			if (!instance._cropHookActive) resetCropHookState(instance, true);
		}
	}
}
/*单轮截框数据通知：同一组截框/图片数据只触发一次，避免一次操作里多个调用点重复回调*/
function notifyCropChangePass(instance) {
	const arg = instance && instance.arg;
	let last;
	let crop;
	let image;
	let rect;
	let html5;
	let baseWidth;
	let baseHeight;
	let previewUrl;
	let effectName;
	let rotate;
	let hasOriginal;
	let hasGifOriginal;
	let send;
	let pair;
	let baseSend;
	let optionHook;
	let listeners;
	let previewPackage;
	let originalPackage;
	let screen;
	let cropLeft;
	let cropTop;
	let len;
	let i;
	/*调用方已确认 cropChange 已启用，这里只兜底参数在回调前失效*/
	if (!arg) return false;
	/*整段布局(如 resizeLayout)会多次写截框, 这里只在最终状态统一触发一次*/
	if (instance._cropQuiet) return false;
	const formAllW = instance.formAllW;
	const formAllH = instance.formAllH;
	if (!(instance.ImgWidth > 0) || !(instance.ImgHeight > 0) || !(formAllW > 0) || !(formAllH > 0)) return false;
	html5 = instance.HTML5;
	/*画布剪裁的基准图尺寸与保存链一致：双图模式用原图尺寸，压缩 GIF 用原图尺寸，其余用当前工作图尺寸*/
	const imgOWidth = instance.ImgOWidth;
	const imgOHeight = instance.ImgOHeight;
	const gifOWidth = instance._gifOriginalWidth;
	const gifOHeight = instance._gifOriginalHeight;
	hasOriginal = hasSeparateOriginal(html5);
	hasGifOriginal = !hasOriginal && !!(instance._gifSource || instance._gifRemoteUrl) &&
		hasValidSize(gifOWidth, gifOHeight);
	if (hasOriginal) {
		baseWidth = html5.originalWidth;
		baseHeight = html5.originalHeight;
	} else if (hasGifOriginal) {
		baseWidth = gifOWidth;
		baseHeight = gifOHeight;
	} else {
		baseWidth = imgOWidth;
		baseHeight = imgOHeight;
	}
	if (!(baseWidth > 0) || !(baseHeight > 0)) return false;
	/*地址优先用 run 记录的原始字符串，避免 ImgMain.src 把相对地址解析成绝对地址*/
	const imgMain = arg.ImgMain;
	previewUrl = (instance.runImgUrl && isString(instance.runImgUrl[0]) && instance.runImgUrl[0]) ||
		(imgMain && isString(imgMain.src) && imgMain.src) || "";
	effectName = html5 && isString(html5._effectName) ? html5._effectName : "";
	rotate = normalizeRotateAngle(instance.rotate);
	/*高频钩子：复用几何对象，和 CoordinateData / buildStatic 共用同一套裁剪计算*/
	send = instance._cropHookSend || (instance._cropHookSend = createCropSendState());
	pair = instance._cropHookPair || (instance._cropHookPair = { a: 1, b: 1 });
	screen = instance._cropHookScreen || (instance._cropHookScreen = { left: 0, top: 0 });
	readCropSend(instance, send, pair, screen);
	if (hasOriginal || hasGifOriginal) {
		baseSend = instance._cropHookBaseSend || (instance._cropHookBaseSend = createCropSendState());
		mapCropSend(send, imgOWidth, imgOHeight, baseWidth, baseHeight, baseSend);
	} else {
		baseSend = send;
	}
	rect = instance._cropHookRect || (instance._cropHookRect = { cropWidth: 0, cropHeight: 0, cropX: 0, cropY: 0 });
	writeCropRect(baseSend, baseWidth, baseHeight, rect);
	/*与 image 裁剪数据共用同一份真实渲染矩形差值，避免旋转后屏幕坐标与视觉截框错位*/
	cropLeft = screen.left;
	cropTop = screen.top;
	previewPackage = currentPreviewPackage(instance, previewUrl);
	originalPackage = currentOriginalPackage(instance, previewPackage);
	/*逐项比较最终输出：几何/旋转/特效/图包任一变化才触发，复用同一数组不逐帧分配*/
	last = instance._cropHookKey;
	if (last &&
		last[0] === cropLeft && last[1] === cropTop &&
		last[2] === formAllW && last[3] === formAllH &&
		last[4] === rect.cropWidth && last[5] === rect.cropHeight &&
		last[6] === rect.cropX && last[7] === rect.cropY &&
		last[8] === baseWidth && last[9] === baseHeight &&
		last[10] === rotate && last[11] === effectName &&
		last[12] === previewPackage && last[13] === originalPackage &&
		last[14] === previewUrl) return false;
	if (!last) last = instance._cropHookKey = new Array(15);
	last[0] = cropLeft;
	last[1] = cropTop;
	last[2] = formAllW;
	last[3] = formAllH;
	last[4] = rect.cropWidth;
	last[5] = rect.cropHeight;
	last[6] = rect.cropX;
	last[7] = rect.cropY;
	last[8] = baseWidth;
	last[9] = baseHeight;
	last[10] = rotate;
	last[11] = effectName;
	last[12] = previewPackage;
	last[13] = originalPackage;
	last[14] = previewUrl;
	/*高频钩子：复用同一份参数对象，原地更新字段，不逐帧新建副本*/
	crop = instance._cropHookCrop || (instance._cropHookCrop = { left: 0, top: 0, width: 0, height: 0 });
	image = instance._cropHookImage || (instance._cropHookImage = {
		cropWidth: 0, cropHeight: 0, cropX: 0, cropY: 0,
		originalWidth: 0, originalHeight: 0, effectName: "", rotate: 0,
		previewPackage: false, originalPackage: false
	});
	/*crop 相对图片实际显示区域：与 readCropSend 共用真实矩形差值，旋转后也能与截框所见对齐*/
	crop.left = cropLeft;
	crop.top = cropTop;
	crop.width = formAllW;
	crop.height = formAllH;
	image.cropWidth = rect.cropWidth;
	image.cropHeight = rect.cropHeight;
	image.cropX = rect.cropX;
	image.cropY = rect.cropY;
	image.originalWidth = baseWidth;
	image.originalHeight = baseHeight;
	image.rotate = rotate;
	image.effectName = effectName;
	/*预览图包 / 原图包: Blob 就是 Blob、base64 就是字符串、URL 就是地址, 全部原样引用*/
	image.previewPackage = previewPackage;
	image.originalPackage = originalPackage;
	optionHook = arg.cropChange;
	/*回调内 again/run/reset/destroy 会使本轮截框数据失效并复位复用对象，必须提前截断监听器派发*/
	const cropToken = instance._loadToken;
	if (isFunction(optionHook)) invokeHook(optionHook, instance, crop, image);
	if (lifecycleAborted(instance, cropToken)) return false;
	/*option 回调内触发了新的布局/比例重算：放弃本轮旧数据，交给外层按最终状态重算*/
	if (instance._cropNotifyPending) return true;
	/*option 回调里可能新注册监听器，分发前统一取一次*/
	listeners = instance._events && instance._events[EVENT_CROP_CHANGE];
	/*高频事件直接分发：避免 emit 的 arguments/监听数组复制分配；先取长度保持本轮快照语义；
	  单个监听器异常由 invokeHook 统一吞掉，不影响其他监听器和截框流程*/
	if (listeners) {
		len = listeners.length;
		for (i = 0; i < len; i++) {
			invokeHook(listeners[i], instance, crop, image);
			/*监听器内销毁、重新加载或再次改变截框后不再派发剩余监听器*/
			if (lifecycleAborted(instance, cropToken) || instance._cropNotifyPending) break;
		}
	}
	if (lifecycleAborted(instance, cropToken)) return false;
	return !!instance._cropNotifyPending;
}

/*非负数值配置: 0 合法; 非法值回退 defaults 中同名参数*/
function normalizeNonNegativeNumber(value, name) {
	const number = parseFiniteNumber(value);
	return number !== false && number >= 0 ? number : shearphoto.defaults[name];
}

/*截框边框: false 表示关闭边框; 数字(0 动态边框 / 大于 0 静态边框粗细)沿用非负数值归一*/
function normalizeBorder(value) {
	return value === false ? false : normalizeNonNegativeNumber(value, "cropBorder");
}

/*截框边框实际宽度：无边框按 0 参与几何计算*/
function borderWidthOf(arg) {
	return arg.cropBorder === false ? 0 : arg.cropBorder;
}

/*拉伸手柄宽高：数字表示正方形，[宽, 高] 分别设置；非法值回退 defaults.cropHandleSize*/
function normalizeCropHandleSize(value) {
	const isSizeArray = isArray(value);
	const width = isSizeArray ? value[0] : value;
	const height = isSizeArray ? value[1] : value;
	const w = Math.round(positiveNumberOr(width, 0));
	const h = Math.round(positiveNumberOr(height, 0));
	return hasValidSize(w, h) ? [w, h] : shearphoto.defaults.cropHandleSize.slice(0);
}

/*可选颜色配置（截框背景、遮罩背景共用）：false / null / 空字符串 / transparent 统一为空（无颜色）；
  字符串只去首尾空白并保留原始 CSS 颜色及透明度，未传或其它类型回退 defaults 同名参数*/
function normalizeColorOption(value, name) {
	if (value === false || value === null) return "";
	if (!isString(value)) return shearphoto.defaults[name];
	const color = trimText(value);
	return !color || color.toLowerCase() === "transparent" ? "" : color;
}

/*选图区/截图区背景样式：true 沿用 CSS；false 清空；其它字符串原样作为 CSS background 值；未传或空值回退默认值*/
function normalizeBgStyle(value) {
	return value === false ? "none" : trimText(value) || shearphoto.defaults.bgStyle;
}

/*旋转角度归一: 换算到 0~359 度，非有限值回退 0*/
function normalizeRotateAngle(angle) {
	const value = angle % 360;
	if (!isFiniteNumber(value)) return 0;
	return value < 0 ? value + 360 : value;
}

/*预览图来源: 只接受 preview / original，其它值回退 fallback（右侧默认 defaults.previewSource，外部默认 original）*/
function normalizePreviewSource(value, fallback) {
	const mode = normalizeLowerText(value);
	if (mode === "original" || mode === "preview") return mode;
	return fallback === undefined ? shearphoto.defaults.previewSource : fallback;
}

function resolveModeCursor(arg) {
	const mode = arg.mode === "magnifier" ? "magnifier" : "crop";
	const map = arg.cursor;
	return map && isString(map[mode]) ? map[mode] : shearphoto.defaults.cursor[mode];
}

/*写入光标前先清空旧值：非法 CSS cursor 会被浏览器忽略，避免拖动结束后残留操作光标*/
function applyCursorStyle(style, cursor) {
	if (!style) return;
	style.cursor = "";
	if (cursor) style.cursor = cursor;
}

function applyInstanceCursor(arg, cursor) {
	applyCursorStyle(arg.ScopeStyle, cursor);
	applyCursorStyle(arg.FormStyle, cursor);
}

/*强制设备: auto 按视口宽度自动判断; mobile 强制手机端; pc 强制 PC 端; 非法值回退 defaults.forceDevice*/
function normalizeForceDevice(value) {
	let mode = normalizeLowerText(value);
	if (mode !== "auto" && mode !== "mobile" && mode !== "pc") mode = normalizeLowerText(shearphoto.defaults.forceDevice);
	return mode === "auto" || mode === "mobile" || mode === "pc" ? mode : "auto";
}

/*三态布尔配置：只接受 true / false / "auto"（忽略大小写和首尾空白），其它回退 fallback*/
function normalizeAutoBool(value, fallback) {
	if (value === true || value === false) return value;
	return normalizeLowerText(value) === "auto" ? "auto" : fallback;
}

/*严格解析数字/百分比：只接受有限十进制数或合法百分比字符串，返回 [数字, 是否百分比]；非法返回 false。
  allowPercent=false 时拒绝百分比（比例项不支持百分比）*/
function parseDecimalSize(value, allowPercent) {
	let number = value;
	let text;
	let percent = false;
	if (isString(value)) {
		text = trimText(value);
		percent = RE_PERCENT.test(text);
		if (percent) {
			if (!allowPercent) return false;
			text = trimText(text.slice(0, -1));
		}
		if (!RE_SCOPE_NUMBER.test(text)) return false;
		number = Number(text);
	} else if (!isNumber(value)) {
		return false;
	}
	number = parseFiniteNumber(number);
	if (number === false) return false;
	return [number, percent];
}

/*尺寸参数统一归一化：只接受纯数字、正百分比字符串或 "auto"；带 px 等单位、
  百分比中夹字符的脏字符串一律视为非法；像素四舍五入且至少为 1*/
function normalizeScopeValue(value) {
	let rounded;
	if (normalizeLowerText(value) === "auto") return "auto";
	const parsed = parseDecimalSize(value, true);
	if (parsed === false || parsed[0] <= 0) return false;
	if (parsed[1]) return parsed[0] + "%";
	rounded = Math.round(parsed[0]);
	return rounded > 0 ? rounded : false;
}

/*编辑区尺寸：复用 normalizeScopeValue，0、负数与非法值回退 defaults; 这是唯一的参数兜底点*/
function normalizeScopeSize(value, name) {
	const normalized = normalizeScopeValue(value);
	return normalized === false ? shearphoto.defaults[name] : normalized;
}

/*四个编辑区尺寸配置统一写入：初始化基准记录、setScope 设置与 false 恢复共用同一字段映射*/
function writeScopeDimensions(arg, scopeWidth, scopeHeight, mobileScopeWidth, mobileScopeHeight) {
	arg._spBaseWidth = scopeWidth;
	arg._spBaseHeight = scopeHeight;
	arg.mobileScopeWidth = mobileScopeWidth;
	arg.mobileScopeHeight = mobileScopeHeight;
}

/*四项尺寸配置是否与同一组目标宽高一致：setScope 幂等判断与原始快照比较共用*/
function scopeDimensionsMatch(scopeWidth, scopeHeight, mobileScopeWidth, mobileScopeHeight, width, height) {
	return scopeWidth === width && scopeHeight === height &&
		mobileScopeWidth === width && mobileScopeHeight === height;
}

/*单个比例项写进 result: 第 0 项比例允许 0, 第 1/2 项宽高只接受正数或正百分比；非法项不写入，保留原值*/
function readProportionalItem(value, index, result) {
	const parsed = parseDecimalSize(value, index !== 0);
	let number;
	if (parsed === false) return;
	number = parsed[0];
	if (index === 0) {
		if (number >= 0) result[0] = number;
		return;
	}
	if (number > 0) result[index] = parsed[1] ? number + "%" : number;
}

/*截框比例：[比例, 初始宽, 初始高]；比例 0 表示自由比例。
  宽/高支持百分比字符串（"37%"），表示截图区宽度的 37%；数字仍按绝对像素处理。
  缺省项和非法项沿用 fallback: 初始化传默认配置, 动态修改传当前配置, 避免只改比例时把宽高重置*/
function normalizeProportional(value, fallback) {
	const base = fallback || DEFAULT_PROPORTIONAL;
	const result = [base[0], base[1], base[2]];
	let i;
	if (!isArray(value)) {
		/*初始化只认纯数字比例；动态修改还兼容 "1.5" 这类字符串数字*/
		if (!fallback && !isNumber(value)) return result;
		readProportionalItem(value, 0, result);
		return result;
	}
	for (i = 0; i < 3; i++) readProportionalItem(value[i], i, result);
	return result;
}

/*宽/高配置项是否为合法百分比字符串：复用统一严格解析，避免 "37foo%" 等脏值被误判*/
function isPercentSize(value) {
	const parsed = parseDecimalSize(value, true);
	return parsed !== false && parsed[1];
}

/*单个宽/高配置项换算成像素：百分比以截图区宽度为基准，数字保持原值*/
function resolveProportionalSide(value, scopeWidth, fallback) {
	const parsed = parseDecimalSize(value, true);
	if (parsed === false || !(parsed[0] > 0)) return fallback;
	if (!parsed[1]) return parsed[0];
	return scopeWidth > 0 ? parsed[0] / 100 * scopeWidth : fallback;
}

/*比例配置第 0 项：缺省或非法按自由比例 0 处理*/
function proportionalRatio(proportional) {
	const parsed = proportional ? parseDecimalSize(proportional[0], false) : false;
	return parsed === false ? 0 : parsed[0];
}

/*把 [比例, 宽, 高] 解析成当前截图区下的像素尺寸；比例 > 0 时高度由宽度推导，第三项无效。
  ratio 可选：调用方已解析过比例时直接传入，未传时沿用原逻辑解析*/
function resolveCropPreset(proportional, scopeWidth, ratio) {
	const resolvedRatio = ratio === undefined ? proportionalRatio(proportional) : ratio;
	const width = resolveProportionalSide(proportional[1], scopeWidth, DEFAULT_CROP_WIDTH);
	if (resolvedRatio > 0) return [width, width / resolvedRatio];
	return [width, resolveProportionalSide(proportional[2], scopeWidth, DEFAULT_CROP_WIDTH)];
}

/*当前比例配置是否包含百分比尺寸；比例 > 0 时高度由宽度推导，第三项无效只看宽度*/
function proportionalUsesPercent(proportional, ratio) {
	if (ratio > 0) return isPercentSize(proportional[1]);
	return isPercentSize(proportional[1]) || isPercentSize(proportional[2]);
}

/*仅百分比配置参与响应式重算; 纯数字配置返回 null, 保持固定像素的原有行为*/
function resolveResponsiveCropSize(arg, boxW, boxH, imgW, imgH, min) {
	const proportional = arg && arg.proportional;
	let ratio;
	if (!proportional) return null;
	ratio = proportionalRatio(proportional);
	if (!proportionalUsesPercent(proportional, ratio)) return null;
	return resolvePresetCropSize(proportional, boxW, boxW, boxH, imgW, imgH, ratio, min);
}

/*开启高质量平滑缩放，降低缩放后的模糊和锯齿*/
function useHighQualitySmoothing(ctx) {
	if (!ctx) return;
	if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = true;
	if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
}

function imageTypesText(types, instance) {
	const result = [];
	const seen = Object.create(null);
	let i;
	let item;
	let canonical;
	if (!types || !types.length) return instanceT(instance, "ui.none");
	for (i = 0; i < types.length; i++) {
		item = types[i];
		canonical = IMAGE_TYPE_CANONICAL[item];
		if (canonical) {
			if (seen[canonical]) continue;
			seen[canonical] = true;
			result.push(canonical.toUpperCase());
		} else if (!seen[item]) {
			seen[item] = true;
			result.push(item.toUpperCase());
		}
	}
	return result.join("、");
}

function getImageAccept(types) {
	const list = [];
	let i;
	if (!types) return IMAGE_ACCEPT;
	/*空数组表示所有类型都被排除，用不存在的扩展名避免文件选择器展示可选的图片*/
	if (!types.length) return ".none";
	for (i = 0; i < types.length; i++) list.push(`.${types[i]}`);
	return list.join(",");
}

/*类型拒绝文案: 内置选图、loadFile、run、拍照统一出口*/
function imageTypeDeniedMessage(types, instance) {
	return instanceT(instance, "error.image.typeDenied") + imageTypesText(types, instance);
}

/*图片类型被白名单拒绝：统一顶部提示 + load 错误上报；外部接口静默时只上报不提示*/
function notifyTypeDenied(instance, allowedTypes, detail, tipMuted) {
	const message = imageTypeDeniedMessage(allowedTypes, instance);
	showErrorTip(instance, message, tipMuted, 2000);
	instance.emitError("load", "TYPE_NOT_ALLOWED", message, Object.assign({}, detail, { allowed: allowedTypes }));
}

function isHeicUrl(url) {
	return RE_HEIC_EXT.test(urlWithoutSuffix(url));
}

/*判断任务表里是否还有未完成项：特效 Worker 空闲清理使用*/
function hasPendingTask(pending) {
	return Object.keys(pending).length > 0;
}

/*--------------------------HEIC 能力接口开始-------------------------------------------------------------------------------*/
/*支持 Worker 时: HEIC 解码在一次性 Worker 内完成, Worker 脚本与 GIF/特效共用同一份文件;
  主线程不下载、不执行 1.3MB 解码器，只有浏览器不支持 Worker / 缺少 OffscreenCanvas / Worker 失败时才按需加载 shearphoto-heic.js 兜底。
  HEIC 解码器底层上下文无法安全跨次复用, 单次任务完成/失败后仍立即终止 Worker; 主线程每次释放解码器与引擎引用, 避免 WASM 内存累积。*/
let heicWorkerUrl = "";
/*长任务 Worker 请求超时: HEIC 解码与 GIF 读写编码共用同一时长*/
const WORKER_REQUEST_TIMEOUT = 60000;
/*原生 HEIC 解码超时: 未触发 load / error 时及时清理并改走 Worker, 避免挂起和 Blob URL 泄漏*/
const HEIC_NATIVE_TIMEOUT = 1e4;
/*Worker 环境能力/加载失败统一标记：命中后回退主线程，其余解码错误不重复解码*/
const HEIC_WORKER_FALLBACK_RE = /^(ERR_CANVAS|ERR_DOM|ERR_HEIC_LOAD)/;

/*基础 Worker + 离屏画布能力: 环境不会在运行期变化, 检测一次后缓存, HEIC 与特效 Worker 共用*/
let workerCanvasSupportedCache = null;
function workerCanvasSupported() {
	if (workerCanvasSupportedCache === null) {
		workerCanvasSupportedCache = !!(isFunction(window.Worker) && isFunction(window.OffscreenCanvas));
	}
	return workerCanvasSupportedCache;
}
/*特效/GIF Worker 超时说明计算量已超出预期，继续回退主线程只会卡住界面*/
function isEffectTimeout(error) {
	return !!(error && error.code === "EFFECT_TIMEOUT");
}
/*GIF Worker 明确失败：上限、源读取失败或超时都直接结束，不再回退主线程重做*/
function isGifWorkerFatal(error) {
	return !!(error && (error.limit || error.gifSourceRead || isEffectTimeout(error)));
}

/*FileReader 读取统一入口：创建 reader、绑定一次性 load/error 并调用指定读取方法；
  FileReader 可用性判断与错误文案由调用方决定*/
function readBlobViaReader(blob, method, success, fail) {
	const reader = new window.FileReader();
	bindLoadError(reader, function(fileReader) {
		success(fileReader.result);
	}, fail);
	reader[method](blob);
}

/*读取 Blob 为 ArrayBuffer: 优先 Blob.arrayBuffer, 旧环境退回 FileReader。
  HEIC Worker 输入与 GIF 读源共用这一份实现; errors 可覆盖读写错误文案键*/
function readBlobBuffer(blob, success, fail, errors) {
	const readKey = errors && errors.read || "error.file.read",
		unsupportedKey = errors && errors.unsupported || "error.file.unsupported";
	if (blob && isFunction(blob.arrayBuffer)) {
		blob.arrayBuffer().then(success, function() {
			fail(langError(readKey));
		});
		return;
	}
	if (isUndefined(window.FileReader)) {
		fail(langError(unsupportedKey));
		return;
	}
	readBlobViaReader(blob, "readAsArrayBuffer", success, function() {
		fail(langError(readKey));
	});
}

function heicFallbackError(error) {
	const errorText = t("error.heic.decoderLoad");
	const err = error instanceof Error ? error : new Error(error && error.message ? error.message : errorText);
	err.heicFallback = true;
	return err;
}

function ensureHeicFallbackError(error) {
	return error && error.heicFallback !== undefined ? error : heicFallbackError(error);
}

function heicDecodeError(error) {
	const message = error && error.message ? error.message : (isString(error) ? error : t("error.heic.convert"));
	const err = new Error(message);
	err.heicFallback = false;
	return copyErrorLang(err, error);
}

/*Worker 脚本地址：复用特效/GIF 的共用 Worker 文件。
  打包器接管时由适配层返回同源文件地址; 原生用法直接指向插件目录里的共用 Worker 文件, 不再创建 Blob; 并发只解析一次*/
let heicWorkerUrlTask = null;
function heicWorkerUrlReady() {
	if (heicWorkerUrl) return Promise.resolve(heicWorkerUrl);
	if (heicWorkerUrlTask) return heicWorkerUrlTask;
	heicWorkerUrlTask = getWorkerSource().then(function(url) {
		heicWorkerUrlTask = null;
		if (!url) throw heicFallbackError(langError("error.heic.decoderLoad"));
		heicWorkerUrl = url;
		return url;
	}, function(error) {
		heicWorkerUrlTask = null;
		throw ensureHeicFallbackError(error);
	});
	return heicWorkerUrlTask;
}

/*读取 HEIC 原文件字节: Promise 包装复用公用 Blob 读取, 错误语义保持 HEIC 错误文案*/
const HEIC_READ_ERRORS = {
	read: "error.heic.read",
	unsupported: "error.heic.read"
};
function readHeicBuffer(blob) {
	return new Promise(function(resolve, reject) {
		readBlobBuffer(blob, resolve, reject, HEIC_READ_ERRORS);
	});
}

function decodeHeicWithWorker(blob) {
	if (!workerCanvasSupported()) {
		return Promise.reject(heicFallbackError(langError("error.heic.unsupported")));
	}
	/*读取 Promise 在闭包外启动，事件回调只持有读取结果，不把原始 Blob 拖到解码结束*/
	const bufferTask = readHeicBuffer(blob);
	return new Promise(function(resolve, reject) {
		let worker = null,
			timer = 0,
			settled = false,
			heicUrl = "",
			buffer = null,
			bufferReady = false;
		function finish(ok, value) {
			if (settled) return;
			settled = true;
			buffer = null;
			timer = clearTimer(timer);
			if (worker) {
				off(worker, { message: onMessage, error: onError, messageerror: onError });
				worker.terminate();
				worker = null;
			}
			if (ok) resolve(value);
			else reject(value);
		}
		function onMessage(event) {
			const data = event.data || {};
			if (data.error) {
				/*ERR_CANVAS / ERR_DOM / ERR_HEIC_LOAD 属于 Worker 环境或依赖加载失败，交给主线程兜底；其余按解码失败处理*/
				finish(false, HEIC_WORKER_FALLBACK_RE.test(String(data.error)) ?
					heicFallbackError(new Error(data.error)) : heicDecodeError(data.error));
			} else if (data.blob) {
				finish(true, data.blob);
			} else {
				finish(false, heicDecodeError(langError("error.heic.convert")));
			}
		}
		function onError(event) {
			finish(false, heicFallbackError(event && event.message ? new Error(event.message) : langError("error.heic.decoderLoad")));
		}
		function postDecode() {
			if (!worker) return;
			const payload = buffer;
			buffer = null;
			try {
				worker.postMessage({
					id: 1,
					type: "heicDecode",
					buffer: payload,
					/*打包器产物地址(带 hash)随任务下发, Worker 首次任务按需加载同份解码模块*/
					heicUrl: heicUrl
				}, [payload]);
			} catch (error) {
				finish(false, heicFallbackError(error));
			}
		}
		/*地址一就绪就创建 Worker: 文件字节仍在读取时先发预热消息加载 1.3MB HEIC 解码模块, 与读取并行; 字节就绪后再投递解码任务*/
		heicWorkerUrlReady().then(function(url) {
			if (settled) return;
			try {
				heicUrl = pluginResourceUrl("heic");
				worker = new Worker(url);
				timer = setTimer(timer, function() {
					timer = 0;
					/*超时说明解码已异常耗时，回退主线程只会再次卡死界面：直接按转换失败上报*/
					finish(false, heicDecodeError(langError("error.heic.convert")));
				}, WORKER_REQUEST_TIMEOUT);
				on(worker, { message: onMessage, error: onError, messageerror: onError });
				if (bufferReady) postDecode();
				else worker.postMessage({ type: "heicPreload", heicUrl: heicUrl });
			} catch (error) {
				finish(false, heicFallbackError(error));
			}
		}, function(error) {
			finish(false, error);
		});
		bufferTask.then(function(value) {
			if (settled) return;
			buffer = value;
			bufferReady = true;
			postDecode();
		}, function(error) {
			/*读取原文件失败与 Worker 环境无关：直接按读取错误上报，不再加载 1.3MB 主线程解码模块重试同一份 Blob*/
			finish(false, heicDecodeError(error));
		});
	});
}

/*主线程兜底就绪: HEIC 解码模块与页面引擎统一登记*/
function heicMainReady() {
	const ns = window.shearphotos;
	return !!(ns && isFunction(ns.heic2any) && ns.heicEngine);
}

/*按需加载 HEIC 主线程兜底：只加载 HEIC 解码模块，绝不加载 Worker 脚本；只有 Worker 不可用或失败时才下载*/
function loadHeicDecoder(success, fail) {
	loadPluginResource("heic", heicMainReady).then(success, fail);
}

/*主线程 HEIC 引擎：解码器与页面引擎统一登记，核心只保留加载与转发*/
let heicEngine = null;
/*主线程兜底按顺序串行：底层解码器内存不能并发复用，多个实例同时回退主线程时逐个转换*/
let heicMainQueue = Promise.resolve();

/*HEIC 引擎登记在页面命名空间：解码器被另一个核心按 URL 去重加载时，这里零请求取回同一个引擎*/
const HEIC_HOST = {
	t: t
};

/*主线程解码器底层内存无法跨次安全复用：每次解码完成后释放引擎引用，下次按需加载干净实例*/
function resetHeicMainEngine() {
	heicEngine = null;
	const ns = window.shearphotos;
	if (ns) {
		ns.heicEngine = false;
		ns.heic2any = false;
	}
}

function convertHeicMain(blob, success, fail) {
	const run = function() {
		return new Promise(function(resolve) {
			/*结果回传前先解除队列等待，业务回调异常不会卡住后续排队转换*/
			loadHeicDecoder(function() {
				const engine = heicEngine || (window.shearphotos && window.shearphotos.heicEngine);
				if (!engine) {
					resolve();
					fail(langError("error.heic.convert"));
					return;
				}
				heicEngine = engine;
				const finish = function(error) {
					resetHeicMainEngine();
					resolve();
					fail(error || langError("error.heic.convert"));
				};
				try {
					engine.attach(HEIC_HOST);
					engine.decode(blob).then(function(result) {
						resetHeicMainEngine();
						resolve();
						success(result);
					}, finish);
				} catch (error) {
					finish(error);
				}
			}, function(error) {
				resolve();
				fail(error);
			});
		});
	};
	heicMainQueue = heicMainQueue.then(run, run);
}

/*判断浏览器能否原生解码当前 HEIC/HEIF: 直接用真实文件走 <img> 解码并转 PNG,
  不靠 UA 或能力表猜测；失败统一交给 Worker / 主线程兜底*/
function decodeHeicNative(blob) {
	return new Promise(function(resolve, reject) {
		let img = new window.Image();
		const URLFun = window.URL;
		const url = createBlobUrl(URLFun, blob);
		if (!url) {
			reject(new Error("ERR_NATIVE_HEIC_URL"));
			return;
		}
		let canvas = null;
		let timer = 0;
		let settled = false;
		function releaseImage() {
			if (!img) return;
			img.src = "";
			img = null;
			revokeBlobUrl(URLFun, url);
		}
		function finish(error, result) {
			if (settled) return;
			settled = true;
			timer = clearTimer(timer);
			releaseImage();
			releaseCanvas(canvas);
			canvas = null;
			if (error) reject(error);
			else resolve(result);
		}
		timer = setTimer(timer, function() {
			timer = 0;
			finish(new Error("ERR_NATIVE_HEIC_TIMEOUT"));
		}, HEIC_NATIVE_TIMEOUT);
		bindLoadError(img, function(currentImg) {
			/*图片已加载成功，原生解码阶段结束；后续画布编码沿用 blobFromCanvas 自身流程，不再受原生加载超时限制*/
			timer = clearTimer(timer);
			const size = imagePixelSize(currentImg);
			if (!hasValidSize(size[0], size[1])) {
				finish(new Error("ERR_NATIVE_HEIC_SIZE"));
				return;
			}
			try {
				canvas = createCanvas(size[0], size[1]);
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					finish(new Error("ERR_NATIVE_HEIC_CANVAS"));
					return;
				}
				ctx.drawImage(currentImg, 0, 0, size[0], size[1]);
			} catch (error) {
				finish(error || new Error("ERR_NATIVE_HEIC_DRAW"));
				return;
			}
			/*像素已画进 canvas, 立刻释放解码图和 Blob 地址, PNG 编码期间不再多占一份大图*/
			releaseImage();
			blobFromCanvas(canvas, "image/png", 1).then(function(result) {
				finish(null, result);
			}, function(error) {
				finish(error || new Error("ERR_NATIVE_HEIC_ENCODE"));
			});
		}, function() {
			finish(new Error("ERR_NATIVE_HEIC_DECODE"));
		});
		try {
			img.src = url;
		} catch (error) {
			finish(error || new Error("ERR_NATIVE_HEIC_LOAD"));
		}
	});
}

/*把 HEIC / HEIF 转成 PNG Blob: 原生可解码时优先原生, 其次 Worker, 最后主线程兜底*/
function convertHeic(blob, success, fail) {
	decodeHeicNative(blob).then(success, function() {
		decodeHeicWithWorker(blob).then(success, function(error) {
			if (error && error.heicFallback === false) {
				fail(error);
				return;
			}
			convertHeicMain(blob, success, fail);
		});
	});
}

function isGifType(type) {
	return normalizeMimeType(type) === "image/gif";
}

function isGifUrl(url) {
	return RE_GIF_EXT.test(urlWithoutSuffix(url));
}

/*--------------------------GIF 能力接口开始-------------------------------------------------------------------------------*/
/*GIF 主线程编排已内置核心: 解码、逐帧特效、重编码优先走 Worker;
  shearphoto-gif.js 只含编解码库，主线程兜底与 Worker 首次 GIF 任务共用同一份固定文件并按需加载。*/
/*GIF 编解码模块统一登记：同 URL 加载只执行一次，第二个核心也能直接取回*/
const GIF_CODEC_METHODS = [
	"encode", "decode", "decodeFrames", "salvageGifBuffer",
	"validateGifLimits", "normalizeGifColors", "buildGifEncodeOptions", "decodeGifSafe"
];
/*GIF 最大调色板颜色数：预览、保存、压缩的默认上限*/
const GIF_MAX_COLORS = 255;
function gifCodecReady() {
	const codec = window.shearphotos.gifCodec;
	if (!codec) return null;
	for (let i = 0; i < GIF_CODEC_METHODS.length; i++) {
		if (!isFunction(codec[GIF_CODEC_METHODS[i]])) return null;
	}
	return codec;
}

/*主线程兜底才需要 GIF 编解码模块：支持 Worker 时不会调用；并发请求由 loadPluginResource 合并*/
function loadGifCodec() {
	return loadPluginResource("gif", gifCodecReady);
}

/*特效结果缓存上限：最多留三个，超出后淘汰最久未用的*/
const EFFECT_CACHE_LIMIT = 3;

/*特效缓存读取：命中即置为最新，常用特效不会被淘汰*/
function effectCacheGet(cache, name) {
	const value = cache.get(name);
	if (value === undefined) return false;
	/*Map 按插入顺序迭代，删后重写即可移到最新*/
	cache.delete(name);
	cache.set(name, value);
	return value;
}

/*特效缓存写入：同名覆盖并置为最新，超出上限时淘汰最久未用的*/
function effectCachePut(cache, name, value) {
	cache.delete(name);
	cache.set(name, value);
	while (cache.size > EFFECT_CACHE_LIMIT) {
		cache.delete(cache.keys().next().value);
	}
}

/*特效缓存名快照：普通图与 GIF 共用同一份键集合口径*/
function effectCacheNames(cache) {
	return Array.from(cache.keys());
}

/*按名字批量删除缓存项：只删快照里记过的，保存后新加的结果保留*/
function effectCacheDrop(cache, names) {
	for (let i = 0; i < names.length; i++) {
		cache.delete(names[i]);
	}
}

const GifEngine = (function() {
	"use strict";
	/*GIF 主线程编排: 状态全部存 WeakMap, 不往实例挂字段; 解码/编码优先走 Worker, 主线程只做兜底。
	  帧像素统一以 raw RGBA 在两端流转，避免重复编解码；编解码库只在兜底路径通过 loadGifCodec 加载。*/
	const EFFECT_MAX_PIXELS = 3e7;
	const EFFECT_MAX_FRAMES = 300;
	const SAVE_MAX_PIXELS = 4e7;
	const SAVE_MAX_FRAMES = 500;
	/*帧数 / 总像素上限只维护一份：预览、压缩、保存与主线程兜底共用同一个限制对象*/
	const EFFECT_LIMITS = { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS };
	const SAVE_LIMITS = { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS };
	const STATES = new WeakMap();
	let sourceSeq = 0;
	/*Worker GIF 请求统一收口：同一 Worker 同一源成功处理过请求后免传整份源缓冲；
  主线程清缓存或 Worker 内部清理导致缓存失效时回传 cacheMiss 再带缓冲重试一次，换源期间不会拿新缓冲配旧 sourceId*/
	const workerGifCache = { epoch: 0, cacheEpoch: 0, sourceId: 0 };
	async function sendGifWorker(manager, sourceId, method, buildPayload, buffer, guard) {
		if (!guard()) throw langError("error.worker.exited");
		const payload = buildPayload();
		payload.sourceId = sourceId;
		payload.buffer = buffer;
		payload.cached = !buffer;
		/*记下请求发出时的代次: 等待期间若发生清缓存或换 Worker, 本次结果不能登记成新缓存命中*/
		const workerReady = !!manager.worker,
			workerEpoch = manager.workerEpoch,
			cacheEpoch = manager.cacheEpoch;
		const res = await manager[method](payload);
		/*首次请求会在 manager[method] 内打开 Worker 并推进 workerEpoch: 成功结果应登记当前代次,
		  否则第二次同源请求会误判缓存失效而重复携带整份 GIF 缓冲*/
		workerGifCache.epoch = workerReady ? workerEpoch : (manager.worker ? manager.workerEpoch : 0);
		workerGifCache.cacheEpoch = cacheEpoch;
		workerGifCache.sourceId = sourceId;
		return res;
	}
	async function requestGifWorker(instance, sourceId, method, buildPayload, guard) {
		const manager = shearphoto.effectWorker;
		if (manager.worker && workerGifCache.epoch === manager.workerEpoch && workerGifCache.cacheEpoch === manager.cacheEpoch && workerGifCache.sourceId === sourceId) {
			try {
				return await sendGifWorker(manager, sourceId, method, buildPayload, undefined, guard);
			} catch (error) {
				if (!(error && error.cacheMiss)) throw error;
				workerGifCache.epoch = 0;
				workerGifCache.cacheEpoch = 0;
				workerGifCache.sourceId = 0;
			}
		}
		const buffer = await workerGifBuffer(instance);
		if (sourceIdOf(instance) !== sourceId) throw langError("error.worker.exited");
		return sendGifWorker(manager, sourceId, method, buildPayload, buffer, guard);
	}
	/*每个实例的 GIF 状态: 源 ID、原始尺寸、特效缓存与令牌; WeakMap 随实例回收*/
	function stateOf(instance) {
		let state = STATES.get(instance);
		if (!state) {
			state = {
				sourceKey: null,
				sourceId: 0,
				meta: null,
				buffer: null,
				bufferTask: null,
				effectName: "",
				effectToken: 0,
				effectUrl: false,
				effectBlob: false,
				effectFrames: null,
				effectMeta: null,
				/*特效结果缓存池：按名字存编码结果，最多留三个，与普通图片同一套规则*/
				effects: new Map()
			};
			STATES.set(instance, state);
		}
		return state;
	}
	/*推进任务令牌：新预览、命中缓存和切回原图都会让旧任务立即失效*/
	function nextEffectToken(state) {
		state.effectToken = state.effectToken + 1;
		return state.effectToken;
	}
	/*释放帧画布像素，避免大图常驻内存*/
	function releaseFrames(frames) {
		if (!frames)
			return;
		for (let i = 0; i < frames.length; i++) {
			releaseCanvas(frames[i].canvas);
		}
	}
	/*释放当前生效特效占用的地址与帧画布，保留缓存池；换特效、命中缓存、切原图共用*/
	function releaseCurrent(state) {
		revokeBlobUrl(window.URL, state.effectUrl);
		releaseFrames(state.effectFrames);
		state.effectUrl = false;
		state.effectBlob = false;
		state.effectFrames = null;
	}
	/*保存前检查已有 meta 尺寸；缺项时从原图尺寸或 metaOnly 探测补充*/
	function hasGifSize(meta) {
		return !!(meta && hasValidSize(meta.width, meta.height));
	}
	/*读取原 GIF 字节：本地文件直接读，远程地址走 fetch*/
	function readGifBuffer(instance, success, fail) {
		if (instance._gifSource) {
			readBlobBuffer(instance._gifSource, success, fail);
			return;
		}
		if (instance._gifRemoteUrl) {
			if (!isFunction(window.fetch)) {
				fail(langError("error.gif.unsupported"));
				return;
			}
			fetchSourceWithAbort(instance, instance._gifRemoteUrl, "arrayBuffer", "error.gif.download").then(success, fail);
			return;
		}
		fail(langError("error.gif.missing"));
	}
	/*清空 GIF 源解码缓存: 换源与彻底释放共用同一组字段*/
	function clearGifSourceCache(state) {
		state.meta = null;
		state.buffer = null;
		state.bufferTask = null;
	}
	/*源唯一 ID: 换源时重新编号并清掉旧尺寸, Worker 据此复用解码缓存*/
	function sourceIdOf(instance) {
		const state = stateOf(instance);
		const key = instance._gifSource || instance._gifRemoteUrl || null;
		if (state.sourceKey !== key) {
			state.sourceKey = key;
			state.sourceId = ++sourceSeq;
			clearGifSourceCache(state);
		}
		return state.sourceId;
	}
	/*同一份 GIF 源只读取/下载一次并缓存; Worker 请求传副本, 避免 transfer 把缓存分离
	  成功与失败两路都清理进行中的 Promise 缓存*/
	function loadGifBuffer(instance) {
		const state = stateOf(instance);
		const sourceId = sourceIdOf(instance);
		if (!(instance._gifSource || instance._gifRemoteUrl))
			return Promise.reject(langError("error.gif.missing"));
		if (state.buffer) return Promise.resolve(state.buffer);
		if (state.bufferTask) return state.bufferTask;
		const sourceKey = state.sourceKey;
		const task = new Promise(function(resolve, reject) {
			readGifBuffer(instance, resolve, function(error) {
				if (isObject(error)) error.gifSourceRead = true;
				reject(error);
			});
		});
		state.bufferTask = task;
		task.then(function(buffer) {
			if (state.bufferTask === task) state.bufferTask = null;
			if (state.sourceId === sourceId && state.sourceKey === sourceKey) state.buffer = buffer;
		}, function() {
			if (state.bufferTask === task) state.bufferTask = null;
		});
		return task;
	}
	function workerGifBuffer(instance) {
		return loadGifBuffer(instance).then(function(buffer) {
			return buffer.slice(0);
		});
	}
	function framesFromRaw(rawFrames) {
		const frames = [];
		try {
			for (let i = 0; i < rawFrames.length; i++)
				frames.push({ canvas: rawToCanvas(rawFrames[i]), delay: rawFrames[i].delay });
		} catch (error) {
			releaseFrames(frames);
			throw error;
		}
		return frames;
	}
	/*读取并解码 GIF 为帧列表: 优先 Worker 解码, 失败或不可用时退主线程; alive 失效后不再提交 Worker/分配帧*/
	function readFrameList(instance, success, fail, limits, alive) {
		const stop = function(error) {
			fail(error || langError("error.worker.exited"));
		};
		const worker = shearphoto.effectWorker;
		if (worker.supported()) {
			const sourceId = sourceIdOf(instance);
			requestGifWorker(instance, sourceId, "gifDecode", function() {
				return { limits: limits };
			}, alive).then(function(res) {
				if (!alive()) {
					stop();
					return;
				}
				const meta = res.meta;
				let frames;
				try {
					frames = framesFromRaw(res.frames);
				} catch (error) {
					fail(error);
					return;
				}
				stateOf(instance).meta = meta;
				success({ meta: meta, frames: frames });
			}, function(error) {
				if (!alive()) {
					stop(error);
					return;
				}
				if (isGifWorkerFatal(error)) {
					fail(error);
					return;
				}
				readFrameListMain(instance, success, fail, limits, alive);
			});
			return;
		}
		readFrameListMain(instance, success, fail, limits, alive);
	}
	/*主线程兜底解码: 错误协议由共享解码回调生成, limit 标记供外层跳过截断补救与损坏兜底*/
	function decodeGifMain(codec, buffer, limits) {
		return codec.decodeGifSafe(buffer, limits, function(kind, meta) {
			if (kind === "frames") {
				const count = meta.frames.length;
				const error = langError("error.gif.tooManyFrames", { frames: count, max: limits.maxFrames });
				error.limit = true;
				return error;
			}
			if (kind === "pixels") {
				const error = langError("error.gif.tooLarge");
				error.limit = true;
				return error;
			}
			return langError("error.gif.frameRead");
		});
	}
	/*主线程兜底解码：按需加载 GIF 编解码模块，截断 GIF 先修复再重解*/
	function readFrameListMain(instance, success, fail, limits, alive) {
		loadGifBuffer(instance).then(function(buffer) {
			if (!alive()) {
				fail(langError("error.worker.exited"));
				return;
			}
			loadGifCodec().then(function(codec) {
				if (!alive()) {
					fail(langError("error.worker.exited"));
					return;
				}
				let frameList = [];
				try {
					const decoded = decodeGifMain(codec, buffer, limits);
					const meta = decoded.meta;
					frameList = framesFromRaw(decoded.frames);
					stateOf(instance).meta = meta;
					success({ meta: meta, frames: frameList });
				} catch (error) {
					releaseFrames(frameList);
					fail(error && error.limit ? error : langError("error.gif.corrupt"));
				}
			}, fail);
		}, fail);
	}
	/*主线程兜底逐帧特效：串行处理，令牌变化时立即停止并释放已处理帧*/
	function applyFramesEffect(frames, name, tokenCheck, success, fail) {
		let index = 0;
		let finished = false;
		function stop() {
			finished = true;
			releaseFrames(frames);
		}
		function next() {
			if (finished)
				return;
			if (!tokenCheck()) {
				stop();
				return;
			}
			if (index >= frames.length) {
				finished = true;
				success(frames);
				return;
			}
			const item = frames[index];
			renderEffectToCanvas(item.canvas, name, function(canvas) {
				if (finished) {
					releaseCanvas(canvas);
					return;
				}
				if (!tokenCheck()) {
					releaseCanvas(canvas);
					stop();
					return;
				}
				releaseCanvas(item.canvas);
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
	/*主线程编码参数统一：保留透明索引并限制色数，调用方只传帧数据与尺寸*/
	function encodeGifFrames(codec, meta, frames, width, height, maxColors) {
		return codec.encode(codec.buildGifEncodeOptions(meta, frames, width, height, maxColors));
	}
	/*读取单帧 RGBA 像素: 主线程编码与分档输出共用同一数据结构*/
	function framePixels(ctx, width, height, delay) {
		return {
			data: ctx.getImageData(0, 0, width, height).data,
			delay: delay
		};
	}
	/*主线程兜底编码帧列表：按需加载 GIF 编解码模块*/
	function encodeFrameList(meta, frames, width, height, success, fail, maxColors) {
		let out = [];
		try {
			for (let i = 0; i < frames.length; i++) {
				const item = frames[i];
				const ctx = item.canvas.getContext("2d");
				out.push(framePixels(ctx, width, height, item.delay));
			}
		} catch (error) {
			out = null;
			fail(error);
			return;
		}
		loadGifCodec().then(function(codec) {
			return encodeGifFrames(codec, meta, out, width, height, maxColors);
		}).then(function(arrayBuffer) {
			out = null;
			success(arrayBuffer);
		}, function(error) {
			out = null;
			fail(error);
		});
	}
	/*导入压缩: 超限 GIF 逐帧缩放重编码; 优先 Worker, 失败回退主线程, false 表示保留原文件*/
	function compress(instance, maxEdge, maxColors, done) {
		let finished = false;
		/*保留字段原值再比对: false/undefined 归一成 null 会让本地 GIF 在异步回调里永远被判为已换源*/
		const originSource = instance._gifSource;
		const originRemote = instance._gifRemoteUrl;
		const originId = sourceIdOf(instance);
		const alive = function() {
			return !instance._destroyed &&
				instance._gifSource === originSource &&
				instance._gifRemoteUrl === originRemote &&
				sourceIdOf(instance) === originId;
		};
		function finish(blob) {
			if (finished)
				return;
			finished = true;
			done(blob || false);
		}
		function encodeFrames() {
			const worker = shearphoto.effectWorker;
			if (worker.supported()) {
				requestGifWorker(instance, originId, "gif", function() {
					return {
						maxColors: maxColors,
						scaleMaxEdge: maxEdge,
						limits: SAVE_LIMITS
					};
				}, alive).then(function(res) {
					if (!alive()) {
						finish(false);
						return;
					}
					if (res.skipped) {
						finish(false);
						return;
					}
					stateOf(instance).meta = res.meta;
					finish(new Blob([res.gif], { type: "image/gif" }));
				}, function(error) {
					if (!alive()) {
						finish(false);
						return;
					}
					if (isGifWorkerFatal(error)) {
						finish(false);
						return;
					}
					encodeFramesMain();
				});
				return;
			}
			encodeFramesMain();
		}
		function encodeFramesMain() {
			readFrameList(instance, function(data) {
				if (!alive()) {
					releaseFrames(data.frames);
					finish(false);
					return;
				}
				const meta = data.meta;
				const frames = data.frames;
				const sourceW = meta.width;
				const sourceH = meta.height;
				if (sourceW <= maxEdge && sourceH <= maxEdge) {
					releaseFrames(frames);
					finish(false);
					return;
				}
				const outSize = getOutputSize(sourceW, sourceH, maxEdge, { a: sourceW, b: sourceH });
				const outW = outSize.width;
				const outH = outSize.height;
				const scaled = [];
				let canvas = null;
				try {
					for (let i = 0; i < frames.length; i++) {
						const frame = frames[i];
						canvas = createCanvas(outW, outH);
						const ctx = canvas.getContext("2d");
						useHighQualitySmoothing(ctx);
						ctx.drawImage(frame.canvas, 0, 0, frame.canvas.width, frame.canvas.height, 0, 0, outW, outH);
						scaled.push({ canvas, delay: frame.delay });
						canvas = null;
					}
				} catch (error) {
					releaseCanvas(canvas);
					releaseFrames(scaled);
					releaseFrames(frames);
					finish(false);
					return;
				}
				releaseFrames(frames);
				encodeFrameList(meta, scaled, outW, outH, function(buffer) {
					releaseFrames(scaled);
					finish(alive() ? new Blob([buffer], { type: "image/gif" }) : false);
				}, function() {
					releaseFrames(scaled);
					finish(false);
				}, maxColors);
			}, function() {
				finish(false);
			}, SAVE_LIMITS, alive);
		}
		encodeFrames();
	}
	/*特效预览: 优先 Worker, 返回预览地址并缓存全分辨率处理后帧供保存复用*/
	function preview(instance, name, success, fail) {
		const state = stateOf(instance);
		const token = nextEffectToken(state);
		function alive() {
			return token === state.effectToken && !instance._destroyed;
		}
		const worker = shearphoto.effectWorker;
		if (worker.supported()) {
			const sourceId = sourceIdOf(instance);
			requestGifWorker(instance, sourceId, "gif", function() {
				return {
					name: name,
					maxColors: GIF_MAX_COLORS,
					/*预览清晰度/色数：默认 0 表示不降采样、不降色，保证编辑画面质量；
						需要更快切换可配 gifPreviewMaxEdge(如 240)与 gifPreviewColors(如 216)*/
					previewMaxEdge: instance.arg.gifPreviewMaxEdge > 0 ? Math.round(instance.arg.gifPreviewMaxEdge) : 0,
					previewMaxColors: instance.arg.gifPreviewColors > 0 ? Math.round(instance.arg.gifPreviewColors) : 0,
					/*预览只编码缩小版: LZW 成本随像素量线性下降; 全分辨率帧仍带回给保存复用*/
					wantFrames: true,
					limits: EFFECT_LIMITS
				};
			}, alive).then(function(res) {
				if (!alive())
					return;
				let frames;
				try {
					frames = res.frames && res.frames.length ? framesFromRaw(res.frames) : [];
				} catch (error) {
					fail(error);
					return;
				}
				if (!commit(state, name, new Blob([res.gif], { type: "image/gif" }), frames, res.meta, success)) {
					fail(effectUnsupportedError(instance));
				}
			}, function(error) {
				if (!alive())
					return;
				if (isGifWorkerFatal(error)) {
					fail(error);
					return;
				}
				previewMain(instance, name, alive, success, fail);
			});
			return;
		}
		previewMain(instance, name, alive, success, fail);
	}
	/*写入预览缓存：结果进缓存池（最多三个），当前生效项单独登记，保存时复用帧数据*/
	function commit(state, name, blob, frames, meta, success) {
		/*先成功创建 Blob 地址再替换当前特效：创建失败时释放本次帧数据并保留原状态*/
		const url = createBlobUrl(window.URL, blob);
		if (!url) {
			releaseFrames(frames);
			return false;
		}
		releaseCurrent(state);
		effectCachePut(state.effects, name, { blob: blob, meta: meta });
		state.effectUrl = url;
		state.effectBlob = blob;
		state.effectFrames = frames;
		state.effectMeta = meta;
		state.meta = meta;
		state.effectName = name;
		success(url, blob);
		return true;
	}
	/*主线程兜底预览：解码、逐帧特效、编码全在本地完成*/
	function previewMain(instance, name, alive, success, fail) {
		const state = stateOf(instance);
		function abort(error) {
			if (alive())
				fail(error);
		}
		readFrameList(instance, function(data) {
			if (!alive()) {
				releaseFrames(data.frames);
				return;
			}
			const meta = data.meta;
			const frames = data.frames;
			const width = meta.width;
			const height = meta.height;
			applyFramesEffect(frames, name, alive, function(processed) {
				if (!alive()) {
					releaseFrames(processed);
					return;
				}
				encodeFrameList(meta, processed, width, height, function(buffer) {
					if (!alive()) {
						releaseFrames(processed);
						return;
					}
					if (!commit(state, name, new Blob([buffer], { type: "image/gif" }), processed, meta, success)) {
						abort(effectUnsupportedError(instance));
					}
				}, function(error) {
					releaseFrames(processed);
					abort(error);
				});
			}, abort);
		}, abort, EFFECT_LIMITS, alive);
	}
	/*取已缓存的特效结果：命中即复用编码结果，不再重算*/
	function applyCached(instance, name, success) {
		const state = stateOf(instance);
		const entry = effectCacheGet(state.effects, name);
		if (!entry)
			return false;
		/*当前生效的就是同一份缓存 Blob: 复用现有地址并取消挂起任务, 不重建 URL、不丢预览帧*/
		if (state.effectUrl && state.effectBlob === entry.blob && state.effectName === name) {
			nextEffectToken(state);
			success(state.effectUrl, entry.blob);
			return true;
		}
		/*先拿到可用地址再切换当前状态：不支持 Blob URL 的环境保持原特效不被破坏*/
		const url = createBlobUrl(window.URL, entry.blob);
		if (!url)
			return false;
		nextEffectToken(state);
		releaseCurrent(state);
		state.effectUrl = url;
		state.effectBlob = entry.blob;
		/*帧数据不入池：内存占用大，保存时按特效名重新应用即可*/
		state.effectMeta = entry.meta;
		state.effectName = name;
		success(url, entry.blob);
		return true;
	}
	/*切回原图：只清当前生效的特效项，缓存池与源解码缓存都保留*/
	function clearCurrentEffect(instance) {
		const state = STATES.get(instance);
		if (!state)
			return;
		nextEffectToken(state);
		releaseCurrent(state);
		state.effectMeta = null;
		state.effectName = "";
	}
	/*只清特效结果池：当前生效项与源解码缓存都保留，同名特效重新点击时按名字重算*/
	function clearEffectCache(instance) {
		const state = STATES.get(instance);
		if (!state)
			return;
		state.effects.clear();
	}
	/*池里现有的特效名：保存完成后按名字清掉保留的那一份*/
	function effectNames(instance) {
		const state = STATES.get(instance);
		return state ? effectCacheNames(state.effects) : [];
	}
	/*按名字删除池内条目：只删快照里记过的，保存后新加的特效结果保留*/
	function dropEffectCache(instance, names) {
		const state = STATES.get(instance);
		if (state) effectCacheDrop(state.effects, names);
	}
	/*彻底释放：换源或销毁时连缓存池一起清掉*/
	function release(instance) {
		const state = STATES.get(instance);
		if (!state)
			return;
		clearCurrentEffect(instance);
		state.effects.clear();
		clearGifSourceCache(state);
		state.sourceKey = null;
		state.sourceId = 0;
	}
	/*取当前特效地址与 Blob 指针：比例重算等重跑路径复用显示地址和预览包，不重新编码也不改原图状态*/
	function currentEffect(instance) {
		const state = STATES.get(instance);
		if (!state || !state.effectUrl)
			return false;
		return { url: state.effectUrl, blob: state.effectBlob || false };
	}
	/*取原图可加载地址：本地 Blob 按需建地址，远程直接用原 URL*/
	function originalUrl(instance) {
		if (instance._gifUrl)
			return instance._gifUrl;
		if (instance._gifSource) {
			const url = createBlobUrl(window.URL, instance._gifSource);
			if (url) instance._gifUrl = url;
		} else if (instance._gifRemoteUrl) {
			instance._gifUrl = instance._gifRemoteUrl;
		}
		return instance._gifUrl || false;
	}
	/*归一化旋转角度到 0 / 90 / 180 / 270*/
	function parseRotation(value) {
		const degrees = parseFloat(String(value));
		return (Math.round(degrees || 0) % 360 + 360) % 360;
	}
	/*GIF 保存: 优先 Worker 一次完成裁剪/缩放/编码; 失败或无 Worker 时退主线程; alive 失效时不再继续/回退*/
	function save(html5, SendArry, instance, limits, success, fail, alive) {
		const rotation = parseRotation(SendArry.R);
		const canceled = function() {
			return !alive();
		};
		let finished = false;
		/*取消时标记本次保存已收尾，返回 true 让调用方直接 return*/
		function aborted() {
			if (!canceled()) return false;
			finished = true;
			return true;
		}
		function finish(outputs) {
			if (finished)
				return;
			finished = true;
			if (canceled())
				return;
			success(outputs);
		}
		function fallback() {
			if (finished)
				return;
			finished = true;
			if (canceled())
				return;
			try {
				saveOnMain(html5, SendArry, instance, limits, success, fail, alive);
			} catch (error) {
				if (!canceled()) fail(error);
			}
		}
		(async function() {
			if (aborted()) return;
			const worker = shearphoto.effectWorker;
			if (!worker.supported()) {
				fallback();
				return;
			}
			const state = stateOf(instance);
			const sourceId = sourceIdOf(instance);
			async function saveWithWorker(meta) {
				const geom = gifSaveCrop(instance, SendArry, meta.width, meta.height);
				const pair = geom.pair;
				const cropSend = geom.cropSend;
				const cropW = cropSend.IW;
				const cropH = cropSend.IH;
				const baseSize = getOutputSize(cropW, cropH, getBaseLimit(instance.arg, limits), pair),
					tierInfo = planUniqueTiers(baseSize.width, baseSize.height, limits, pair),
					tiers = tierInfo.tiers.map(function(tier) {
						return { width: tier.width, height: tier.height };
					}),
					tierPlan = tierInfo.tierPlan;
				const res = await requestGifWorker(instance, sourceId, "gifSave", function() {
					return {
						crop: { X: Math.max(0, cropSend.X), Y: Math.max(0, cropSend.Y), IW: cropW, IH: cropH },
						rotation: rotation,
						tiers: tiers,
						name: state.effectName,
						maxColors: GIF_MAX_COLORS,
						limits: SAVE_LIMITS
					};
				}, alive);
				if (aborted()) return;
				if (!res.outputs || res.outputs.length !== tiers.length) {
					fallback();
					return;
				}
				const uniqueOutputs = res.outputs.map(function(item) {
					return createTierOutput(new Blob([item.gif], { type: "image/gif" }), item.width, item.height);
				});
				finish(expandTierOutputs(tierPlan, uniqueOutputs));
			}
			try {
				let meta = state.meta;
				/*编辑阶段已知原 GIF 尺寸时直接用，省掉保存前的 metaOnly 往返与一次缓冲复制*/
				if (!hasGifSize(meta) && hasValidSize(instance._gifOriginalWidth, instance._gifOriginalHeight))
					meta = state.meta = { width: instance._gifOriginalWidth, height: instance._gifOriginalHeight };
				if (!hasGifSize(meta)) {
					const decoded = await requestGifWorker(instance, sourceId, "gifDecode", function() {
						return { limits: SAVE_LIMITS, metaOnly: true };
					}, alive);
					if (aborted()) return;
					meta = state.meta = decoded.meta;
				}
				await saveWithWorker(meta);
			} catch (error) {
				if (aborted()) return;
				/*上限错误、Worker 超时与原 GIF 读取失败直接上报，避免回退主线程重做同样失败的高耗时任务*/
				if (isGifWorkerFatal(error)) {
					finished = true;
					fail(error);
					return;
				}
				fallback();
			}
		})().catch(function() {
			if (aborted()) return;
			fallback();
		});
	}
	/*主线程兜底保存: 读取帧 → 逐帧特效/裁剪 → 分档缩放 → 编码输出; alive 失效时释放已建帧并停止后续计算*/
	function saveOnMain(html5, SendArry, instance, sizes, success, fail, alive) {
		const state = stateOf(instance);
		const canceled = function() {
			return !alive();
		};
		function start(data) {
			const ownsSource = data.ownsFrames !== false;
			if (canceled()) {
				if (ownsSource) releaseFrames(data.frames);
				return;
			}
			const meta = data.meta;
			let sourceFrames = data.frames;
			const effectBaked = !!data.effectBaked;
			const effectName = state.effectName;
			const baseLimit = getBaseLimit(instance.arg, sizes);
			let baseFrames = [];
			const sourceW = meta.width;
			const sourceH = meta.height;
			const geom = gifSaveCrop(instance, SendArry, sourceW, sourceH);
			const pair = geom.pair;
			const cropSend = geom.cropSend;
			let cropW = cropSend.IW;
			let cropH = cropSend.IH;
			let baseWidth = 0;
			let baseHeight = 0;
			let targetCanvas = null;
			let targetCtx = null;
			function cleanup() {
				releaseFrames(baseFrames);
				baseFrames = [];
				if (ownsSource)
					releaseFrames(sourceFrames);
				sourceFrames = [];
				releaseCanvas(targetCanvas);
				targetCanvas = targetCtx = null;
			}
			function cropFrame(sourceCanvas, delay) {
				cropSend.IW = cropW;
				cropSend.IH = cropH;
				let baseCanvas;
				try {
					baseCanvas = cropBaseCanvas(html5, instance, cropSend, sourceCanvas, sourceW, sourceH, true, baseLimit);
				} catch (error) {
					cleanup();
					if (!canceled()) fail(error);
					return false;
				}
				if (!baseWidth) {
					baseWidth = baseCanvas.width;
					baseHeight = baseCanvas.height;
					if (!hasValidSize(baseWidth, baseHeight)) {
						releaseCanvas(baseCanvas);
						cleanup();
						if (!canceled()) fail(langError("error.gif.invalidOutputSize"));
						return false;
					}
				}
				baseFrames.push({ canvas: baseCanvas, delay });
				return true;
			}
			const renderEffectAsync = function(canvas) {
				return new Promise(function(resolve, reject) {
					renderEffectToCanvas(canvas, effectName, resolve, reject);
				});
			};
			async function prepareFrame(frameIndex) {
				while (frameIndex < sourceFrames.length) {
					if (canceled()) {
						cleanup();
						return;
					}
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
						if (!canceled()) fail(error);
						return;
					}
					if (canceled()) {
						releaseCanvas(effectFrame);
						cleanup();
						return;
					}
					if (!cropFrame(effectFrame, item.delay)) {
						releaseCanvas(effectFrame);
						return;
					}
					releaseCanvas(effectFrame);
					frameIndex++;
				}
				encodeTiers();
			}
			function encodeTiers() {
				if (canceled()) {
					cleanup();
					return;
				}
				runOutputLimits(sizes, baseWidth, baseHeight, pair, function(target, done) {
					const width = target.width;
					const height = target.height;
					function buildOut() {
						const out = [];
						let frameIndex = 0;
						while (frameIndex < baseFrames.length) {
							const item = baseFrames[frameIndex];
							if (width === baseWidth && height === baseHeight) {
								out.push(framePixels(item.canvas.getContext("2d"), width, height, item.delay));
								frameIndex++;
								continue;
							}
							if (!targetCanvas) {
								targetCanvas = createCanvas(baseWidth, baseHeight);
								targetCtx = targetCanvas.getContext("2d");
							}
							const send = baseTierSend(baseWidth, baseHeight, SendArry, pair);
							html5.CtxDrawImage(targetCtx, send, targetCanvas, instance, item.canvas, true, target.limit, baseWidth, baseHeight);
							out.push(framePixels(targetCtx, width, height, item.delay));
							frameIndex++;
						}
						return out;
					}
					function releaseTarget() {
						releaseCanvas(targetCanvas);
						targetCanvas = targetCtx = null;
					}
					function failEncode(error) {
						releaseTarget();
						cleanup();
						if (!canceled()) fail(error);
					}
					function finishEncode(buffer) {
						releaseTarget();
						if (canceled()) {
							cleanup();
							return;
						}
						done(createTierOutput(new Blob([buffer], { type: "image/gif" }), width, height));
					}
					async function encodeOnMain(out) {
						const codec = await loadGifCodec();
						return encodeGifFrames(codec, meta, out, width, height, GIF_MAX_COLORS);
					}

					/*位图直接转移给 Worker: 缩放 + 读回 + 编码全在 Worker, 主线程零 getImageData*/
					async function encodeWithBitmaps() {
						function closeBitmaps(list) {
							for (let i = 0; i < list.length; i++) {
								const bitmap = list[i];
								closeBitmap(bitmap);
								list[i] = null;
							}
						}
						function createBitmaps() {
							const bitmaps = new Array(baseFrames.length);
							let failed = false;
							const tasks = baseFrames.map(function(frame, index) {
								return createBitmap(frame.canvas).then(function(bitmap) {
									if (failed) {
										closeBitmap(bitmap);
										return null;
									}
									bitmaps[index] = bitmap;
									return bitmap;
								});
							});
							return Promise.all(tasks).then(function() {
								return bitmaps;
							}, function(error) {
								failed = true;
								closeBitmaps(bitmaps);
								throw error;
							});
						}
						const bitmaps = await createBitmaps();
						if (canceled()) {
							closeBitmaps(bitmaps);
							cleanup();
							return null;
						}
						/*请求未送达/Worker 提前退出时关闭尚未交给 Worker 的位图，避免原生像素内存泄漏*/
						function closeOwned() {
							closeBitmaps(bitmaps);
						}
						let res;
						try {
							res = await shearphoto.effectWorker.gifEncodeBitmaps({
								width,
								height,
								baseWidth,
								baseHeight,
								looped: meta.looped !== false,
								loopCount: meta.loopCount || 0,
								maxColors: GIF_MAX_COLORS,
								frames: bitmaps.map(function(bitmap, i) {
									return { bitmap, delay: baseFrames[i].delay };
								})
							}, bitmaps, closeOwned);
						} catch (error) {
							closeOwned();
							throw error;
						}
						return res.gif;
					}
					(async function() {
						try {
							let gif;
							const worker = shearphoto.effectWorker;
							if (worker.supported()) {
								try {
									gif = await encodeWithBitmaps();
									if (gif === null) return;
								} catch (error) {
									if (canceled()) {
										cleanup();
										return;
									}
									if (isGifWorkerFatal(error))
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
					if (!canceled()) success(results);
				});
			}
			prepareFrame(0).catch(function(error) {
				cleanup();
				if (!canceled()) fail(error);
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
		readFrameList(instance, start, fail, SAVE_LIMITS, alive);
	}
	return { compress: compress, preview: preview, applyCached: applyCached, clearCurrentEffect: clearCurrentEffect, clearEffectCache: clearEffectCache, effectNames: effectNames, dropEffectCache: dropEffectCache, release: release, originalUrl: originalUrl, currentEffect: currentEffect, save: save };
})();


/*导入压缩：先用图片尺寸做快速判断，超限才交给引擎逐帧缩放重编码；已在限制内直接用原文件*/
function compressGifSource(instance, zip, done) {
	const sourceUrl = instance._gifUrl || instance._gifRemoteUrl;
	const loadToken = instance._loadToken;
	const alive = function() {
		return !lifecycleAborted(instance, loadToken);
	};
	let probe;
	/*zip 已由 normalizeLoadImgZip 归一化: false 或 [正整数最大边, 0~1 质量]*/
	if (!zip || !isFunction(window.Image)) {
		done(false);
		return;
	}
	const maxEdge = zip[0];
	const maxColors = Math.max(2, Math.round(GIF_MAX_COLORS * zip[1]));
	probe = new Image();
	instance._gifProbe = probe;
	bindLoadError(probe, function(img) {
		probe = null;
		clearGifProbe(instance, img);
		/*探测期间实例销毁、换图或 GIF 源地址变化：迟到结果直接丢弃并结束等待*/
		if (!alive() || (instance._gifUrl || instance._gifRemoteUrl) !== sourceUrl) {
			done(false);
			return;
		}
		const width = img.width,
			height = img.height;
		if (!hasValidSize(width, height)) {
			done(false);
			return;
		}
		/*探测的是压缩前的原始 GIF; 记录原图尺寸, 压缩预览只用于显示*/
		if (!hasValidSize(instance._gifOriginalWidth, instance._gifOriginalHeight)) {
			instance._gifOriginalWidth = width;
			instance._gifOriginalHeight = height;
		}
		if (width <= maxEdge && height <= maxEdge) {
			done(false);
			return;
		}
		GifEngine.compress(instance, maxEdge, maxColors, function(blob) {
			if (!alive()) {
				done(false);
				return;
			}
			done(blob);
		});
	}, function(img) {
		probe = null;
		clearGifProbe(instance, img);
		done(false);
	});
	probe.src = sourceUrl;
}

/*--------------------------GIF 能力接口结束-------------------------------------------------------------------------------*/

/*--------------------------特效引擎接口开始-------------------------------------------------------------------------------*/
/*Worker 优先、主线程特效引擎兜底、结果转画布都在核心内完成：
  支持 Worker 时主线程不下载特效模块；只有 Worker 不可用或失败时才按需加载主线程引擎。*/

/*主线程特效引擎取用：优先当前核心，其次页面登记表（脚本被另一个核心按 URL 去重时零请求补挂）*/
function mainThreadPsLib() {
	const SP = shearphoto;
	if (isFunction(SP.psLib)) return SP.psLib;
	const store = window.shearphotos && window.shearphotos.psLib;
	if (isFunction(store)) {
		SP.psLib = store;
		return store;
	}
	return null;
}

/*加载主线程特效兜底引擎：并发请求交给 loadPluginResource 合并*/
function loadEffectsFallback() {
	return loadPluginResource("effects", mainThreadPsLib);
}

function isOriginalEffect(name) {
	return name === EFFECT_ORIGINAL;
}

/*把特效结果画到新 canvas, 输入可以是 raw RGBA、Blob 或 DataURL*/
function effectResultToCanvas(result, width, height, success, fail) {
	const URLFun = window.URL;
	let canvas, blob, url, image;
	if (!result) {
		fail(langError("error.gif.effectFrame"));
		return;
	}
	if (result.data) {
		try {
			canvas = rawToCanvas({ data: result.data, width: width, height: height });
		} catch (error) {
			result.data = null;
			fail(error || langError("error.effect.failed"));
			return;
		}
		result.data = null;
		success(canvas);
		return;
	}
	blob = isString(result) ? result : (result.blob || result);
	if (isString(blob)) {
		url = blob;
	} else {
		if (!URLFun || !isFunction(URLFun.createObjectURL)) {
			fail(langError("error.effect.unsupported"));
			return;
		}
		url = createBlobUrl(URLFun, blob);
		if (!url) {
			fail(langError("error.effect.failed"));
			return;
		}
	}
	function releaseImage() {
		if (!isString(blob)) revokeBlobUrl(URLFun, url);
		if (image) image.src = "";
		image = null;
	}
	try {
		image = new Image();
		bindLoadError(image, function(img) {
			try {
				canvas = createCanvas(width, height);
				canvas.getContext("2d").drawImage(img, 0, 0, width, height);
			} catch (error) {
				releaseCanvas(canvas);
				canvas = null;
				releaseImage();
				fail(error || langError("error.effect.failed"));
				return;
			}
			releaseImage();
			success(canvas);
		}, function() {
			releaseImage();
			fail(langError("error.effect.read"));
		});
		image.src = url;
	} catch (error) {
		releaseImage();
		fail(error || langError("error.effect.failed"));
	}
}

/*特效引擎按 width/height 建画布, 分离态 Image 没有内容属性时 width/height 为 0, 先补齐尺寸*/
function prepareEffectImage(img, width, height) {
	img.setAttribute("width", String(width));
	img.setAttribute("height", String(height));
	setStyleSize(img, width + "px", height + "px");
}

/*主线程兜底：特效引擎直接处理画布。
 * 默认返回 Blob(预览特效入缓存); wantCanvas=true 时直接把结果画布交回(调用方负责 releaseCanvas),
 * 供静态图保存、GIF 逐帧与统一特效渲染复用，省掉 canvas→Blob→Image→canvas 往返。
 * source 为 ImageBitmap 时：先落到唯一一张中转画布（特效引擎构造需要带 style 的元素并同步读像素），
 * 立刻 close 位图；引擎调用返回时已同步 drawImage+getImageData 拷贝完像素，立即 releaseCanvas 中转画布。 */
function runEffectMain(source, name, type, quality, wantCanvas) {
	let input = source, tempCanvas = null, AP, result, ownsSource = isImageBitmap(source);
	try {
		const lib = mainThreadPsLib();
		if (!isFunction(lib)) throw langError("error.effect.engineLoad");
		if (ownsSource) {
			if (!hasValidSize(source.width, source.height)) throw langError("error.effect.failed");
			tempCanvas = createCanvas(source.width, source.height);
			tempCanvas.getContext("2d").drawImage(source, 0, 0);
			input = tempCanvas;
			/*位图已复制进中转画布，立刻关闭释放位图内存*/
			closeBitmap(source);
			ownsSource = false;
		}
		setStyleSize(input, input.width + "px", input.height + "px");
		AP = lib(input);
		/*特效引擎构造过程已同步拷贝像素；中转画布已经没用了，立即释放（不等特效算完/编码完）*/
		releaseCanvas(tempCanvas);
		tempCanvas = null;
		const isOriginal = isOriginalEffect(name);
		result = isOriginal ? AP : AP.ps(name);
		const canvas = result.canvas,
			ctx = result.context;
		if (!isOriginal) ctx.putImageData(result.imgData, 0, 0);
		result.imgData = null;
		if (AP !== result) {
			releaseCanvas(AP.canvas);
			AP.imgData = null;
		}
		if (wantCanvas) return Promise.resolve(canvas);
		if (!outputKeepsAlpha(type)) {
			/*不保留 alpha 的预览输出：只把白底垫在透明像素后面，不覆盖已有内容*/
			ctx.save();
			ctx.globalCompositeOperation = "destination-over";
			ctx.fillStyle = OPAQUE_FILL;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.restore();
		}
		return blobFromCanvas(canvas, type, quality).then(function(blob) {
			releaseCanvas(canvas);
			return blob;
		}, function(error) {
			releaseCanvas(canvas);
			throw error;
		});
	} catch (error) {
		releaseCanvas(tempCanvas);
		/*位图还没 close(如 createCanvas 失败 / drawImage 抛错)时在这里关闭; 已 close 的不会重复处理*/
		if (ownsSource) closeBitmap(source);
		/*特效引擎已建画布后特效执行/编码抛错时释放画布与像素引用，避免异常路径遗留整图缓冲*/
		if (AP && AP.canvas) {
			releaseCanvas(AP.canvas);
			AP.imgData = null;
			if (result && result !== AP) {
				releaseCanvas(result.canvas);
				result.imgData = null;
			}
		}
		throw error;
	}
}

function applyEffectMain(source, name, type, quality, wantCanvas) {
	return loadEffectsFallback().then(function() {
		return runEffectMain(source, name, type, quality, wantCanvas);
	}, function(error) {
		/*特效脚本没加载起来时主线程拿不到控制权，已交给本入口的位图由这里释放*/
		if (isImageBitmap(source)) closeBitmap(source);
		throw error;
	});
}

/*向 Worker 提交特效任务; 不支持或同步抛错时返回 null, 由调用方回退主线程*/
function requestWorkerEffect(source, name, type, quality, raw) {
	const manager = shearphoto.effectWorker;
	if (!manager.supported()) return null;
	try {
		return manager.apply(source, name, type, quality, raw, !raw && !outputKeepsAlpha(type) ? OPAQUE_FILL : "");
	} catch (error) {
		return null;
	}
}

/*Worker 特效请求统一调度: 不支持/同步异常走主线程; 超时说明计算量过载, 直接失败不再回退*/
function runEffectWorkerTask(source, name, type, quality, raw, onResult, onFallback, onTimeoutFail) {
	const task = requestWorkerEffect(source, name, type, quality, raw);
	if (!task) {
		onFallback();
		return null;
	}
	return task.then(onResult, function(error) {
		if (isEffectTimeout(error)) {
			onTimeoutFail(error);
			return;
		}
		onFallback(error);
	});
}

/*把特效应用到图片/画布: Worker 与主线程回退都只返回一个 Blob*/
function applyImageEffect(source, name, type, quality, success, fail) {
	const fallback = function() {
		applyEffectMain(source, name, type, quality).then(success, function(error) {
			fail(error || langError("error.effect.failed"));
		});
	};
	runEffectWorkerTask(source, name, type, quality, false, success, fallback, fail);
}

/*
 * 把特效应用到图像/画布并返回处理后的画布: Worker raw 优先, 主线程特效引擎直接返回画布, 避免 Blob 编解码往返。
 * source 为 ImageBitmap 且 Worker transfer 失败时，通过 recover() 重新解码一张位图再走主线程；普通画布传 source 本身即可。
 */
function renderEffectToCanvas(source, name, success, fail, recover) {
	let sourceW = source.width, sourceH = source.height, finished = false;

	function settle(canvas) {
		if (finished) {
			releaseCanvas(canvas);
			return;
		}
		finished = true;
		success(canvas);
	}

	function failOnce(error) {
		if (finished) return;
		finished = true;
		fail(error || langError("error.effect.failed"));
	}

	function runMain(src) {
		applyEffectMain(src, name, "image/png", 1, true).then(settle, failOnce);
	}

	function fallback(error) {
		/*位图已被 Worker transfer(detached): 重新取一张位图再走主线程*/
		if (isImageBitmap(source) && !hasValidSize(source.width, source.height)) {
			if (!isFunction(recover)) { failOnce(error); return; }
			recover().then(function(next) {
				sourceW = next.width;
				sourceH = next.height;
				runMain(next);
			}, failOnce).then(null, failOnce);
			return;
		}
		runMain(source);
	}

	const task = runEffectWorkerTask(source, name, "image/png", 1, true, function(result) {
		if (finished) return;
		effectResultToCanvas(result, sourceW, sourceH, settle, failOnce);
	}, fallback, failOnce);
	if (!task) return;
	task.then(null, failOnce);
}

/*--------------------------特效引擎接口结束-------------------------------------------------------------------------------*/

/*--------------------------特效落地与管线开始-------------------------------------------------------------------------------*/
/*面板点击、外部 API、GIF 预览三条入口共用同一套落地与提示，避免各写一遍*/

/*GIF 压缩预览字段统一落地：原图来源不动，只替换编辑预览地址与预览图包*/
function applyGifCompressedPreview(instance, blob, objectUrl) {
	const html5 = instance.HTML5;
	instance._gifUrl = objectUrl;
	html5.BOLBID = objectUrl;
	setPreviewPackage(html5, blob, objectUrl);
	instance._gifPreviewPackage = blob;
}

/*切换当前显示图：主图、运行图三元组、预览缓存地址与预览图包同步更新*/
function showEffectUrl(instance, url, packageSource) {
	const HTML5 = instance.HTML5;
	const previewDomimg = instance._preview.domimg;
	const previewOn = !!(previewDomimg && previewDomimg[1]);
	/*预览关闭时只切主图，不计算预览源，也不触发本地 GIF 原图地址创建*/
	HTML5.SetSrc(url, instance.arg.ImgMain, previewDomimg, previewOn ? previewDisplayUrl(instance, url) : undefined);
	setRunImageUrl(instance, url);
	instance._previewImgUrl = url;
	setPreviewPackage(HTML5, packageSource || url, url);
}

/*特效回滚上下文：面板路径带高亮节点，外部 API 路径没有面板高亮，只回滚特效名*/
function effectRollbackCtx(instance, effectNode) {
	const HTML5 = instance.HTML5;
	return {
		HTML5: HTML5,
		effectNode: effectNode || false,
		previousAclick: HTML5.Aclick,
		previousEffectName: HTML5._effectName || ""
	};
}

/*外部特效入口公共锁检查: 保存/特效处理中提示忙并返回 true, 调用方直接退出*/
function effectEntryBlocked(instance, tipMuted) {
	if (!instance.HTML5.lock) return false;
	pointTip(instance, "wait", instanceT(instance, "tip.effectBusy"), tipMuted);
	return true;
}

/*统一特效高亮状态: Aclick 字段与节点上的 "Aclick" 类始终成对*/
function setEffectHighlight(HTML5, effectNode) {
	const next = effectNode || false;
	removeClass(HTML5.Aclick, "Aclick");
	HTML5.Aclick = next;
	if (next) addClass(next, "Aclick");
}

/*特效失败时回滚界面状态：恢复上一个高亮项与特效名，
  保证同一个效果可以再次点击重试；外部 API 路径没有面板节点，只恢复特效名*/
function restoreEffectState(ctx) {
	const HTML5 = ctx.HTML5;
	if (ctx.effectNode) {
		/*高亮已被其它操作改走时不再回滚，避免覆盖新状态*/
		if (HTML5.Aclick !== ctx.effectNode) return;
		setEffectHighlight(HTML5, ctx.previousAclick || HTML5.artwork || false);
	}
	HTML5._effectName = ctx.previousEffectName;
}

/*特效应用中的统一等待提示: 普通图在提示结束后通过 onReady 继续执行, GIF 不需要回调*/
function showEffectApplying(instance, name, onReady, tipMuted = false) {
	withWaitTip(instance, tipMuted, "effect.applying", 1, onReady, { effect: instanceEffectName(instance, name) }, name);
}

/*特效失败统一出口：回滚调用方的界面状态（高亮/特效名），再按入口位置提示*/
function failEffectTip(instance, error, options) {
	if (instance._destroyed) return;
	restoreEffectState(options.ctx);
	setEffectBusy(instance, false);
	if (!options.tipMuted) instance.pointhandle(3000, options.flag || 0, errorTextFor(instance, error, options.fallback || "error.effect.load"), 0, TIP_COLORS.error, "#fff");
}

/*特效落地成功后的统一收尾：换图、解锁、提示与预览刷新；普通图与 GIF 共用*/
function finishEffectApplied(instance, name, flag, url, packageSource, tipMuted) {
	showEffectUrl(instance, url, packageSource);
	setEffectBusy(instance, false);
	if (!tipMuted) instance.pointhandle(1500, flag || 0, instanceT(instance, "tip.effectApplied", { effect: instanceEffectName(instance, name) }), 3, TIP_COLORS.success, "#fff");
	instance.refreshPreview();
}

/*切回原图成功后的统一收尾*/
function finishOriginalRestored(instance, flag, tipMuted) {
	setEffectBusy(instance, false);
	if (!tipMuted) instance.pointhandle(1500, flag || 0, instanceT(instance, "tip.originalRestored"), 3, TIP_COLORS.success, "#fff");
	instance.refreshPreview();
}

/*
 * 非 GIF 特效统一管线(面板点击 / 外部 API):
 * “原图”直接切回真原图，不生成副本也不写缓存；其余特效缓存命中直接落地，未命中再交给引擎。
 * options: { ctx, flag, quality, tipMuted }
 */
function applyEffectPipeline(instance, name, options) {
	const HTML5 = instance.HTML5;
	const flag = options.flag;
	const tipMuted = options.tipMuted;
	/*每发起一次特效/原图/缓存切换都推进任务令牌：旧任务的迟到结果与失败一律丢弃*/
	const source = HTML5.Images;
	const token = nextMainEffectToken(HTML5);

	function alive() {
		return !instance._destroyed && token === HTML5.effectToken && HTML5.Images === source;
	}

	function apply(result) {
		if (!alive()) return;
		const url = isBlobOrFile(result) ? setMainImageSource(HTML5, result) : false;
		if (!url) {
			failEffectTip(instance, effectUnsupportedError(instance), options);
			return;
		}
		/*结果按名字缓存：同名覆盖并置为最新，最多留三个*/
		effectCachePut(HTML5.effectCache, name, result);
		finishEffectApplied(instance, name, flag, url, result, tipMuted);
	}

	const fail = function(error) {
		/*换图或发起新特效后，旧任务的失败回调同样直接丢弃*/
		if (!alive()) return;
		failEffectTip(instance, error, options);
	};

	/*“原图”不走特效引擎：直接恢复载入时的原图，避免把当前特效图重新编码成副本*/
	if (isOriginalEffect(name)) {
		if (!restoreOriginalPreview(instance)) {
			failEffectTip(instance, new Error(instanceT(instance, "error.effect.failed")), options);
			return false;
		}
		finishOriginalRestored(instance, flag, tipMuted);
		return true;
	}

	/*特效结果按名字缓存：同一张图内再次点击直接复用，不再走引擎*/
	const cached = effectCacheGet(HTML5.effectCache, name);
	if (cached) {
		apply(cached);
		return;
	}
	const start = function() {
		if (!alive()) return;
		applyImageEffect(source, name, HTML5.ImagesType, options.quality, apply, fail);
	};
	showEffectApplying(instance, name, start, tipMuted);
}

/*
 * GIF 特效统一管线(面板点击 / 外部 API):
 * 预览、缓存与令牌都在 GIF 引擎里，这里只负责换图与提示。
 * options: { ctx, flag, tipMuted }
 */
function applyGifEffectPipeline(instance, name, options) {
	const HTML5 = instance.HTML5;
	const flag = options.flag;
	const tipMuted = options.tipMuted;
	/*GIF 失败提示文案与普通特效不同，单独一份选项*/
	const failOptions = { ctx: options.ctx, flag: flag, fallback: "error.gif.effect", tipMuted: tipMuted };

	function fail(error) {
		failEffectTip(instance, error, failOptions);
	}

	function applyUrl(url, blob) {
		if (instance._destroyed) return;
		finishEffectApplied(instance, name, flag, url, blob, tipMuted);
	}

	if (isOriginalEffect(name)) {
		/*先拿到原图地址再清当前特效：地址生成失败时保留当前特效与显示地址不被破坏*/
		const originalUrl = GifEngine.originalUrl(instance);
		if (!originalUrl) {
			failEffectTip(instance, langError("error.gif.released"), failOptions);
			return false;
		}
		/*切回原图只清当前生效项：特效缓存池保留，切回同一特效时不必重算*/
		GifEngine.clearCurrentEffect(instance);
		HTML5.BOLBID = originalUrl;
		showEffectUrl(instance, originalUrl, instance._gifPreviewPackage || originalUrl);
		finishOriginalRestored(instance, flag, tipMuted);
		return true;
	}

	/*命中缓存直接换地址，不重算*/
	if (GifEngine.applyCached(instance, name, applyUrl)) return true;

	showEffectApplying(instance, name, undefined, tipMuted);
	GifEngine.preview(instance, name, applyUrl, fail);
	return true;
}
/*--------------------------特效落地与管线结束-------------------------------------------------------------------------------*/

function localResultExt(type) {
	type = String(type || "").toLowerCase();
	if (type === "image/png") return "png";
	if (type === "image/webp") return "webp";
	if (type === "image/gif") return "gif";
	return "jpg";
}

/*统一撤销 Blob 地址列表：逐个复用 blob 前缀校验与异常隔离，单条失败不影响后续地址撤销*/
function revokeObjectUrls(URLFun, urls) {
	if (!isArray(urls)) return;
	for (let i = 0; i < urls.length; i++) {
		revokeBlobUrl(URLFun, urls[i]);
	}
}

/*Blob URL 能力：实例自定义 URL 优先，退回页面 window.URL*/
function urlApiOf(html5) {
	return (html5 && html5.URL) || window.URL;
}

/*本地保存使用的 Blob URL 能力：实例自定义 URL 优先，退回页面 window.URL*/
function localUrlApi(instance) {
	return urlApiOf(instance && instance.HTML5);
}

/*释放本地保存生成的 Blob 地址*/
function releaseLocalResults(instance) {
	const urls = instance && instance._localResultUrls;
	if (!isArray(urls)) return;
	revokeObjectUrls(localUrlApi(instance), urls);
	urls.length = 0;
}

/*脱离后端保存：把裁剪结果转成模拟服务端返回的数组*/
function createLocalSaveResults(blobs, outputs, success, fail, URLFun = window.URL) {
	if (!blobs.length || !URLFun || !isFunction(URLFun.createObjectURL)) {
		fail(langError("error.local.unsupported"));
		return;
	}
	const timestamp = Date.now();
	let results = [];
	let urls = [];
	let tempUrls = [];
	let pending = blobs.length;
	let failed = false;

	function cleanup() {
		revokeObjectUrls(URLFun, urls);
		revokeObjectUrls(URLFun, tempUrls);
		urls = [];
		tempUrls = [];
		results = [];
		blobs = null;
		outputs = null;
	}

	function releaseTempUrl(url) {
		const pos = tempUrls.indexOf(url);
		if (pos === -1) return;
		tempUrls.splice(pos, 1);
		revokeBlobUrl(URLFun, url);
	}

	function error(failure) {
		if (failed) return;
		failed = true;
		cleanup();
		if (!(failure instanceof Error)) {
			failure = failure && failure.message ? failure : failure ? new Error(String(failure)) : langError("error.save.localFailed");
		}
		fail(failure);
	}

	function createUrl(blob) {
		const url = createBlobUrl(URLFun, blob);
		if (!url) {
			error(langError("error.save.localFailed"));
			return false;
		}
		return url;
	}

	function assign(index, blob, width, height) {
		const url = createUrl(blob);
		if (!url) return;
		urls.push(url);
		results[index] = {
			ImgUrl: url,
			ImgName: `shearphoto_local_${timestamp}_${index + 1}.${localResultExt(blob.type)}`,
			ImgWidth: width,
			ImgHeight: height
		};
		pending--;
		if (pending === 0) {
			success({
				results: results,
				urls: urls
			});
		}
	}

	for (let i = 0; i < blobs.length; i++) {
		if (failed) return;
		const index = i;
		const blob = blobs[i];
		const output = outputs[index];
		if (output && output.blob === blob && output.width > 0 && output.height > 0) {
			assign(index, blob, output.width, output.height);
			if (failed) return;
			continue;
		}
		const url = createUrl(blob);
		if (!url) return;
		tempUrls.push(url);
		try {
			const image = new Image();
			bindLoadError(image, function(img) {
				img.src = "";
				if (failed) return;
				const size = imagePixelSize(img);
				releaseTempUrl(url);
				if (!size[0] || !size[1]) {
					error(langError("error.local.sizeRead"));
					return;
				}
				assign(index, blob, size[0], size[1]);
			}, function(img) {
				img.src = "";
				if (failed) return;
				releaseTempUrl(url);
				error(langError("error.local.read"));
			});
			image.src = url;
		} catch (failure) {
			releaseTempUrl(url);
			error(failure);
			return;
		}
	}
}

/*容器参数统一解析成元素：支持 id / CSS 选择器、DOM 元素和 jQuery 对象*/
function resolveContainerElement(container) {
	let el = container;
	let selector;
	if (isString(el)) {
		selector = el;
		el = document.getElementById ? document.getElementById(selector) : null;
		if (!el && document.querySelector) {
			try {
				el = document.querySelector(selector);
			} catch (error) {
				el = null;
			}
		}
	} else if (el && el.jquery) {
		el = el[0];
	}
	return el || null;
}

/*安全读取计算样式：元素为空或无 getComputedStyle 能力时返回 null*/
function computedStyleOf(el) {
	return el && isFunction(window.getComputedStyle) ? window.getComputedStyle(el, null) : null;
}

/*样式值变化才写入，避免无意义的样式失效与重排*/
function setStyleIfChanged(el, prop, value) {
	if (el && el.style[prop] !== value) el.style[prop] = value;
}
/*成对写入宽高样式：任一项变化才写对应项，布局/预览同步共用*/
function setStyleSize(el, width, height) {
	setStyleIfChanged(el, "width", width);
	setStyleIfChanged(el, "height", height);
}
/*布局宽度：桌面写像素值，移动端清掉内联宽度，交给 CSS/变量布局并保留用户自定义样式*/
function setLayoutWidth(el, width, mobile) {
	setStyleIfChanged(el, "width", mobile ? "" : width);
}

/*文案值变化才写 textContent, 返回是否写入过, 供需要切换动画/重排的调用方复用*/
function setTextIfChanged(node, text) {
	if (!node || node.textContent === text) return false;
	node.textContent = text;
	return true;
}

/*正数 CSS 像素值：解析失败或非正数统一归零*/
function positiveCssNumber(value) {
	return positiveNumberOr(value, 0);
}

/*左右内边距合计：内容宽度计算与盒模型边框内边距合计共用*/
function horizontalPadding(cs) {
	return positiveCssNumber(cs.paddingLeft) + positiveCssNumber(cs.paddingRight);
}

/*左右 border + padding 合计: 祖先占位、flex 兄弟与 max-width 换算共用*/
function horizontalBoxPadding(cs) {
	return horizontalPadding(cs) + positiveCssNumber(cs.borderLeftWidth) + positiveCssNumber(cs.borderRightWidth);
}

/*挂载容器内容宽度: clientWidth 负责布局宽度(不含边框与滚动条), 再扣掉左右 padding;
  clientWidth / offsetWidth 是整数，用 getBoundingClientRect 的小数部分补回取整误差。
  元素或祖先带 transform 时 rect 被缩放, 差值会超过 1px, 此时只保留整数布局宽度*/
function readElementContentWidth(el, cs) {
	let width;
	let padding;
	let correction;
	if (!el || el.nodeType !== 1) return 0;
	cs = cs || computedStyleOf(el);
	padding = cs ? horizontalPadding(cs) : 0;
	width = el.clientWidth || 0;
	if (width > 0) {
		width -= padding;
		if (isFunction(el.getBoundingClientRect)) {
			correction = el.getBoundingClientRect().width - (el.offsetWidth || 0);
			if (Math.abs(correction) <= 1) width += correction;
		}
	}
	return width > 0 ? width : 0;
}

/*布局视口宽度: documentElement.clientWidth 不含竖向滚动条, 读不到时才回退 innerWidth*/
function readLayoutViewportWidth() {
	const root = document.documentElement;
	return (root && root.clientWidth) || window.innerWidth || 0;
}

/*元素横向 margin + border + padding 合计：用于把祖先可用宽度换算成目标容器内容宽度*/
function elementHorizontalInsets(el, cs) {
	if (!el || el.nodeType !== 1) return 0;
	cs = cs || computedStyleOf(el);
	if (!cs) return 0;
	return positiveCssNumber(cs.marginLeft) + positiveCssNumber(cs.marginRight) + horizontalBoxPadding(cs);
}

/*解析 CSS 长度(px / %)为像素值; auto、none 等返回 fallback*/
function resolveCssLength(text, base, fallback) {
	let value;
	if (!isString(text)) return fallback;
	text = trimText(text);
	if (!text || text === "auto" || text === "content" || text === "none" || text === "normal") return fallback;
	value = parseFiniteNumber(text);
	if (value === false) return fallback;
	return isPercentSize(text) ? base * value / 100 : value;
}

function isFlexRowStyle(cs) {
	const display = cs && cs.display;
	if (display !== "flex" && display !== "inline-flex") return false;
	const direction = cs.flexDirection || "row";
	return direction === "row" || direction === "row-reverse";
}

/*flex 行内兄弟项的占位宽度: 一次读取样式, 同时算出正常占位 preferred 与可收缩下限 min,
  不用被挤压后的实际宽度，避免组件变宽把兄弟挤窄后又反过来把容器算宽*/
function flexSiblingMetrics(el, parentContent, cs) {
	let boxSizing;
	let borderPadding;
	let basis;
	let width;
	let minText;
	let minWidth;
	let maxWidth;
	let margin;
	let preferred;
	let shrink;
	let min;
	if (!cs) cs = computedStyleOf(el);
	if (!cs) {
		preferred = el.offsetWidth || 0;
		return { preferred: preferred, min: preferred };
	}
	boxSizing = cs.boxSizing || "content-box";
	borderPadding = horizontalBoxPadding(cs);
	width = 0;
	basis = cs.flexBasis || "auto";
	if (basis !== "auto" && basis !== "content") {
		width = resolveCssLength(basis, parentContent, 0);
		if (width > 0 && boxSizing !== "border-box") width += borderPadding;
	}
	if (!(width > 0) && el.style && el.style.width) {
		width = resolveCssLength(el.style.width, parentContent, 0);
		if (width > 0 && boxSizing !== "border-box") width += borderPadding;
	}
	if (!(width > 0)) {
		width = el.offsetWidth || (isFunction(el.getBoundingClientRect) ? el.getBoundingClientRect().width : 0);
	}
	minText = cs.minWidth || "";
	minWidth = resolveCssLength(minText, parentContent, NaN);
	maxWidth = resolveCssLength(cs.maxWidth, parentContent, Infinity);
	if (minWidth > 0) {
		if (boxSizing !== "border-box") minWidth += borderPadding;
		if (width < minWidth) width = minWidth;
	}
	if (isFiniteNumber(maxWidth) && maxWidth > 0) {
		if (boxSizing !== "border-box") maxWidth += borderPadding;
		if (width > maxWidth) width = maxWidth;
	}
	margin = positiveCssNumber(cs.marginLeft) + positiveCssNumber(cs.marginRight);
	preferred = width + margin;
	shrink = safeParseFloat(cs.flexShrink);
	min = preferred;
	if (shrink > 0 && minText && minText !== "auto" && minText !== "content" && isFiniteNumber(minWidth) && minWidth >= 0) {
		min = minWidth + margin;
		if (boxSizing !== "border-box") min += borderPadding;
		if (min > preferred) min = preferred;
	}
	return { preferred: preferred, min: min };
}

/*父级同层兄弟占用的横向宽度: flex 行布局还要加上列间距; 隐藏和绝对定位子项不占位
  返回 basis(按 flex-basis / 设定宽度)和 min(可收缩兄弟按 min-width 让出空间后的下限)*/
function siblingHorizontalUsage(parent, child, flexRow, parentContent) {
	let basis = 0;
	let min = 0;
	let count = 0;
	let gap = 0;
	let pcs;
	let node;
	let ncs;
	let rect;
	let preferred;
	let metrics;
	let i;
	if (!parent || !parent.children) return { basis: 0, min: 0 };
	if (flexRow) {
		pcs = computedStyleOf(parent);
		if (parentContent === undefined) parentContent = readElementContentWidth(parent, pcs);
		if (pcs) {
			gap = positiveCssNumber(pcs.columnGap);
			if (!(gap > 0)) gap = positiveCssNumber(pcs.gap);
		}
	}
	for (i = 0; i < parent.children.length; i++) {
		node = parent.children[i];
		if (node === child) continue;
		ncs = computedStyleOf(node);
		if (ncs && (ncs.display === "none" || ncs.position === "absolute" || ncs.position === "fixed")) continue;
		if (flexRow) {
			metrics = flexSiblingMetrics(node, parentContent, ncs);
			basis += metrics.preferred;
			min += metrics.min;
		} else {
			rect = isFunction(node.getBoundingClientRect) ? node.getBoundingClientRect() : null;
			preferred = rect ? rect.width : (node.offsetWidth || 0);
			if (ncs) preferred += positiveCssNumber(ncs.marginLeft) + positiveCssNumber(ncs.marginRight);
			basis += preferred;
			min += preferred;
		}
		count++;
	}
	if (gap > 0 && count > 0) {
		basis += gap * count;
		min += gap * count;
	}
	return { basis: basis, min: min };
}

/*判断元素当前布局宽度是否独立于自身内容（不会被子元素撑大或被百分比子元素反过来撑宽）；
  widgetOuter > 0 时，内容撑开型盒子宽度会等于组件外框宽度，用这个特征识别 flex:0 0 auto / inline-block 等盒子*/
function isStableWidthBox(el, widgetOuter, content, cs) {
	let parent;
	let pcs;
	let boxWidth;
	let equalsWidget;
	let display;
	let position;
	let floatVal;
	let grow;
	let basis;
	let autoBasis;
	let align;
	if (!el || el.nodeType !== 1) return false;
	if (content === undefined) content = readElementContentWidth(el);
	if (!(content > 0)) return false;
	if (el === document.body || el === document.documentElement) return true;
	if (cs === undefined) cs = computedStyleOf(el);
	if (!cs) return false;
	equalsWidget = false;
	if (widgetOuter > 0) {
		boxWidth = isFunction(el.getBoundingClientRect) ? el.getBoundingClientRect().width : content;
		equalsWidget = Math.abs(boxWidth - widgetOuter) <= 2;
	}
	position = cs.position;
	if (position === "absolute" || position === "fixed") return !equalsWidget;
	floatVal = cs.cssFloat || cs.float || "none";
	if (floatVal !== "none") return !equalsWidget;
	display = cs.display || "";
	parent = el.parentElement;
	pcs = computedStyleOf(parent);
	if (pcs) {
		if (pcs.display === "flex" || pcs.display === "inline-flex") {
			if (isFlexRowStyle(pcs)) {
				grow = safeParseFloat(cs.flexGrow) || 0;
				basis = cs.flexBasis || "auto";
				autoBasis = basis === "auto" || basis === "content";
				if (grow <= 0 && autoBasis) return !equalsWidget;
				return true;
			}
			/*flex 纵向: 交叉轴默认 stretch, 宽度跟随父级内容宽; 不拉伸时才由内容决定*/
			align = cs.alignSelf || "auto";
			if (align === "auto" || align === "normal" || align === "stretch") return true;
			return !equalsWidget;
		}
		if (pcs.display === "grid" || pcs.display === "inline-grid") {
			align = cs.justifySelf || "auto";
			if (align === "auto" || align === "normal" || align === "stretch") return true;
			return !equalsWidget;
		}
	}
	if (/^inline/.test(display) || display === "table" || display === "inline-table" ||
		display === "table-cell" || display === "table-row") {
		return !equalsWidget;
	}
	/*普通块级盒子宽度自动铺满包含块，不随内容变化*/
	return true;
}

/*内容撑开型容器(空容器、flex:0 0 auto、inline-block 等)的可用布局宽度:
  自身宽度可能为 0 或被子组件外框撑大，不能直接拿来当百分比基准；
  沿祖先链向上找到宽度独立的包含块，扣除祖先内边距/边框/外边距、同层兄弟占位和间距，
  返回 width(基准可用宽度)与 maxWidth(可收缩兄弟让出空间后的最大可用宽度)*/
function getAutoContainerWidth(el, widgetOuter) {
	const result = { width: 0, maxWidth: 0 };
	let node;
	let parent;
	let extra;
	let pcs;
	let flexRow;
	let parentContent;
	let usage;
	let basisAvail;
	let minAvail;
	let guard = 0;
	if (!el || el.nodeType !== 1) return result;
	extra = elementHorizontalInsets(el);
	node = el;
	while (node && guard++ < 64) {
		parent = node.parentElement;
		if (!parent) break;
		if (parent === document.documentElement) {
			result.width = result.maxWidth = Math.max(0, readLayoutViewportWidth() - extra);
			return result;
		}
		parentContent = readElementContentWidth(parent);
		pcs = computedStyleOf(parent);
		if (isStableWidthBox(parent, widgetOuter, parentContent, pcs)) {
			if (!(parentContent > 0)) return result;
			flexRow = isFlexRowStyle(pcs);
			/*横向可滚动或可换行的 flex 行：子项可溢出父级或在下一行排布，扣掉兄弟占位会把插件硬压窄；
			  此时按父级内容宽度作为可用上限，保持原 PC 排版宽度*/
			usage = flexRow && !(pcs && (/(auto|scroll)/.test(pcs.overflowX || pcs.overflow || "") ||
				pcs.flexWrap === "wrap" || pcs.flexWrap === "wrap-reverse")) ?
				siblingHorizontalUsage(parent, node, true, parentContent) : { basis: 0, min: 0 };
			basisAvail = parentContent - usage.basis - extra;
			minAvail = parentContent - usage.min - extra;
			result.maxWidth = minAvail > 0 ? minAvail : 0;
			/*同级 flex 兄弟可收缩时，插件太窄会让整体比例失衡：
			  在兄弟收缩到 min-width 的范围内，尽量保证插件有默认宽度 500px 的可用空间*/
			if (minAvail > basisAvail) basisAvail = Math.min(minAvail, Math.max(basisAvail, DEFAULT_SCOPE_WIDTH));
			result.width = basisAvail > 0 ? basisAvail : 0;
			return result;
		}
		flexRow = isFlexRowStyle(pcs);
		usage = siblingHorizontalUsage(parent, node, flexRow, flexRow ? parentContent : undefined);
		extra += elementHorizontalInsets(parent, pcs) + usage.basis;
		node = parent;
	}
	result.width = result.maxWidth = Math.max(0, readLayoutViewportWidth() - extra);
	return result;
}

/*max-width 为像素值时限制自动宽度上限*/
function capElementMaxWidth(el, width, cs) {
	let text;
	let value;
	let inset;
	if (!cs) cs = computedStyleOf(el);
	if (!cs) return width;
	text = cs.maxWidth || "";
	if (!/px$/i.test(text)) return width;
	value = safeParseFloat(text);
	if (!(value > 0)) return width;
	if (cs.boxSizing === "border-box") {
		inset = horizontalBoxPadding(cs);
		value -= inset;
	}
	return width > value ? Math.max(0, value) : width;
}

/*测量挂载容器可用于百分比计算的布局宽度；
  返回 width(容器内容宽)、maxWidth(可收缩兄弟让出空间上限)、auto(是否内容撑开型)
  与 direct(容器自身内容宽, 与 getContainerWidth 同口径); direct 一并返回,
  便于同一帧内复用，避免重复读 clientWidth 触发强制重排*/
function measureContainerLayoutWidth(container, widget) {
	const el = resolveContainerElement(container);
	const widgetOuter = widget ? (isFunction(widget.getBoundingClientRect) ?
		widget.getBoundingClientRect().width : (widget.offsetWidth || 0)) : 0;
	let cs;
	let direct;
	let info;
	let width;
	if (!el) return { width: 0, maxWidth: 0, auto: false, direct: 0 };
	direct = readElementContentWidth(el);
	cs = computedStyleOf(el);
	if (direct > 0 && isStableWidthBox(el, widgetOuter, direct, cs)) {
		return { width: direct, maxWidth: direct, auto: false, direct: direct };
	}
	info = getAutoContainerWidth(el, widgetOuter);
	if (info.width > 0) {
		width = capElementMaxWidth(el, info.width, cs);
		return {
			width: width,
			maxWidth: info.maxWidth > 0 ? capElementMaxWidth(el, info.maxWidth, cs) : width,
			auto: true,
			direct: direct
		};
	}
	if (direct > 0) return { width: direct, maxWidth: direct, auto: false, direct: direct };
	return { width: 0, maxWidth: 0, auto: true, direct: direct };
}

/*挂载容器宽度(沿用原逻辑: clientWidth 不含滚动条; 空容器按视口兜底预留 32px);
  info 已由调用方测好时直接复用 direct, 避免同一帧内重复读 clientWidth 触发强制重排*/
function getContainerWidth(container, info) {
	const el = info ? null : resolveContainerElement(container);
	let width = info ? info.direct : readElementContentWidth(el);
	if (!(width > 0)) {
		/*容器隐藏或还没布局时按视口兜底：假设页面左右各 16px 页边距，共预留 32px*/
		width = readLayoutViewportWidth() - 32;
	}
	return Math.max(0, width);
}

/*布局宽度取整：移动端保留小数，桌面端向下取整*/
function layoutWidthOf(width, mobileLayout) {
	return mobileLayout ? width : Math.floor(width);
}

/*稳定布局宽度：桌面按整数像素（向下取整），移动端保留小数；
  只按已测好的容器布局结果计算，测量由调用方做一次，避免同一帧内重复读布局*/
function measureLayoutWidth(info, mobileLayout) {
	if (!info || !(info.width > 0)) return 0;
	return layoutWidthOf(info.width, mobileLayout);
}

/*按当前模式取挂载容器宽度：宽度参数是百分比/auto 时用可用的布局宽度（不含滚动条、不被组件外框撑大）；
  固定像素宽度沿用原有读取方式，保持容器随组件外框撑开的原行为；
  info 已由调用方测好时直接复用，避免重复读 clientWidth 触发强制重排*/
function getScopeContainerWidth(arg, widget, mobileLayout, info) {
	const setting = responsiveBaseWidth(arg, mobileLayout);
	let measured = info;
	let width;
	if (isString(setting)) {
		/*容器布局只测一次：稳定布局宽度和容器自身宽度都取自同一份实测结果*/
		if (!measured) measured = measureContainerLayoutWidth(arg.container, widget);
		width = measureLayoutWidth(measured, mobileLayout);
		if (width > 0) return width;
	}
	return getContainerWidth(arg.container, measured);
}

/*预览配置里是否包含百分比项：百分比预览要用不随组件外框变化的外部可用宽度作基准，避免撑大容器后来回迭代。
  结果按配置引用缓存: 配置在初始化时冻结成 _spBasePreview, 同一份配置每轮只判断一次百分比*/
function previewHasPercent(value) {
	let i;
	if (isString(value)) return isPercentSize(value);
	if (!isArray(value)) return false;
	for (i = 0; i < value.length; i++) {
		if (previewHasPercent(value[i])) return true;
	}
	return false;
}

/*取预览配置的百分比标志：同一份配置只判断一次。
  缓存挂在实例上，键是配置引用；配置换了（换预览配置或重建预览）自然失效*/
function previewPercentFlag(instance, base) {
	const arg = instance && instance.arg;
	let cache;
	if (!arg || !isArray(base)) return false;
	cache = arg._spPreviewPercent;
	if (cache && cache.base === base) return cache.flag;
	const flag = previewHasPercent(base);
	arg._spPreviewPercent = { base: base, flag: flag };
	return flag;
}

/*className 判读与增删，统一维护移动端/完成态的状态类名*/
function hasClass(el, name) {
	return !!el && isString(el.className) && ` ${el.className} `.includes(` ${name} `);
}

function addClass(el, name) {
	if (el && isString(el.className) && !hasClass(el, name)) {
		el.className = el.className ? `${el.className} ${name}` : name;
	}
}

function removeClass(el, name) {
	if (!hasClass(el, name)) return;
	const token = ` ${name} `;
	let value = ` ${el.className} `.replace(token, " ");
	while (value.includes(token)) value = value.replace(token, " ");
	el.className = trimText(value);
}

/*按状态增删类名: 统一走 addClass/removeClass, 避免各处 if/else 与 classList 混用*/
function toggleClass(el, name, active) {
	if (active) addClass(el, name);
	else removeClass(el, name);
}

/*安全移除节点：节点或父节点不存在时直接跳过，避免删节点后继续报错*/
function removeNode(node) {
	if (node && node.parentNode) node.parentNode.removeChild(node);
}

/*顶部提示沿用插件原有的三种视觉样式; type 只决定图标和默认配色*/
const TIP_STYLES = {
	error: { position: 0, background: "#f4102b", color: "#fff" },
	wait: { position: 1, background: "#fbeb61", color: "#fff" },
	success: { position: 3, background: "#16a34a", color: "#fff" },
	info: { position: 2, background: "#2299C7", color: "#fff" }
};

/*常用提示色统一取自 TIP_STYLES, 避免多处重复颜色字面量*/
const TIP_COLORS = {
	error: TIP_STYLES.error.background,
	wait: TIP_STYLES.wait.background,
	success: TIP_STYLES.success.background,
	info: TIP_STYLES.info.background
};

/*复用固定的样式对象，避免高频 showTip 时重复分配*/
function getTipStyle(type) {
	return TIP_STYLES[type] || TIP_STYLES.info;
}

/*裁剪层动画提示预设：只收口参数完全一致的调用，特殊时长/速度/回调仍直接调用 pointhandle*/
const POINT_TIP_PRESETS = {
	error: [2000, 0, 0, TIP_COLORS.error],
	wait: [1500, 1, 1, TIP_COLORS.wait],
	success: [1500, 1, 3, TIP_COLORS.success],
	info: [3000, 10, 2, TIP_COLORS.info]
};

/*按预设展示裁剪层动画提示: message 由调用方按实例语言生成; 同类型同文案仍在显示时直接复用, 避免重复建节点与定时器*/
function pointTip(instance, kind, message, tipMuted = false) {
	if (tipMuted) return;
	const text = toDisplayText(message);
	const presetKind = hasOwn.call(POINT_TIP_PRESETS, kind) ? kind : "error";
	const key = presetKind + "\n" + text;
	const point = instance._pointNode;
	const holder = instance._pointClip || point;
	if (!instance._pointHiding && point && instance._pointTextNode &&
		instance._pointTipKey === key && instance._pointTextNode.textContent === text &&
		holder.parentNode) {
		if (isFunction(instance._pointRefresh)) instance._pointRefresh();
		return;
	}
	const preset = POINT_TIP_PRESETS[presetKind];
	instance.pointhandle(preset[0], preset[1], text, preset[2], preset[3], "#fff");
	instance._pointHiding = false;
	instance._pointTipKey = key;
}

/*内置界面交互标记：执行期间公共接口按界面操作处理，不受 isExternalApiTip 限制*/
function callUiApi(instance, method, arg1) {
	const depth = instance._uiActionDepth;
	instance._uiActionDepth = depth + 1;
	try {
		return method.call(instance, arg1);
	} finally {
		instance._uiActionDepth = depth;
	}
}

/*外部接口操作是否隐藏顶部提示: isExternalApiTip=false 且非内置界面操作*/
function isApiTipMuted(instance) {
	return !instance._uiActionDepth && !!instance.arg && !instance.arg.isExternalApiTip;
}

/*解析本次调用的提示静默状态：未显式指定时按外部接口开关与界面交互上下文判断*/
function resolveTipMuted(instance, tipMutedOverride) {
	return tipMutedOverride === undefined ? isApiTipMuted(instance) : !!tipMutedOverride;
}

/*内部等待 / 选图提示语言 key: 静默收尾只收起这些内部提示, 不误清显式 showTip 提示*/
const PENDING_TIP_KEYS = Object.assign(Object.create(null), {
	"tip.chooseSource": true,
	"tip.creating": true,
	"tip.loading": true,
	"tip.albumLoading": true,
	"tip.heicConverting": true,
	"tip.changingRatio": true,
	"effect.applying": true,
	"tip.gifBuilding": true,
	"tip.processing": true
});

/*当前提示节点的语言 key; 显式 showTip 会移除该标记*/
function pendingTipKey(instance) {
	const node = instance._pointTextNode;
	if (!node) return "";
	return node.getAttribute("data-shearphoto-lang") || "";
}

/*收起当前显示中的内部等待类提示；显式 showTip 已移除语言标记，不会被误清*/
function dismissPendingTip(instance) {
	if (!PENDING_TIP_KEYS[pendingTipKey(instance)]) return;
	instance.pointhandle(-1, 0, "");
}

/*保存结算后立即断开提交负载引用，避免 Blob / FormData 被会话闭包继续持有*/
function releaseSavePayload(session) {
	session.blobs = null;
	session.submitData = null;
	session.resultData = null;
}

/*保存会话结算：标记已结算、恢复交互并释放负载，避免各分支漏清理*/
function settleSaveSession(instance, session) {
	session.settled = true;
	instance.endSaving();
	releaseSavePayload(session);
}

/*保存会话是否已过期(已结算或保存令牌失效): 过期时释放负载并返回 true, 调用方直接退出*/
function saveSessionStale(instance, session) {
	if (!session.settled && session.token === instance._saveToken) return false;
	releaseSavePayload(session);
	return true;
}

/*保存失败统一出口：顶部错误提示 + fail 上报；外部接口静默时只上报不提示*/
function notifySaveError(instance, code, message, detail, tipText, tipMuted) {
	showErrorTip(instance, tipText || instanceT(instance, "error.save.failed"), tipMuted);
	instance.emitError("save", code, message, detail);
}

/*保存失败统一收尾: 先结算会话(恢复交互、释放负载、标记 settled), 再走统一错误出口; 已结算的会话不重复上报*/
function failSaveSession(instance, session, code, message, detail, tipText) {
	if (session.settled) return;
	settleSaveSession(instance, session);
	notifySaveError(instance, code, message, detail, tipText, session.tipMuted);
}

/*释放特效结果缓存：结果能按名字重新算出来，释放后不影响保存输出*/
function releaseEffectCache(instance) {
	instance.HTML5.effectCache.clear();
	GifEngine.clearEffectCache(instance);
}

/*特效缓存快照：记下池里现有的特效名，保存完成后按名字清掉这一份*/
function snapshotEffectCache(instance) {
	return effectCacheNames(instance.HTML5.effectCache).concat(GifEngine.effectNames(instance));
}

/*按名字删除特效缓存条目：只删快照里记过的，保存后新加的特效结果保留*/
function dropEffectCache(instance, names) {
	effectCacheDrop(instance.HTML5.effectCache, names);
	GifEngine.dropEffectCache(instance, names);
}

/*保存成功收尾: complete 钩子、内置完成界面、complete 事件与资源释放都在这里*/
function finishSaveSuccess(instance, serverdata, tipMuted) {
	const lifecycleToken = instance._loadToken;
	/*保存成功：隐藏工具栏；交互恢复由上传/本地保存分支在调用前统一完成*/
	setStyleIfChanged(instance.arg.Shearbar, "display", "none");
	/*成功时先收起“正在处理”提示；自定义 complete 不调用 renderComplete 时也能清理；静默保存不动现有提示*/
	if (!tipMuted) instance.pointhandle(-1, 0, "");
	/*记录旧图片和地址引用: complete 钩子或事件里可能已经导入新图, 不能误删或覆盖*/
	const completedImages = instance.HTML5.Images,
		completedRunImgUrl = instance.runImgUrl;
	/*自定义 complete 默认只做通知，内置完成界面照常显示；钩子返回 false 可跳过*/
	let showComplete = true;
	if (isFunction(instance.complete)) {
		showComplete = invokeHook(instance.complete, instance, serverdata) !== false;
		/*complete 回调内重选/换图/重置/销毁后，旧结果不再继续渲染、派发事件或清理新状态*/
		if (lifecycleAborted(instance, lifecycleToken)) return;
	}
	/*钩子里已经自己调用 renderComplete 时不重复创建；钩子同步换图后不再弹出旧结果的完成界面，避免清理误伤新图*/
	const imageStateChanged = instance.HTML5.Images !== completedImages || instance.runImgUrl !== completedRunImgUrl;
	if (showComplete && !instance._completed && !imageStateChanged) {
		instance.renderComplete(serverdata, tipMuted);
	} else if (!instance._completed && instance.artworkW && instance.artworkH) {
		/*跳过内置完成界面时恢复底部工具栏，编辑器可以继续操作*/
		setStyleIfChanged(instance.arg.Shearbar, "display", "");
	}
	/*上一轮保留的特效结果到这里才清：保存完成才清，保存过程中与保存失败都不动缓存*/
	if (instance._keepEffectNames.length) {
		dropEffectCache(instance, instance._keepEffectNames);
		instance._keepEffectNames = [];
	}
	/*自定义 complete 返回 false 时编辑器继续用：这一轮的特效结果保留，等下一次保存完成后再清*/
	if (!showComplete && !instance._completed) {
		instance._keepEffectNames = snapshotEffectCache(instance);
	}
	if (hasHookListener(instance, "complete")) instance.emit("complete", serverdata);
	/*complete 事件监听器内重选/换图/重置/销毁后，不再用旧结果清理图片与缓存*/
	if (lifecycleAborted(instance, lifecycleToken)) return;
	/*只有内置完成界面接管时才清空图片引用与编辑态缓存; renderComplete 已释放原图和 BOLBID;
	  自定义 complete 返回 false 不显示界面时，编辑器仍可继续使用，必须保留原图供后续保存继续按原图输出*/
	if (instance._completed) {
		if (instance.HTML5.Images === completedImages) {
			delete instance.HTML5.Images;
			instance.releaseMemory({ editing: true });
		}
		if (instance.runImgUrl === completedRunImgUrl) instance.runImgUrl = false;
	}
	/*保存结束不终止 Worker: GIF/编辑态缓存已由 renderComplete/editing 清理, Worker 与已加载依赖保留给同页下一次选图复用*/
}

/*保存流程是否已被取消：事件/钩子中换图、重选、销毁或再次保存都会让令牌失效*/
function isSubmitAborted(instance, session) {
	return session.token !== instance._saveToken || !isLoadCurrent(instance, session.loadToken);
}

/*取消时顺手释放本轮提交负载；新加载已启动但尚未走到 run 的 cancelSave 时，先取消旧保存并恢复交互*/
function submitAborted(instance, session) {
	if (!isSubmitAborted(instance, session)) return false;
	if (session.token === instance._saveToken && !instance._destroyed) instance.cancelSave();
	releaseSavePayload(session);
	return true;
}

/*beforeSubmit 事件监听器或 option 返回 false 时统一取消提交*/
function cancelSubmitByHook(instance, session) {
	settleSaveSession(instance, session);
	tipWithLang(instance, "tip.submitCancelled", { duration: 1500, position: 2, background: TIP_COLORS.info }, session.tipMuted);
	return false;
}

/*整理最终提交内容: ExtendSubmitData → beforeSubmit 事件 / 钩子 → upImg 解析 → Uploader.prepare。
  返回 false 表示取消提交、令牌失效或已上报错误，调用方不要再继续上传*/
function buildSubmitPayload(instance, session, outputs) {
	let finalBlobs;
	/*调用方未带载图令牌时补当前值；真实保存会话在 executeSave 创建时就已记录*/
	if (session.loadToken === undefined) session.loadToken = instance._loadToken;
	/*截图生成期间启动的新加载同样使旧提交失效，先核对再执行钩子*/
	if (submitAborted(instance, session)) return false;
	try {
		/*交给钩子的就是最终提交内容，字段与后端接收的一致*/
		session.submitData = instance.ExtendSubmitData(session.postArgs, outputs);
		/*beforeSubmit 事件先通知：监听器可直接修改提交内容，返回 false 可取消提交*/
		if (hasHookListener(instance, "beforeSubmit")) {
			const eventResult = dispatchEvent(instance, "beforeSubmit", [session.submitData, instance], isSubmitAborted, session);
			if (submitAborted(instance, session)) return false;
			if (eventResult === false) {
				return cancelSubmitByHook(instance, session);
			}
		}
		const beforeSubmit = instance.arg.beforeSubmit;
		if (isFunction(beforeSubmit)) {
			session.stage = "hook";
			const hookResult = beforeSubmit.call(instance, session.submitData, instance);
			/*钩子里重选、销毁或再次保存会取消本次提交，不再按返回值继续*/
			if (submitAborted(instance, session)) return false;
			if (hookResult === false) {
				return cancelSubmitByHook(instance, session);
			}
			/*只有普通对象才替换提交内容; Promise、数组等返回值不参与替换, 避免误用时提交空数据*/
			if (isPlainObject(hookResult)) session.submitData = hookResult;
		}
		/*钩子已正常返回，之后属于提交准备阶段，异常按 SAVE_PROCESS_ERROR 上报*/
		session.stage = "render";
		/*截图已生成就触发钩子；需要提交后端时再校验上传地址，未配置则不再继续准备和发送*/
		if (!instance.arg.localSave && !session.saveUrl) {
			settleSaveSession(instance, session);
			tipWithLang(instance, "error.upload.noUrl", { duration: 3e3 }, session.tipMuted);
			emitLangError(instance, "save", "SAVE_NO_UPLOAD_URL", "error.upload.noUrl");
			return false;
		}
		/*钩子可以替换 upImg: 单张 Blob/File, 或多张数组; 未替换时使用本次生成结果*/
		const upImg = session.submitData.upImg;
		finalBlobs = [];
		if (isArray(upImg)) {
			for (let blobIndex = 0; blobIndex < upImg.length; blobIndex++) {
				if (isBlobOrFile(upImg[blobIndex])) finalBlobs.push(upImg[blobIndex]);
			}
		} else if (isBlobOrFile(upImg)) {
			finalBlobs.push(upImg);
		}
		if (!finalBlobs.length) finalBlobs = outputBlobs(outputs);
		session.blobs = finalBlobs;
		session.resultData = Uploader.prepare(instance, session.sendArray, session.submitData, finalBlobs, instance.arg.localSave);
	} catch (e) {
		/*钩子内先重选/销毁再抛异常时按已取消处理，不再补报保存失败*/
		if (submitAborted(instance, session)) return false;
		failSaveSession(instance, session, session.stage === "hook" ? "SAVE_HOOK_ERROR" : "SAVE_PROCESS_ERROR",
			instanceT(instance, "error.crop.fatal"), e, instanceT(instance, "error.crop.fatal.ascii"));
		return false;
	}
	return true;
}

/*上传派发: 本地保存与后端上传共用同一份 session, 不再为每次保存构造回调上下文*/
function dispatchSaveUpload(instance, session, outputs) {
	if (instance.arg.localSave) {
		Uploader.saveLocal(instance, session, outputs);
		return;
	}
	Uploader.send(instance, session);
}

/*保存启动延迟两帧, 保证“正在处理”提示先绘制再执行裁剪; 帧句柄登记到 _saveRaf, 取消保存/销毁时统一撤销*/
const SAVE_START_FRAME_COUNT = 2;
function scheduleSaveStart(instance, saveToken, startSave, framesLeft) {
	instance._saveRaf = requestFrame(function() {
		instance._saveRaf = 0;
		if (saveToken !== instance._saveToken) return;
		if (framesLeft > 1) {
			scheduleSaveStart(instance, saveToken, startSave, framesLeft - 1);
			return;
		}
		startSave();
	});
}

/*执行一次保存：采样截框坐标，生成静态/GIF 输出并提交；令牌失效时静默退出*/
function executeSave(instance, saveToken, postArgs, saveUrl, tipMuted) {
	const HTML5 = instance.HTML5;
	/*等待提示期间用户可能已经点了特效，避免带着锁继续裁剪*/
	if (HTML5.lock) {
		instance.endSaving();
		tipWithLang(instance, "tip.effectBusy", { duration: 1500, position: 1, background: TIP_COLORS.wait }, tipMuted);
		emitLangError(instance, "save", "SAVE_LOCKED", "tip.effectBusy");
		return;
	}
	let sendArray;
	try {
		sendArray = instance.CoordinateData();
	} catch (error) {
		instance.endSaving();
		notifySaveError(instance, "SAVE_PROCESS_ERROR", instanceT(instance, "error.crop.fatal"), error, instanceT(instance, "error.crop.fatal.ascii"), tipMuted);
		return;
	}
	/*一次保存的共享状态：令牌、提交阶段、是否已提交 / 已结算与提交内容*/
	const session = {
		token: saveToken,
		loadToken: instance._loadToken,
		stage: "render",
		submitted: false,
		settled: false,
		tipMuted: tipMuted,
		sendArray: sendArray,
		postArgs: postArgs,
		saveUrl: saveUrl,
		submitData: null,
		resultData: null,
		blobs: null
	};
	const submit = function(outputs) {
		if (saveToken !== instance._saveToken) return;
		/*防止 GIF 编码或底层传输重复回调导致钩子、请求重复执行*/
		if (session.submitted || session.settled) return;
		outputs = outputs || [];
		session.submitted = true;
		if (!buildSubmitPayload(instance, session, outputs)) return;
		if (saveToken !== instance._saveToken) return;
		dispatchSaveUpload(instance, session, outputs);
	};
	const onFailure = function(code, message, error, tipText) {
		if (saveToken !== instance._saveToken) return;
		failSaveSession(instance, session, code, message, error, tipText);
	};
	if (instance._gifSource || instance._gifRemoteUrl) {
		tipWithLang(instance, "tip.gifBuilding", { duration: 0, position: 1, background: TIP_COLORS.wait, mark: true }, tipMuted);
		GifEngine.save(HTML5, sendArray, instance, instance.arg.saveImgDimension, submit, function(error) {
			const gifErrorText = error && error.langKey ? errorTextFor(instance, error) : instanceT(instance, "error.gif.build");
			onFailure("GIF_ENCODE_ERROR", gifErrorText, error, instanceT(instance, "error.prefix") + gifErrorText);
		}, function() {
			return saveToken === instance._saveToken && !instance._destroyed;
		});
		return;
	}
	HTML5.buildStatic(sendArray, instance, instance.arg.saveImgDimension, submit, function(error) {
		onFailure("SAVE_PROCESS_ERROR", instanceT(instance, "error.crop.fatal"), error, instanceT(instance, "error.crop.fatal.ascii"));
	});
}

/*缩放条放大镜图标: plus=true 加号放大, false 减号缩小*/
function zoomButtonIcon(plus) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<circle cx="10.5" cy="10.5" r="6"></circle>' +
		'<path d="M14.9 14.9L20 20"></path>' +
		'<path d="M8 10.5h5"></path>' +
		(plus ? '<path d="M10.5 8v5"></path>' : "") +
		'</svg>';
}

/*旋转按钮图标: left=true 向左旋转(逆时针), false 向右旋转(顺时针); 内联 SVG, 颜色由 currentColor 决定*/
function rotateButtonIcon(left) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		(left
			? '<path d="M1 4v6h6"></path><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>'
			: '<path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>') +
		'</svg>';
}

/*当前实例的插件包装节点(.shearphoto-widget); 根节点或父节点缺失时统一返回 false*/
function widgetOf(instance) {
	return (instance && instance.dom && instance.dom.root && instance.dom.root.parentNode) || false;
}

/*提示节点可能在编辑区、根节点的裁剪层，也可能直接挂在插件根节点*/
function tipNodeInDom(instance, node) {
	const arg = instance && instance.arg,
		widget = widgetOf(instance),
		clip = instance && instance._pointClip;
	if (!arg || !node || !node.parentNode) return false;
	return node.parentNode === arg.scope || node.parentNode === widget || (!!clip && node.parentNode === clip);
}

/*清空顶部提示的节点与动画引用; _pointClip 由调用方按动画/清理时机处理*/
function clearPointRefs(instance) {
	instance._pointNode = false;
	instance._pointTextNode = false;
	instance._pointHide = false;
	instance._pointSwitch = false;
	instance._pointRefresh = false;
	instance._pointHiding = false;
	instance._pointTipKey = false;
}

/*清空顶部提示定时器并复位句柄，避免关闭或销毁后旧定时器继续触发*/
function clearTipTimer(instance) {
	clearTimerRef(instance, "_tipTimer", null);
}

/*清空顶部提示节点与样式引用，关闭提示或销毁时复用*/
function clearTipRefs(instance) {
	instance._tipNode = false;
	instance._tipTextNode = false;
	instance._tipStyle = false;
}

/*移除残留的裁剪层/顶部提示节点，清空提示引用与入场/驻留定时器；重置与销毁共用*/
function clearPointOverlay(instance) {
	nextPointToken(instance);
	if (instance._pointClip) removeNode(instance._pointClip);
	else removeNode(instance._pointNode);
	clearTipTimer(instance);
	clearTipRefs(instance);
	clearPointRefs(instance);
	instance._pointClip = false;
	clearPointSwitchTimers(instance);
	const pointTimers = instance._pointTimers;
	if (!pointTimers) return;
	const keys = Object.keys(pointTimers);
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i];
		clearTimer(pointTimers[key]);
		delete pointTimers[key];
	}
}
/*提示被替换或移除时清掉旧提示的驻留/收起定时器；入场定时器保留到点，确保被替换前未执行的业务回调仍补跑一次*/
function clearPointSwitchTimers(instance) {
	const timers = instance._pointSwitchTimers;
	if (!timers) return;
	const keys = Object.keys(timers);
	for (let i = 0; i < keys.length; i++) {
		const key = keys[i];
		const timer = timers[key];
		clearTimer(timer);
		delete timers[key];
		delete instance._pointTimers[timer];
	}
}

/*取消尚未执行的响应式布局帧与特效栏同步定时器，重置与销毁共用*/
function cancelPendingLayout(instance) {
	cancelFrameRef(instance, "_responsiveRaf");
	clearTimerRef(instance, "_syncTimer", null);
	instance._responsiveFrame = null;
	instance._syncEffectsFrame = null;
}

/*提示图标: 内联 SVG, 颜色由 currentColor 决定, 线条粗细和圆角统一由 CSS 控制*/
const TIP_ICONS = {
	info: '<svg viewBox="0 0 24 24"><path d="M9 18h6"></path><path d="M10 21h4"></path><path d="M8.4 14.2a5.6 5.6 0 1 1 7.2 0c-1 .8-1.5 1.7-1.7 2.8h-3.8c-.2-1.1-.7-2-1.7-2.8z"></path></svg>',
	success: '<svg viewBox="0 0 24 24"><path d="M6.2 12.4l3.9 3.9 7.7-7.8"></path></svg>',
	wait: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"></circle><path d="M12 7.4V12l3.2 2"></path></svg>',
	error: '<svg viewBox="0 0 24 24"><path d="M7.4 7.4l9.2 9.2M16.6 7.4l-9.2 9.2"></path></svg>'
};

function setPointStyle(point, position, backgroundColor, color) {
	if (!point) return;
	point.style.color = color;
	/*背景色单独交给伪元素渲染，透明度统一由 CSS 控制*/
	point.style.backgroundColor = "transparent";
	point.style.setProperty("--shearphoto-tip-bg", backgroundColor);
	/*错误提示用 alert/assertive, 其余提示用 status/polite*/
	point.setAttribute("role", position === 0 ? "alert" : "status");
	point.setAttribute("aria-live", position === 0 ? "assertive" : "polite");
	const icon = point._spTipIcon || (point._spTipIcon = point.getElementsByTagName("i")[0]);
	if (!icon) return;
	const iconType = position === 0 ? "error" : position === 1 ? "wait" : position === 3 ? "success" : "info";
	icon.setAttribute("data-tip-icon", iconType);
	icon.setAttribute("aria-hidden", "true");
	if (icon._tipType !== iconType) {
		icon._tipType = iconType;
		icon.innerHTML = TIP_ICONS[iconType];
	}
}

/*视口尺寸：一次读取宽高，容器兜底和断点判断共用；
  取 window.innerWidth/innerHeight 与 @media 断点一致, 不用会扣掉滚动条占位的 clientWidth/clientHeight,
  否则横/竖滚动条出现时会导致断点提前触发或误判*/
function readViewportSize() {
	const root = document.documentElement;
	return [
		window.innerWidth || (root && root.clientWidth) || 0,
		window.innerHeight || (root && root.clientHeight) || 0
	];
}

/*是否处于移动端布局: forceDevice 强制设备优先; auto 时按视口宽度和断点判断;
  矮视口（手机/平板横屏）只在触屏设备上按移动端处理，避免桌面布局高度超出屏幕。
  桌面浏览器把窗口压矮时仍走 PC 布局，否则移动端预览规则会把截图区挤成窄条*/
function isMobileLayout(arg, viewportSize) {
	const mode = arg.forceDevice;
	const breakpoint = arg.mobileBreakpoint;
	let viewport;
	let viewportHeight;
	if (mode === "mobile") return true;
	if (mode === "pc") return false;
	if (arg.mobile === false) return false;
	viewportSize = viewportSize || readViewportSize();
	viewport = viewportSize[0];
	viewportHeight = viewportSize[1];
	if (!(viewport > 0)) return false;
	if (viewport <= breakpoint) return true;
	return viewportHeight > 0 && viewportHeight <= 520 && viewport <= 1024 && isCoarsePointer(window);
}

/*触屏设备判定: pointer: coarse 表示主输入设备是手指(手机 / 平板);
  桌面鼠标、触控板返回 fine, 不触发矮视口兜底。
  每次布局重新判定，不缓存：平板接鼠标、开发者工具切换设备时布局要能跟着变，
  且 matchMedia 只读媒体查询结果，不触发样式或布局计算*/
function isCoarsePointer(view) {
	try {
		return !!view && isFunction(view.matchMedia) && view.matchMedia("(pointer: coarse)").matches;
	} catch (error) {
		return false;
	}
}

/*忙碌锁：保存截图和特效处理共用；任一任务进行中同时锁住工具栏和特效栏，全部结束后恢复*/
function syncBusyLocks(instance) {
	const locked = !!(instance._saving || instance._effectBusy),
		arg = instance.arg,
		dom = instance.dom,
		shearbar = arg && arg.Shearbar || dom && dom.Shearbar,
		effects = arg && arg.Effects;
	if (instance._busyLocked === locked) return;
	instance._busyLocked = locked;
	if (isFunction(instance.setToolbarDisabled)) instance.setToolbarDisabled(locked);
	toggleClass(shearbar, "shearphoto-toolbar-locked", locked);
	toggleClass(effects, "shearphoto-effects-busy", locked);
}

/*移除截框遮罩阴影样式与缓存：遮罩关闭和完全透明共用*/
function clearCropMaskShadow(form) {
	form.style.webkitBoxShadow = form.style.boxShadow = "";
	form._spMaskSpread = null;
}

/*单图遮罩几何: 阴影直接画在截框内容区(shearphoto-smallbox)上, 位置随截框自动走;
  整句 box-shadow 由脚本写入，不依赖 CSS 变量，兼容老内核*/
function syncCropMaskGeometry(instance) {
	const arg = instance.arg,
		form = arg.form,
		style = form.style,
		dashRect = arg.DashRect;
	let roundKey;
	let scopeCache;
	let scopeW;
	let scopeH;
	let holeW;
	let holeH;
	let geom;
	let dash;
	let spread;
	/*编辑态标志由 setCropMaskActive 写入，未进入编辑态直接跳过*/
	if (!arg._spCropActive) return;
	/*布局批量中几何还会被 setinitial/SetCenter 改写：等最终落位后统一同步一次*/
	if (arg._spMaskBatch) return;
	roundKey = arg._spRound || 0;
	/*截图区宽高是配置，拉伸时本函数逐帧执行但配置不变：按原始值比对，变了才重新解析，省掉每帧的 parseFloat(String())*/
	scopeCache = arg._spScopeWH;
	if (!scopeCache || scopeCache.fromW !== arg.scopeWidth || scopeCache.fromH !== arg.scopeHeight) {
		scopeCache = arg._spScopeWH = {
			fromW: arg.scopeWidth,
			fromH: arg.scopeHeight,
			width: safeParseFloat(arg.scopeWidth) || 0,
			height: safeParseFloat(arg.scopeHeight) || 0
		};
	}
	scopeW = scopeCache.width;
	scopeH = scopeCache.height;
	if (!hasValidSize(scopeW, scopeH)) return;
	/*阴影从截框边框盒向外扩散，窗口尺寸含 cropBorder*/
	holeW = Math.max(1, instance.formAllW || 1);
	holeH = Math.max(1, instance.formAllH || 1);
	/*几何只跟截图区、截框、圆角有关：输入没变时复用上一轮结果，少一次对象分配*/
	geom = arg._spMaskGeom;
	if (!geom || geom.scopeW !== scopeW || geom.scopeH !== scopeH ||
		geom.holeW !== holeW || geom.holeH !== holeH || geom.round !== roundKey) {
		if (!geom) geom = arg._spMaskGeom = {};
		geom.scopeW = scopeW;
		geom.scopeH = scopeH;
		geom.holeW = holeW;
		geom.holeH = holeH;
		geom.round = roundKey;
		geom.dash = arg.cropBorder === 0 ? CropBox.dash(holeW, holeH, roundKey, geom.dash) : null;
		geom.spread = CropBox.maskSpread(scopeW, scopeH, holeW, holeH, roundKey);
	}
	/*虚线矩形按截框实际尺寸同步: 宽高各收 1px, 1px 描边正好压在白边框上; 自定义边框模式虚线隐藏, 不再白算*/
	if (dashRect && arg.cropBorder === 0 && geom.dash && (dashRect._spW !== geom.dash.width || dashRect._spH !== geom.dash.height || dashRect._spRound !== roundKey)) {
		dash = geom.dash;
		dashRect.setAttribute("width", dash.width);
		dashRect.setAttribute("height", dash.height);
		/*圆形截框: rect 圆角取宽高一半, 路径变成正圆/椭圆, 与白边框同形*/
		if (roundKey) {
			dashRect.setAttribute("rx", dash.rx);
			dashRect.setAttribute("ry", dash.ry);
		} else if (dashRect._spRound) {
			dashRect.removeAttribute("rx");
			dashRect.removeAttribute("ry");
		}
		dashRect._spW = dash.width;
		dashRect._spH = dash.height;
		dashRect._spRound = roundKey;
	}
	/*矩形阴影按边中点计算扩散即可盖满截图区；
	  圆形阴影的边缘是圆/椭圆，四角比边中点远，按截框在截图区内任意位置都能盖住四角取最小扩散，
	  避免设圆后截图区角落露亮，同时不做无谓放大*/
	spread = geom.spread;
	/*阴影颜色在 setCropMaskActive 启用时已解析并缓存，几何未变时不重复写样式*/
	if (form._spMaskSpread !== spread) {
		style.webkitBoxShadow = style.boxShadow = `0 0 0 ${spread}px ${arg._spMaskColor}`;
		form._spMaskSpread = spread;
	}
}

/*遮罩透明度保留三位小数，数值本身按用户填写原样输出*/
const MASK_ALPHA_SCALE = 1000;
function formatMaskRgbaColor(red, green, blue, alpha) {
	const rounded = Math.round(alpha * MASK_ALPHA_SCALE) / MASK_ALPHA_SCALE;
	return `rgba(${red},${green},${blue},${rounded})`;
}

/*解析 #rgb / #rgba / #rrggbb / #rrggbbaa 为阴影色；格式不匹配返回 false*/
function parseMaskHexColor(text, opacity) {
	const match = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
	let hex;
	if (!match) return false;
	hex = match[1];
	if (hex.length === 3 || hex.length === 4) hex = hex.replace(/./g, "$&$&");
	return formatMaskRgbaColor(
		parseInt(hex.slice(0, 2), 16),
		parseInt(hex.slice(2, 4), 16),
		parseInt(hex.slice(4, 6), 16),
		(hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1) * opacity
	);
}

/*解析颜色通道：百分比按对应上限换算，其余数值随用户填写*/
function parseMaskChannel(text, max) {
	const value = safeParseFloat(text);
	return isString(text) && text.indexOf("%") >= 0 ? value * max / 100 : value;
}

/*解析逗号分隔的 rgb() / rgba() 为阴影色，数值边界与额外内容不处理*/
function parseMaskRgbColor(text, opacity) {
	const match = /^rgba?\(([^)]+)\)$/i.exec(text);
	let values;
	if (!match) return false;
	values = match[1].split(",");
	return formatMaskRgbaColor(
		parseMaskChannel(values[0], 255),
		parseMaskChannel(values[1], 255),
		parseMaskChannel(values[2], 255),
		(values.length > 3 ? parseMaskChannel(values[3], 1) : 1) * opacity
	);
}

/*优先直接解析 #hex 与 rgb()/rgba()，解析不了返回 false 交由 canvas 兜底*/
function parseMaskDirectColor(text, opacity) {
	const color = parseMaskHexColor(text, opacity);
	return color !== false ? color : parseMaskRgbColor(text, opacity);
}

/*把配置的背景色+透明度合成为阴影颜色; 支持 #hex、rgb()/rgba(),
  其它写法（命名色等）用 canvas 归一化一次，不依赖页面节点*/
function resolveMaskColor(arg) {
	const opacity = arg.maskBgOpacity;
	let color = arg.maskBgColor;
	let context;
	let m;
	/*透明度为 0 或没有颜色时统一返回空字符串：遮罩启用/计算共用这一个判定入口*/
	if (!color || !(opacity > 0)) return "";
	m = parseMaskDirectColor(color, opacity);
	if (m !== false) return m;
	/*命名色等写法: canvas 会归一化成 #rrggbb / rgba(), 不向页面插入节点*/
	if (document.createElement) {
		context = document.createElement("canvas");
		context = context && context.getContext ? context.getContext("2d") : null;
		if (context) {
			context.fillStyle = color;
			if ((m = parseMaskDirectColor(context.fillStyle, opacity)) !== false) return m;
		}
	}
	return formatMaskRgbaColor(0, 0, 0, opacity);
}

/*取消裁剪遮罩延后启用定时器并让旧回调失效：切换遮罩与销毁共用同一清退规则*/
function cancelCropMaskTimer(instance) {
	instance._cropMaskToken++;
	clearTimerRef(instance, "_maskTimer", null);
	return instance._cropMaskToken;
}
/*截框内背景色：空字符串表示无颜色，直接写截框内容区内联背景色，编辑态切换时统一收口*/
function applyCropBgColor(form, color) {
	form.style.backgroundColor = color;
}

/*单图遮罩开关：编辑时把 box-shadow 直接加在截框内容区上；
  延后到首帧后再启用，避免部分浏览器不补画大阴影*/
function setCropMaskActive(instance, active) {
	const arg = instance && instance.arg,
		form = arg && arg.form;
	if (!form) return;
	const token = cancelCropMaskTimer(instance);
	if (active) {
		applyCropBgColor(form, arg.cropBgColor);
		/*颜色与透明度统一在 resolveMaskColor 解析并缓存一次；透明或禁用时直接清掉阴影，不进入延迟展示和几何同步*/
		if (arg._spMaskColor === undefined) arg._spMaskColor = resolveMaskColor(arg);
		if (!arg._spMaskColor) {
			arg._spCropActive = false;
			clearCropMaskShadow(form);
			return;
		}
		const create = function() {
			if (token !== instance._cropMaskToken || instance._destroyed) return;
			instance._maskTimer = null;
			arg._spCropActive = true;
			syncCropMaskGeometry(instance);
		};
		/*一次性延后到下一帧：等编辑器完成首帧绘制后再启用阴影，
		  否则部分浏览器不会补画大阴影。不是轮询定时器*/
		instance._maskTimer = setTimer(instance._maskTimer, create, 50);
	} else {
		arg._spCropActive = false;
		/*清掉内联阴影、背景色和缓存，选图界面/换图都不会残留*/
		clearCropMaskShadow(form);
		applyCropBgColor(form, "");
	}
}

/*相册布局：移动端宽度对齐截图区并由 CSS 在插件内居中显示，不跟随外层容器拉满；
  高度固定为两排照片（标题 + 两行格子 + 间距 + 内边距），多出的图片内部滚动。
  桌面端保持 CSS 居中，这里只清空内联尺寸*/
function syncAlbumLayout(instance) {
	const arg = instance && instance.arg;
	const dom = instance && instance.dom;
	const album = dom && dom.photoalbum;
	const list = dom && dom.albumList;
	const title = dom && dom.albumTitle;
	const scope = arg && arg.scope;
	const widget = widgetOf(instance);
	const li = dom && dom.albumFirstLi !== undefined ? dom.albumFirstLi : (list && list.getElementsByTagName("li")[0]);
	let listStyle;
	let scopeRect;
	let widgetRect;
	let width;
	let gap;
	let maxH;
	if (!album) return;
	setStyleIfChanged(album, "width", "");
	setStyleIfChanged(album, "left", "");
	setStyleIfChanged(album, "right", "");
	setStyleIfChanged(album, "maxHeight", "");
	setStyleIfChanged(list, "maxHeight", "");
	if (!arg || album.style.display === "none") return;
	/*移动端：相册宽度对齐截图区，位置交给 CSS left/top 50% + translate(-50%,-50%) 居中*/
	if (arg.mobileUI && scope && widget) {
		scopeRect = scope.getBoundingClientRect();
		widgetRect = widget.getBoundingClientRect();
		if (scopeRect.width > 0 && widgetRect.width > 0) {
			width = Math.min(scopeRect.width, widgetRect.width);
			setStyleIfChanged(album, "width", Math.round(width) + "px");
		}
	}
	/*高度：只露出两排照片，剩余内容滚动*/
	if (!li || !(li.offsetHeight > 0)) return;
	listStyle = computedStyleOf(list);
	gap = positiveCssNumber(listStyle && listStyle.rowGap) || positiveCssNumber(listStyle && listStyle.gap);
	maxH = Math.ceil(li.offsetHeight * 2 + gap +
		positiveCssNumber(listStyle && listStyle.paddingTop) +
		positiveCssNumber(listStyle && listStyle.paddingBottom));
	setStyleIfChanged(list, "maxHeight", maxH + "px");
	/*相册总高：标题 + 两排列表 + 上下边框*/
	setStyleIfChanged(album, "maxHeight", Math.ceil((title ? title.offsetHeight : 46) + maxH + 2) + "px");
}

/*特效处理锁：处理期间特效栏和工具栏共用忙碌锁，处理完成/失败/重置后统一释放*/
function setEffectBusy(instance, busy) {
	const HTML5 = instance.HTML5;
	HTML5.lock = !!busy;
	instance._effectBusy = !!busy;
	syncBusyLocks(instance);
}

/*特效栏配置是否启用: PC 读 isEffects; 移动端 mobileIsEffects 为 auto 时跟随 isEffects*/
function effectsEnabled(arg, mobileLayout) {
	if (!arg) return false;
	if (mobileLayout === undefined) mobileLayout = arg.mobileUI;
	return resolveMobileSwitch(mobileLayout, arg.mobileIsEffects, arg.isEffects !== false);
}

/*特效栏显示状态: 只在值变化时写 DOM, 显示时回到列表顶部*/
function syncEffectsDisplay(arg, visible) {
	const effects = arg && arg.Effects;
	if (!effects) return;
	/*极窄移动视口收起特效栏，避免编辑区被压到无法裁剪*/
	if (visible && arg.mobileUI && readViewportSize()[0] <= 280) visible = false;
	const display = visible ? "block" : "none";
	if (effects.style.display === display) return;
	effects.style.display = display;
	if (visible) effects.scrollTop = 0;
}

/*特效栏当前是否真正显示；未显示时不占用移动端宽度，避免右侧留白*/
function effectsVisible(arg, mobileLayout) {
	const effects = arg.Effects;
	const style = effectsEnabled(arg, mobileLayout) && effects && effects.ownerDocument ? computedStyleOf(effects) : null;
	return !!style && style.display !== "none";
}

/*仅在值变化时写 CSS 变量，避免 resize 期间反复触发样式计算*/
function setWidgetVar(widget, name, value) {
	if (value === null) {
		if (widget.style.getPropertyValue(name)) widget.style.removeProperty(name);
	} else if (widget.style.getPropertyValue(name) !== value) {
		widget.style.setProperty(name, value);
	}
}

/*选图区与截图区背景样式：默认 true 沿用 CSS 默认背景，其余值直接内联覆盖两个区域*/
function applyBgStyle(arg) {
	const value = arg.bgStyle === true ? "" : arg.bgStyle;
	setStyleIfChanged(arg.SelectBox, "background", value);
	setStyleIfChanged(arg.scope, "background", value);
}

/*同步移动端宽度变量: 工具条 = 特效栏 + 编辑区; 选图区宽度跟随 mobileScopeWidth。
   工具条只在特效区和截图区之间居中：右侧补上预览区占位（含它与截图区的间隔），
   预览区不参与居中，关闭时补 0*/
function syncMobileMetrics(arg, widget, visible) {
	let width;
	let selectWidth = 0;
	let previewWidth = 0;
	if (!arg || !widget) return;
	if (!arg.mobileUI) {
		setWidgetVar(widget, "--shearphoto-mobile-row-width", null);
		setWidgetVar(widget, "--shearphoto-mobile-select-width", null);
		setWidgetVar(widget, "--shearphoto-mobile-preview-offset", null);
		return;
	}
	width = (visible ? arg._spEffectsWidth : 0) + (safeParseFloat(arg.scopeWidth) || 0);
	setWidgetVar(widget, "--shearphoto-mobile-row-width", width > 0 ? Math.round(width) + "px" : null);
	previewWidth = safeParseFloat(arg._spPreviewAreaWidth) || 0;
	setWidgetVar(widget, "--shearphoto-mobile-preview-offset", previewWidth > 0 ? Math.round(previewWidth) + "px" : null);
	/*选图区复用截图区同一套宽度解析与取整规则*/
	const containerWidth = getContainerWidth(widget);
	if (containerWidth > 0) {
		selectWidth = clampScopeValue(resolveScopeValue(arg.mobileScopeWidth, containerWidth), containerWidth);
	}
	setWidgetVar(widget, "--shearphoto-mobile-select-width", selectWidth > 0 ? selectWidth + "px" : null);
}

/*当前模式下的截图区基宽: 移动端用 mobileScopeWidth, 桌面用初始化时的 _spBaseWidth*/
function responsiveBaseWidth(arg, mobileLayout) {
	return mobileLayout ? arg.mobileScopeWidth : arg._spBaseWidth;
}

/*当前模式下的截图区基高: 移动端用 mobileScopeHeight, 桌面用初始化时的 _spBaseHeight*/
function responsiveBaseHeight(arg, mobileLayout) {
	return mobileLayout ? arg.mobileScopeHeight : arg._spBaseHeight;
}

/*当前模式下初始/完成层截图区尺寸：基宽高与容器宽度规则统一收口*/
function resolveResponsiveScopeSize(arg, mobileLayout, containerWidth) {
	return resolveScopeSize(responsiveBaseWidth(arg, mobileLayout), responsiveBaseHeight(arg, mobileLayout), containerWidth, containerWidth);
}

/*编辑态判定：已载入图片且不在完成界面；只有编辑态才按外部可用宽度排版*/
function responsiveEditing(instance) {
	return !!instance.ImgWidth && !instance._completed;
}

/*按基宽类型解析响应式容器宽度：字符串宽度取稳定布局宽度；编辑态固定宽度遇内容撑开型容器取外部最大可用宽度，
  避免读到被预览撑大的容器宽度后反复回流；同时返回一次实测布局宽度供预览百分比复用。
  info 已由调用方测好时直接复用，避免同一帧内重复读布局触发强制重排*/
function resolveResponsiveContainerWidth(arg, widget, mobileLayout, baseWidth, editing, containerWidth, info) {
	let measured = info;
	if (!measured && (isString(baseWidth) || editing)) {
		measured = measureContainerLayoutWidth(arg.container, widget);
	}
	const layoutWidth = measureLayoutWidth(measured, mobileLayout);
	if (isString(baseWidth)) {
		containerWidth = layoutWidth > 0 ? layoutWidth : getContainerWidth(arg.container, measured);
	} else if (editing && measured.auto && measured.maxWidth > 0) {
		containerWidth = layoutWidthOf(measured.maxWidth, mobileLayout);
	} else if (!isNumber(containerWidth)) {
		containerWidth = getContainerWidth(arg.container, measured);
	}
	if (!(containerWidth > 0)) containerWidth = readLayoutViewportWidth();
	return { width: containerWidth, layoutWidth: layoutWidth, info: measured };
}

/*移动端按容器宽度铺满；容器若是 flex/grid 父级里唯一的自适应子项，容器自身不会随父级变宽，
  用探测把父级可用宽度写回，保证视口缩小再放大时初始界面能恢复*/
function probeMobileHostWidth(arg, widget, containerWidth) {
	const containerEl = resolveContainerElement(arg.container);
	const host = containerEl && containerEl.parentNode;
	let hostStyle;
	let hostDisplay;
	let targetContent;
	let prevWidth;
	let prevMaxWidth;
	let probedContent;
	if (!containerEl || !host || host.nodeType !== 1 || !host.children || host.children.length !== 1) return containerWidth;
	hostStyle = computedStyleOf(host);
	hostDisplay = hostStyle ? hostStyle.display : "";
	if (hostDisplay !== "flex" && hostDisplay !== "inline-flex" && hostDisplay !== "grid" && hostDisplay !== "inline-grid") {
		return containerWidth;
	}
	targetContent = getContainerWidth(host) - elementHorizontalInsets(containerEl);
	if (!(targetContent > containerWidth)) return containerWidth;
	prevWidth = widget.style.width;
	prevMaxWidth = widget.style.maxWidth;
	widget.style.width = targetContent + "px";
	widget.style.maxWidth = "none";
	probedContent = getContainerWidth(containerEl);
	widget.style.width = prevWidth;
	widget.style.maxWidth = prevMaxWidth;
	return probedContent >= targetContent - 1 ? probedContent : containerWidth;
}

/*外部容器可能由组件内容撑出宽度(如 flex:0 0 auto / inline-block / fit-content):
  从移动端切回 PC 时容器仍停在窄宽度，直接按它夹紧会把初始尺寸/编辑宽度缩住；
  按配置宽度或上次桌面外框宽度探测一次：容器能跟着撑开就采用撑开后的宽度，固定窄容器保持原宽度*/
function probeDesktopAutoWidth(instance, arg, widget, containerWidth) {
	const root = instance.dom && instance.dom.root;
	let targetOuter;
	let rootStyle;
	let widgetStyle;
	let prevRootWidth;
	let prevWidgetWidth;
	let prevWidgetMaxWidth;
	let probedWidth;
	if (!root || !widget) return containerWidth;
	targetOuter = isNumber(arg._spBaseWidth) && arg._spBaseWidth > 0 ? arg._spBaseWidth : 0;
	if (instance._spDesktopOuter > targetOuter) targetOuter = instance._spDesktopOuter;
	if (!(targetOuter > containerWidth)) return containerWidth;
	rootStyle = root.style;
	widgetStyle = widget.style;
	prevRootWidth = rootStyle.width;
	prevWidgetWidth = widgetStyle.width;
	prevWidgetMaxWidth = widgetStyle.maxWidth;
	/*移动端类名会把组件锁成 100%，探测前先临时放开，否则自适应容器撑不开*/
	rootStyle.width = targetOuter + "px";
	widgetStyle.width = targetOuter + "px";
	widgetStyle.maxWidth = "none";
	probedWidth = getContainerWidth(arg.container);
	if (probedWidth > containerWidth) containerWidth = probedWidth;
	if (probedWidth < targetOuter - 1) rootStyle.width = prevRootWidth;
	widgetStyle.width = prevWidgetWidth;
	widgetStyle.maxWidth = prevWidgetMaxWidth;
	return containerWidth;
}

/*移动端 widget 用 100% 宽度；若外部容器宽度由内容撑出，会形成百分比循环，
  这里给 widget 明确的像素宽度断开循环；切回 PC 后由 commitResponsiveLayout 恢复原样式*/
function syncMobileWidgetWidth(arg, widget, containerWidth, mobileLayout) {
	if (!widget) return;
	if (mobileLayout) {
		if (!arg._spMobileWidgetSaved) {
			arg._spMobileWidgetSaved = { width: widget.style.width, maxWidth: widget.style.maxWidth };
		}
	} else if (!arg._spMobileWidgetSaved) {
		return;
	}
	setStyleIfChanged(widget, "width", containerWidth + "px");
	setStyleIfChanged(widget, "maxWidth", "none");
}

/*移动端特效栏显隐类统一同步: applyMobile 切换布局与 finishResponsiveLayout 收尾共用, 避免两处各写一遍规则*/
function syncMobileEffectsClass(widget, visible) {
	toggleClass(widget, "shearphoto-mobile-effects", !!visible);
}

/*
 * 布局收尾：两条路径共用同一套同步动作。
 * scopeUnchanged=true 表示截图区尺寸没变（只有预览/特效栏随视口或语言变化），
 * 这时补一次工具条宽度、滑块与完成界面归属的同步。
 */
function finishResponsiveLayout(instance, effectsShown, scopeUnchanged) {
	const arg = instance.arg;
	const widget = widgetOf(instance);
	/*首次进入编辑、断点切换与尺寸未变路径都会经过这里，按最终显隐同步移动端特效栏类*/
	syncMobileEffectsClass(widget, arg.mobileUI && effectsShown);
	syncEffectsHeight(arg);
	syncMobileMetrics(arg, widget, effectsShown);
	if (scopeUnchanged) {
		syncShearbarWidth(arg, effectsShown);
		instance.refreshZoomBar();
	}
	/*完成层在两条路径都要重排：尺寸变化路径里 resizeLayout 可能因未载入图片提前返回*/
	if (instance._completed) instance.layoutComplete();
	instance.positionPoint();
	syncAlbumLayout(instance);
	instance._updateAlbumScroll && instance._updateAlbumScroll();
}

/*特效栏宽度: auto 不写固定宽度, 交给 CSS 由内容撑开; 数字/百分比写像素变量。
  状态没变就不写 DOM: auto 分支紧接着测量宽度, 避免写完再读触发强制同步布局*/
function syncEffectsWidth(arg, widget, visible) {
	if (!arg || !widget) return;
	const auto = arg.effectsWidth === "auto";
	const width = auto ? 0 : (arg._spEffectsWidth > 0 ? arg._spEffectsWidth : 0);
	const state = (visible ? "1" : "0") + "|" + (auto ? "auto" : width);
	if (arg._spEffectsWidthWidget === widget && arg._spEffectsWidthState === state) return;
	arg._spEffectsWidthWidget = widget;
	arg._spEffectsWidthState = state;
	/*特效栏关闭时截图区左侧没有相邻栏：加类名让四角统一圆角*/
	toggleClass(widget, "shearphoto-effects-off", !visible);
	/*显隐切换会改截图区圆角，实际渲染尺寸缓存同步失效*/
	if (arg._spInstance) {
		arg._spInstance._scopeRenderedW = 0;
	}
	if (auto) {
		setWidgetVar(widget, "--shearphoto-effects-width", null);
		addClass(widget, "shearphoto-effects-auto");
		return;
	}
	removeClass(widget, "shearphoto-effects-auto");
	setWidgetVar(widget, "--shearphoto-effects-width", width > 0 ? width + "px" : null);
}

/*工具条列间距：从 CSS 实时读取，读不到按 0*/
function shearbarGap(bar) {
	const style = computedStyleOf(bar);
	return style ? positiveCssNumber(style.columnGap) : 0;
}

/*工具条首行（左旋转 + 缩放条 + 右旋转）放不下时切换成三段式紧凑布局，避免右侧旋转按钮被单独挤到下一行；
   判据是量出来的按钮宽度，不按固定阈值猜：语言切换后按钮文字变长也能正确切换。移动端自带网格布局，不参与判定*/
function syncShearbarCompact(bar, width, instance) {
	const dom = instance && instance.dom;
	const widget = widgetOf(instance) || (bar && isFunction(bar.closest) ? bar.closest(".shearphoto-widget") : null);
	let left;
	let zoom;
	let right;
	if (!bar) return;
	removeClass(bar, "shearphoto-shearbar-compact");
	/*移动端工具条固定用断点网格排版, PC 紧凑类不参与, 避免两套网格叠加*/
	if (widget && hasClass(widget, "shearphoto-mobile")) return;
	if (!(width > 0)) return;
	if (dom) {
		left = dom.LeftRotate;
		zoom = dom.ZoomGroup;
		right = dom.RightRotate;
	} else {
		if (!isFunction(bar.querySelector)) return;
		left = bar.querySelector(".shearphoto-leftrotate");
		zoom = bar.querySelector(".shearphoto-zoomgroup");
		right = bar.querySelector(".shearphoto-rightrotate");
	}
	if (!left || !zoom || !right) return;
	/*先让浏览器按 flex 排一次：放得下时缩放条撑满剩余空间，三者相加正好等于工具条宽度；
	   放不下时右侧旋转已换行、缩放条独占一行，三者相加必然超过工具条宽度*/
	if (left.offsetWidth + zoom.offsetWidth + right.offsetWidth + shearbarGap(bar) * 2 > width) {
		addClass(bar, "shearphoto-shearbar-compact");
	}
}

/*截图区实际渲染宽高缓存复位：布局或断点变化后由下一次测量重算*/
function resetScopeRenderedSize(instance) {
	instance._scopeRenderedW = 0;
	instance._scopeRenderedH = 0;
}

/*截图区实际渲染尺寸与最大工作尺寸缓存统一失效，布局或图片态变化后由下一次测量/刷新重算*/
function invalidateScopeCache(instance) {
	resetScopeRenderedSize(instance);
	instance._maxLimitKey = "";
}

/*截图区与选图框尺寸同步写入：值没变不写，避免无意义的样式失效*/
function applyScopeSize(instance, width, height) {
	const arg = instance.arg;
	const scope = arg.scope;
	const selectBox = arg.SelectBox;
	const w = width + "px";
	const h = height + "px";
	arg.scopeWidth = width;
	arg.scopeHeight = height;
	setStyleSize(scope, w, h);
	setLayoutWidth(selectBox, w, arg.mobileUI);
	setStyleIfChanged(selectBox, "height", h);
}

/*工具条宽度 = 特效区宽 + 截图区宽；语言切换只改特效区宽度时也要同步，
   外层容器宽度一起更新，避免特效区和截图区因为总宽不够而换行到上下两行*/
function syncShearbarWidth(arg, effectsShown) {
	const bar = arg && arg.Shearbar;
	const instance = arg && arg._spInstance;
	const preview = instance && instance._preview;
	let scopeWidth;
	let previewShown;
	let primary;
	let root;
	let primaryWidth;
	let rootWidth;
	let effects;
	let width;
	let styleWidth;
	if (!bar) return;
	scopeWidth = safeParseFloat(arg.scopeWidth) || 0;
	/*特效区宽度直接复用本轮布局结果，不再读取 offsetWidth 触发强制同步布局*/
	effects = effectsShown ? arg._spEffectsWidth || 0 : 0;
	width = effects + scopeWidth;
	styleWidth = width + "px";
	setLayoutWidth(bar, styleWidth, arg.mobileUI);
	syncShearbarCompact(bar, width, instance);
	/*同步截图区外层宽度：有预览时 = 截图区 + 预览区 + 间距；移动端根节点仍由 CSS 100% 接管*/
	if (!arg.scope) return;
	primary = arg.scope.parentNode;
	root = primary && primary.parentNode;
	if (!primary || !root) return;
	/*预览显示时外层宽度 = 截图区 + 预览区 + 间距*/
	previewShown = previewVisible(preview);
	primaryWidth = scopeWidth + (previewShown ? preview.domWidth + PREVIEW_MARGIN : 0);
	rootWidth = primaryWidth + effects;
	styleWidth = primaryWidth + "px";
	setLayoutWidth(primary, styleWidth, arg.mobileUI);
	styleWidth = rootWidth + "px";
	setLayoutWidth(root, styleWidth, arg.mobileUI);
}

/*特效区高度始终等于截图区实际高度：值未变不写 DOM*/
function syncEffectsHeight(arg, scopeHeight) {
	const effects = arg && arg.Effects;
	if (!effects || !effects.style) return;
	const height = scopeHeight === undefined ? arg.scopeHeight : scopeHeight;
	const total = safeParseFloat(height);
	if (!isFiniteNumber(total) || total <= 0) return;
	const value = Math.round(total) + "px";
	setStyleIfChanged(effects, "height", value);
}

/*特效区最大宽度：挂载容器宽度的 20%，超出部分由 CSS 省略号截断*/
function effectsMaxWidth(containerWidth) {
	return Math.max(0, Math.round((safeParseFloat(containerWidth) || 0) * 0.2));
}

/*特效栏宽度收口：数字 / 百分比 / auto 量到的宽度都按容器宽度的 20% 截断；
   统一向上取整为整像素，与 CSS 变量写入值一致，避免小数宽度导致布局少算*/
function clampEffectsWidth(width, containerWidth) {
	const max = effectsMaxWidth(containerWidth);
	width = Math.max(0, Math.ceil(width));
	return max > 0 && width > max ? max : width;
}

/*特效栏实际外框宽度: getBoundingClientRect 保留滚动条的小数像素, 向上取整,
   避免 auto 宽度下根节点少算 1px 导致特效栏与截图区浮动换行*/
function effectsOuterWidth(effects) {
	if (!effects || !isFunction(effects.getBoundingClientRect)) return 0;
	return Math.ceil(effects.getBoundingClientRect().width);
}

/*读取 auto 模式下的实际占用宽度; 隐藏时返回 0, 不占布局宽度*/
function measureEffectsWidth(arg, effectsShown) {
	const effects = arg && arg.Effects;
	return effectsShown ? effectsOuterWidth(effects) : 0;
}

/*读取元素左右外边距之和(px): 间隔由 CSS 决定, 动态读取, 不写死像素; 读不到按 0*/
function elementGaps(element) {
	const style = computedStyleOf(element);
	if (!style) return 0;
	return positiveCssNumber(style.marginLeft) + positiveCssNumber(style.marginRight);
}

/*特效区、截图区、预览区之间的实际间隔: 两侧栏都关闭时没有间隔可算, 直接返回 0;
   返回总量和预览区自己的间隔，工具条占位直接复用，避免同一轮重复读样式*/
function pluginGaps(arg, previewDom, effectsShown, previewShown) {
	const gaps = { total: 0, preview: 0 };
	if (!effectsShown && !previewShown) return gaps;
	gaps.total += elementGaps(arg && arg.scope);
	if (effectsShown) gaps.total += elementGaps(arg.Effects);
	if (previewShown) {
		gaps.preview = elementGaps(previewDom);
		gaps.total += gaps.preview;
	}
	return gaps;
}

/*宽度/其它横向尺寸共用: 数字为像素, 百分比与 auto 都以挂载容器宽度为基准(auto 等价 100%)*/
function resolveScopeValue(value, containerWidth) {
	if (value === "auto") return containerWidth;
	return isString(value) ? containerWidth * safeParseFloat(value) / 100 : safeParseFloat(value);
}

/*截图区高度规则(heightSetting 即 sh, widthSetting 即 sw, scopeWidth 为当前截图区实际宽度):
   1. sh 为百分比 / auto: 直接取当前截图区实际宽度的百分比(auto 等价 100%);
   2. sh 与 sw 都是固定数值：按 sh / sw 的比例随当前截框宽度换算（等同把 sh 变回百分比）；
   3. sh 为固定数值、sw 为百分比 / auto: 高度直接取 sh 的参数值, 不做任何限制*/
function resolveScopeHeightValue(heightSetting, widthSetting, scopeWidth) {
	if (isNumber(heightSetting)) {
		if (isNumber(widthSetting)) return Math.max(1, Math.round(scopeWidth * heightSetting / widthSetting));
		return heightSetting;
	}
	if (heightSetting === "auto") return Math.max(1, Math.round(scopeWidth));
	return Math.max(1, Math.round(scopeWidth * safeParseFloat(heightSetting) / 100));
}

/*宽度收进有效范围：向下取整后不超过最大承载值；算不出正数时保底最小可操作宽度*/
function clampScopeValue(value, maxSize) {
	const size = Math.floor(Math.min(value, maxSize));
	return size > 0 ? size : MIN_SCOPE_WIDTH;
}

/*按已算好的目标宽度收出截框宽高: 宽度收进 maxWidth, 高度按 sh / sw 规则参照最终宽度解析*/
function resolveScopeSizeFromWidth(widthSetting, heightSetting, wantWidth, maxWidth) {
	const width = clampScopeValue(wantWidth, maxWidth);
	return { width: width, height: resolveScopeHeightValue(heightSetting, widthSetting, width) };
}

/*解析截框宽高: 宽度参照容器宽度并收进 maxWidth, 高度再按 sh / sw 规则参照最终截框宽度解析*/
function resolveScopeSize(widthSetting, heightSetting, containerWidth, maxWidth) {
	return resolveScopeSizeFromWidth(widthSetting, heightSetting, resolveScopeValue(widthSetting, containerWidth), maxWidth);
}

/*
 * 完成界面单张图的目标显示尺寸：长边对齐自己那一档的上限，短边按原图比例跟着缩。
 * 长宽比保持不变，图片不会变形；宽高都不会超过上限。
 * 这里只按上限算目标尺寸，不做缩放：超出显示尺度时由整组统一压缩，
 * 各档之间的大小关系必须整体保留（逐档单独压缩会把 2500 与 1200 都压成同一尺寸，比例感就没了）。
 */
/*宽高都为正数才算有效尺寸：完成目标尺寸、排版与加载后重排共用同一判断*/
function hasValidSize(w, h) {
	return w > 0 && h > 0;
}

/*有效档位长边上限：给了正数上限用上限，不限档用原图长边*/
function tierLongLimit(limit, w, h) {
	return limit > 0 ? limit : Math.max(w, h);
}

function completeImageTargetSize(size, limit) {
	const w = size.w;
	const h = size.h;
	let ratio;
	let short;
	/*尺寸未知（后端没给也没加载完）：先不写尺寸，等加载完再排*/
	if (!hasValidSize(w, h)) return { w: 0, h: 0 };
	/*长边：优先用这一档的上限；不限档用原图长边*/
	const long = tierLongLimit(limit, w, h);
	/*短边按原图比例跟着缩，长宽比不变；短边一定不超上限*/
	ratio = w >= h ? h / w : w / h;
	short = Math.max(1, Math.round(long * ratio));
	return w >= h ? { w: long, h: short } : { w: short, h: long };
}

/*完成页图片按同一系数缩放：宽高四舍五入且至少 1px*/
function scaleCompleteItem(item, scale) {
	return {
		w: Math.max(1, Math.round(item.w * scale)),
		h: Math.max(1, Math.round(item.h * scale))
	};
}

/*
 * 完成界面单轮排布：按缩放系数把图从左到右贪心换行（与 CSS 的 flex-wrap 一致）。
 * 返回每张显示宽高、总内容宽高。
 */
function completeImageRows(sizes, scale, areaW, gap) {
	const items = [];
	let rowW = 0;
	let rowH = 0;
	let totalH = 0;
	let maxW = 0;
	let i;
	let item;
	let w;
	let h;
	for (i = 0; i < sizes.length; i++) {
		item = scaleCompleteItem(sizes[i], scale);
		w = item.w;
		h = item.h;
		if (rowW > 0 && rowW + gap + w > areaW) {
			totalH += rowH + gap;
			if (rowW > maxW) maxW = rowW;
			rowW = 0;
			rowH = 0;
		}
		rowW += (rowW > 0 ? gap : 0) + w;
		if (h > rowH) rowH = h;
		items.push(item);
	}
	totalH += rowH;
	if (rowW > maxW) maxW = rowW;
	return { items: items, w: maxW, h: totalH };
}

/*
 * 完成界面最小显示尺寸：宽或高小于下限时抬到下限，两边一起抬（保持长宽比不变）。
 * 只抬小的档位：上限大的图本来就够大，不受影响。
 */
function raiseCompleteImageMinSize(items, minSize) {
	let short;
	let scale;
	let i;
	for (i = 0; i < items.length; i++) {
		short = Math.min(items[i].w, items[i].h);
		if (short <= 0) continue;
		if (short >= minSize) continue;
		/*短边太小：按比例整体放大到短边达标，长宽比保持不变*/
		scale = minSize / short;
		items[i] = scaleCompleteItem(items[i], scale);
	}
}

/*
 * 完成界面档位保序：按上限从大到小排（上限相同则保持同尺寸），
 * 显示尺寸必须严格递减——用户乱设上限时(如 25000 与 100), 整组压缩后两档可能压成同一像素,
 * 这里把小的档位按比例拉开，保证用户肉眼能看出这几张图的大小关系。
 */
function keepCompleteImageOrder(items, limits, sizes, minSize) {
	const order = [];
	const rank = [];
	let p;
	let c;
	let lp;
	let lc;
	let pLong;
	let cLong;
	let nl;
	let factor;
	let i;
	for (i = 0; i < items.length; i++) {
		order.push(i);
		rank[i] = tierLongLimit(limits[i], sizes[i].w, sizes[i].h);
	}
	order.sort(function(a, b) {
		return rank[b] - rank[a];
	});
	for (i = 1; i < order.length; i++) {
		p = order[i - 1];
		c = order[i];
		lp = rank[p];
		lc = rank[c];
		/*上限相同：这两档本来就该一样大，不强行区分*/
		if (lc >= lp) continue;
		pLong = Math.max(items[p].w, items[p].h);
		cLong = Math.max(items[c].w, items[c].h);
		/*下限优先：拉开后不能低于最小显示尺寸，否则保持原样（宁可两档一样大也要看得见）*/
		nl = pLong - 1;
		if (cLong >= pLong && nl >= minSize) {
			/*小的那档压到大的那档之下: 长边至少差 1px, 短边按比例跟着缩*/
			factor = nl / cLong;
			items[c] = scaleCompleteItem(items[c], factor);
		}
	}
}

/*
 * 完成界面整组缩放: 所有图共用一个缩放系数, 二分求「排得下」的最大系数(上限 1, 不放大)。
 * 宽是硬约束：单张图超过可用宽就按可用宽缩；总高超可用高时整体缩小，图多时按可用宽换行。
 * 缩到极小仍排不下时按可用宽硬缩，超高部分由列表纵向滚动承接。
 */
function fitCompleteImages(sizes, areaW, areaH, gap) {
	const fits = function(rows) {
		return rows.w <= areaW && rows.h <= areaH;
	};
	let lo = 0;
	let hi = 1;
	let mid;
	let rows;
	let best = 0;
	let bestRows = false;
	let maxW = 0;
	let i;
	if (!sizes.length || !(areaW > 0)) return { scale: 1, items: [], h: 0, scroll: false };
	rows = completeImageRows(sizes, 1, areaW, gap);
	if (fits(rows)) return { scale: 1, items: rows.items, h: rows.h, scroll: false };
	/*二分时留住最后一次成功的那轮排布，收尾不再重算一遍*/
	for (i = 0; i < 12; i++) {
		mid = (lo + hi) / 2;
		rows = completeImageRows(sizes, mid, areaW, gap);
		if (fits(rows)) {
			best = mid;
			bestRows = rows;
			lo = mid;
		} else {
			hi = mid;
		}
	}
	if (!bestRows) {
		/*缩到接近 0 也放不下：按可用宽硬约束缩，宁可纵向溢出也不让横向越界*/
		for (i = 0; i < sizes.length; i++) {
			if (sizes[i].w > maxW) maxW = sizes[i].w;
		}
		best = maxW > 0 ? areaW / maxW : 0;
		bestRows = completeImageRows(sizes, best, areaW, gap);
	}
	return { scale: best, items: bestRows.items, h: bestRows.h, scroll: bestRows.h > areaH };
}

/*完成界面单张图的原始尺寸：优先用后端返回的 ImgWidth / ImgHeight*/
function completeImageSize(item) {
	return {
		w: positiveNumberOr(item && item.ImgWidth, 0),
		h: positiveNumberOr(item && item.ImgHeight, 0)
	};
}

/*后端没给尺寸时，等图片加载完补上自然尺寸再重排一次*/
function bindCompleteImageSize(instance, node, entry) {
	on(node, "load", function() {
		const size = imagePixelSize(node);
		if (!(size[0] > 0) || !(size[1] > 0)) return;
		entry.w = size[0];
		entry.h = size[1];
		if (instance._completed) layoutCompleteImages(instance);
	}, { once: true });
}

/*完成层高度跟随截图区：值没变不写，避免无意义样式失效*/
function syncCompleteHeight(instance) {
	const arg = instance.arg;
	const complete = instance._completeNode;
	if (!arg || !complete) return;
	const height = arg.scopeHeight + "px";
	setStyleIfChanged(complete, "height", height);
	setStyleIfChanged(complete, "minHeight", height);
}

/*
 * 完成界面图片排版：
 * 1) 每张图按 saveImgDimension 里自己那一档的上限定目标尺寸（长边对齐上限，短边按比例，比例不变）；
 * 2) 目标长边再压进「显示尺度」内: 上限设得离谱时(如 25000)不至于把界面撑破,
 *    但各档之间的大小关系仍然保留，用户能看出这几张图是不同尺寸的；
 * 3) 整组图共用一个缩放系数，二分求「排得下」的最大系数：宽是硬约束，
 *    高度超出就整体缩小，图多时按可用宽换行排布；
 * 4) 排完仍超高则由列表纵向滚动承接，界面不会走位。
 */
function layoutCompleteImages(instance) {
	const arg = instance.arg;
	const complete = instance._completeNode;
	const list = instance._completeList;
	const card = instance._completeCard;
	const sizes = instance._completeSizes;
	const imgs = instance._completeImgs;
	let completeW;
	let completeH;
	let compact;
	let cardH;
	let cardW;
	let reserve;
	let listW;
	let listH;
	let areaW;
	let areaH;
	let cardLeft;
	let cardTop;
	let prev;
	let same;
	let style;
	let limit;
	let items;
	let fit;
	let maxLong;
	let factor;
	let long;
	let limitsKey;
	let cardLeftPx;
	let cardTopPx;
	let i;
	if (!arg || !complete || !list || !card || !imgs || !isArray(sizes) || !sizes.length) return;
	const limits = arg.saveImgDimension;
	const lang = instance._lang || currentLang;
	completeW = complete.clientWidth;
	completeH = complete.clientHeight;
	if (!(completeW > 0) || !(completeH > 0)) return;
	/*矮容器换成紧凑卡片：卡片内边距与按钮高度收紧，给图片区多留一些高度*/
	compact = completeH < COMPLETE_COMPACT_H;
	if (compact !== !!instance._completeCompact) {
		instance._completeCompact = compact;
		toggleClass(complete, "shearphoto-complete-compact", compact);
	}
	/*卡片尺寸随宽度、语言、紧凑样式变化：三者都没变就复用上一次测量值*/
	if (instance._completeCardW !== completeW || instance._completeCardLang !== lang || instance._completeCardCompact !== compact) {
		instance._completeCardW = completeW;
		instance._completeCardLang = lang;
		instance._completeCardCompact = compact;
		instance._completeCardH = card.offsetHeight || 0;
		instance._completeCardWidth = card.offsetWidth || 0;
	}
	cardH = instance._completeCardH || 0;
	cardW = instance._completeCardWidth || Math.min(280, Math.max(0, completeW - COMPLETE_CARD_RIGHT));
	/*卡片底距 + 与图片区间距预留给卡片，图片不会压到卡片。
	  卡片是操作入口必须完整可见，所以这块空间先给卡片；
	  剩下的高度才给图片区，面板太矮时图片区变窄并纵向滚动，而不是把卡片挤掉*/
	reserve = Math.min(cardH + COMPLETE_CARD_BOTTOM + COMPLETE_CARD_GAP, Math.max(0, completeH - COMPLETE_TOP));
	/*列表内边距留给图片外发光：可用区要扣掉这圈阴影，图片才不会被压住或裁掉。
	  面板比卡片还矮时图片区让位为 0: 卡片放不下属于面板本身过矮,
	  但图片区留 1px 仍会被卡片压住，所以这里不给图片留位置*/
	listW = Math.max(1, completeW - COMPLETE_INSET * 2);
	listH = completeH - COMPLETE_TOP - reserve > 0 ? completeH - COMPLETE_TOP - reserve : 0;
	areaW = Math.max(1, listW - COMPLETE_SHADOW * 2);
	/*图片区高度为 0(面板比卡片还矮)时可用高也给 0, 缩放系数按最小值处理, 图片不占位置*/
	areaH = listH > COMPLETE_SHADOW * 2 ? listH - COMPLETE_SHADOW * 2 : 0;
	/*每张图按自己那档上限定目标尺寸：长边对齐上限，短边按比例；宽高都不超上限，长宽比不变*/
	items = [];
	for (i = 0; i < sizes.length; i++) {
		limit = i < limits.length ? limits[i] : 0;
		items.push(completeImageTargetSize(sizes[i], limit));
	}
	/*目标长边超出显示尺度时整组统一压缩：所有档位乘同一个系数，档位之间的大小关系因此保留。
	  逐档单独压缩会把 2500 与 1200 都压成同一尺寸，比例感全丢*/
	maxLong = 0;
	for (i = 0; i < items.length; i++) {
		long = Math.max(items[i].w, items[i].h);
		if (long > maxLong) maxLong = long;
	}
	if (maxLong > COMPLETE_MAX_SIZE) {
		factor = COMPLETE_MAX_SIZE / maxLong;
		for (i = 0; i < items.length; i++) {
			items[i] = scaleCompleteItem(items[i], factor);
		}
	}
	/*整组共用一个缩放系数：二分求排得下的最大系数，档位间的大小关系按同一比例缩放*/
	fit = fitCompleteImages(items, areaW, areaH, COMPLETE_GAP);
	items = fit.items;
	/*最小显示尺寸：太小的图宽高抬到下限，太小时不再顾及比例感，保证每张都看得见*/
	raiseCompleteImageMinSize(items, COMPLETE_MIN_SIZE);
	/*档位保序：整组压缩后大小档可能压成同一像素，按上限顺序把小的档位拉开*/
	keepCompleteImageOrder(items, limits, sizes, COMPLETE_MIN_SIZE);
	/*签名一样就不写 DOM: 视口拖动时每帧都会走到这里*/
	prev = instance._completeKey;
	limitsKey = limits.join(",");
	same = !!prev && prev.w === completeW && prev.h === completeH && prev.cardH === cardH &&
		prev.cardW === cardW && prev.areaW === areaW && prev.areaH === areaH &&
		prev.limits === limitsKey && prev.items.length === items.length;
	if (same) {
		for (i = 0; i < items.length; i++) {
			if (prev.items[i][0] !== items[i].w || prev.items[i][1] !== items[i].h) {
				same = false;
				break;
			}
		}
	}
	if (same) return;
	instance._completeKey = { w: completeW, h: completeH, cardH: cardH, cardW: cardW, areaW: areaW, areaH: areaH, limits: limitsKey, items: items.map(function(item) { return [item.w, item.h]; }) };
	for (i = 0; i < imgs.length; i++) {
		/*尺寸还没拿到（后端没给且未加载完）：先不写尺寸，等加载完再排*/
		if (!hasValidSize(items[i].w, items[i].h)) continue;
		setStyleSize(imgs[i], items[i].w + "px", items[i].h + "px");
	}
	setStyleSize(list, listW + "px", listH + "px");
	/*排完仍放不下：纵向由列表滚动承接，横向永不滚动（宽度已由缩放系数保证不越界）*/
	style = list.style;
	style.overflowY = fit.scroll ? "auto" : "hidden";
	style.overflowX = "hidden";
	/*完成卡片贴在图片内容底边的右侧：以图片实际内容高度定位，不以完成层底边为准。
	  图片区高度是为卡片预留的（含图片没占满的余量），按它定位卡片会飘在图片下面很远，
	  看着像贴着完成层底部；按实际内容底边定位，卡片紧跟图片排布。
	  内容比图片区还高（纵向滚动）时用图片区底边，卡片仍在区外不压图*/
	cardTop = COMPLETE_TOP + (fit.h > areaH ? listH : fit.h) + COMPLETE_CARD_GAP;
	if (cardTop + cardH > completeH - COMPLETE_INSET) {
		/*面板装不下：卡片上移到图片区底边之上仍不压图的位置*/
		cardTop = Math.max(COMPLETE_TOP, completeH - cardH - COMPLETE_INSET);
	}
	/*右侧按 COMPLETE_CARD_RIGHT 留白，与图片区的内缩边距分开：
	  面板太窄时卡片贴右边缘也不越界*/
	cardLeft = Math.max(0, completeW - COMPLETE_CARD_RIGHT - cardW);
	cardLeftPx = Math.round(cardLeft) + "px";
	cardTopPx = Math.round(cardTop) + "px";
	setStyleIfChanged(card, "left", cardLeftPx);
	setStyleIfChanged(card, "top", cardTopPx);
	setStyleIfChanged(card, "right", "auto");
	setStyleIfChanged(card, "bottom", "auto");
}

/*移动端显式 true/false 优先; auto / null / 未设置回退全局值, 其它非法值不能误判为开启*/
function resolveMobileSwitch(mobile, mobileValue, globalValue) {
	if (mobile && mobileValue != null && mobileValue !== "auto") return mobileValue === true;
	return globalValue;
}

/*入口按钮配置：兼容 true/false、纯文案字符串和 { show, text }，统一返回 { show, text }。
  文案与显隐放在同一个参数里，不另外新增一堆文字参数*/
function normalizeEntryConfig(value, defaultText) {
	const config = { show: true, text: defaultText };
	if (isString(value)) {
		config.text = value;
	} else if (isObject(value)) {
		config.show = value.show !== false;
		if (isString(value.text)) config.text = value.text;
	} else {
		config.show = value !== false;
	}
	return config;
}

/*入口显隐/文案配置落地: selectImage 与 camera 共用同一套字段与默认标记*/
function assignEntryConfig(arg, showKey, textKey, flagKey, value, defaultText) {
	const config = normalizeEntryConfig(value, defaultText);
	arg[showKey] = config.show;
	arg[textKey] = config.text;
	arg[flagKey] = config.text === defaultText;
}

/*相册配置：数组直接作为图片列表；也支持 { list, text, title, show }
  把弹窗标题、按钮文案、显隐和相册数据都放在 album 一个参数里*/
function normalizeAlbumConfig(value, defaultText, defaultTitle, defaultShow) {
	const config = { show: defaultShow !== false, text: defaultText, title: defaultTitle, list: [] };
	if (isArray(value)) {
		config.list = value;
	} else if (isObject(value)) {
		if (value.show !== undefined) config.show = value.show !== false;
		if (isString(value.text)) config.text = value.text;
		if (isString(value.title)) config.title = value.title;
		if (isArray(value.list)) config.list = value.list;
	}
	return config;
}

/*相册列表转 li 结构；同时把点击时要用的原始配置按顺序收进 albumItems*/
function buildAlbumMarkup(album, albumItems) {
	let html = "",
		i, item, src, url;
	for (i = 0; i < album.length; i++) {
		item = album[i];
		if (!item) continue;
		/*src / url 原样使用：只去首尾空白，不拼任何前缀*/
		src = albumAddress(item, "src");
		url = albumAddress(item, "url") || src;
		if (!src) continue;
		html += '<li><img data-src="' + escapeAttribute(src) + '" serveUrl="' + escapeAttribute(url) + '" loading="lazy" decoding="async" alt="" /></li>';
		/*记下原始配置: url 是函数 / thenable 时, 点击再按需解析出真图地址*/
		albumItems.push(item);
	}
	return html;
}

/*相册项点击: 字符串直接载入; url 是函数 / thenable 时按需解析后再载入*/
function bindAlbumItem(this_, li, item) {
	const target = item && item.url;
	const imgNode = li.getElementsByTagName ? li.getElementsByTagName("img")[0] : null;
	on(li, "click", function() {
		let serveUrl, pending;
		hideAlbum(this_);
		/*url 是函数 / thenable: 用到哪张才去取哪张的地址, 解析完成再载入*/
		if (isFunction(target) || getThen(target)) {
			const albumToken = this_._loadToken;
			/*只拦截同一轮加载内的重复点击；换图后的旧请求即使仍挂起也不影响重新选择*/
			if (li._spAlbumBusy && li._spAlbumToken === albumToken) return;
			li._spAlbumBusy = true;
			li._spAlbumToken = albumToken;
			/*相册动态地址解析期间被销毁或被新加载/再次选择取代后，旧结果与旧失败都不再触发*/
			let settled = false;
			const finish = function(ok, url) {
				if (settled) return;
				settled = true;
				if (li._spAlbumToken === albumToken) {
					li._spAlbumBusy = false;
					li._spAlbumToken = -1;
				}
				if (lifecycleAborted(this_, albumToken)) return;
				if (!ok || !isString(url) || url === "") {
					tipWithLang(this_, "error.album.load", { duration: 2000 });
					emitLangError(this_, "load", "ALBUM_LOAD_FAILED", "error.album.load", "");
					return;
				}
				callUiApi(this_, this_.run, url);
			};
			tipWithLang(this_, "tip.albumLoading", { duration: 2000, position: 1, background: TIP_COLORS.wait, mark: true });
			try {
				pending = isFunction(target) ? target() : target;
				const then = getThen(pending);
				if (then) then.call(pending, function(url) {
					finish(true, url);
				}, function() {
					finish(false);
				});
				else finish(true, pending);
			} catch (error) {
				finish(false);
			}
			return;
		}
		serveUrl = imgNode.getAttribute("serveUrl");
		/*base64 相册图由 run 统一转 Blob; 源格式由 run 解析, 不在加载前预设 ImagesType*/
		callUiApi(this_, this_.run, serveUrl);
	});
}

/*把相册项按顺序绑到对应的 li; 初始化与运行时导入共用*/
function bindAlbumItems(this_) {
	const lis = this_.dom.albumList.getElementsByTagName("li");
	const items = this_.arg.album;
	let i;
	this_.dom.albumFirstLi = lis[0] || null;
	this_.dom.albumImages = this_.dom.albumList.getElementsByTagName("img");
	for (i = 0; i < lis.length; i++) bindAlbumItem(this_, lis[i], items[i]);
}

/*相册缩略图懒加载：打开相册或运行时导入后，把 data-src 赋给 src*/
function loadAlbumThumbs(instance) {
	const imgs = instance.dom.albumImages || instance.dom.photoalbum.getElementsByTagName("img");
	let i;
	let src;
	for (i = 0; i < imgs.length; i++) {
		if (imgs[i].getAttribute("src")) continue;
		src = imgs[i].getAttribute("data-src");
		if (src) imgs[i].src = src;
	}
}

/*关闭相册弹窗：外部导入、拍照、重置与相册自身点击统一收口*/
function hideAlbum(instance) {
	const dom = instance && instance.dom;
	const album = dom && dom.photoalbum;
	if (!album || album.style.display === "none") return;
	album.style.display = "none";
}

/*新图进入加载前统一收口：关闭相册弹层并释放残留摄像头，避免旧弹层/媒体流跨图残留*/
function prepareSourceImport(instance) {
	hideAlbum(instance);
	instance.releaseMemory({ camera: true });
}

/*相册打开中：补缩略图并重算布局与滚动条；关闭状态直接跳过*/
function refreshAlbumView(instance) {
	if (instance.dom.photoalbum.style.display === "none") return;
	loadAlbumThumbs(instance);
	syncAlbumLayout(instance);
	instance._updateAlbumScroll();
}

/*相册为空或显式关闭时隐藏入口，并按剩余入口重算面板高度*/
function syncAlbumEntry(instance) {
	const arg = instance.arg;
	const dom = instance.dom;
	const selectBox = dom.SelectBox;
	const entries = dom.selectEntries || selectBox.querySelectorAll(".shearphoto-selectimage,.shearphoto-photoloading,.shearphoto-camerasimage");
	const albumEnabled = !!(arg.album.length && arg.albumShow);
	let count = 0;
	let i;
	let k;
	setStyleIfChanged(dom.PhotoLoading, "display", albumEnabled ? "" : "none");
	if (!albumEnabled) hideAlbum(instance);
	for (i = 0; i < entries.length; i++) {
		if (entries[i].style.display !== "none") count++;
	}
	for (k = 0; k <= entries.length; k++) removeClass(selectBox, `shearphoto-select-count-${k}`);
	addClass(selectBox, `shearphoto-select-count-${count}`);
	arg._hasSourceEntry = count > 0;
	setStyleIfChanged(selectBox, "display", count ? "" : "none");
}

/*当前断点是否允许拉伸截框: 移动端优先 mobileIsStretchCrop, "auto" 时跟随 isStretchCrop*/
function resolveStretchCrop(arg) {
	return resolveMobileSwitch(arg.mobileUI, arg.mobileIsStretchCrop, arg.isStretchCrop !== false);
}

/*当前断点是否需要生成 8 个拉伸手柄：放大镜模式始终不需要，其余按当前生效的拉伸开关判断*/
function hasStretchHandles(arg) {
	if (arg.mode === "magnifier") return false;
	return resolveStretchCrop(arg);
}

/*按当前断点同步预览容器的圆形类名，跨断点时预览形状跟着切换*/
function syncPreviewRoundState(instance) {
	syncPreviewRoundClass(instance._preview.dom, "shearphoto-preview", instance.arg);
}

/*按当前断点同步截框类名与遮罩：crop-round 控制圆/椭圆截框并缓存给遮罩热路径*/
function syncCropBoxState(instance) {
	const arg = instance.arg,
		box = arg.form.parentNode,
		round = CropBox.round(arg);
	arg._spRound = round ? 1 : 0;
	toggleClass(box, "shearphoto-crop-round", round);
	syncCropMaskGeometry(instance);
}

/*仅当前断点需要拉伸时创建 8 个手柄并绑定拉伸事件，不需要时彻底移除节点与事件*/
function syncStretchHandles(instance) {
	const arg = instance.arg;
	const want = hasStretchHandles(arg);
	if (instance._hasStretchHandles === want) return;
	const to = arg.to;
	if (want) {
		const box = arg.form.parentNode;
		const temp = document.createElement("div");
		temp.innerHTML = buildStretchHandlesHTML(instance.idPrefix);
		const keys = RESIZE_HANDLE_KEYS;
		/*children 是活集合，appendChild 移出节点后会左移，先拷贝成静态数组再按顺序映射*/
		const children = Array.from(temp.children);
		const fragment = document.createDocumentFragment();
		for (let i = 0; i < keys.length; i++) {
			const node = children[i];
			to[keys[i]] = node;
			fragment.appendChild(node);
		}
		box.appendChild(fragment);
		instance._hasStretchHandles = true;
		applyCropHandleSize(arg);
		instance.et();
		return;
	}
	const handlers = instance.DivDownEVe;
	if (instance.DomMoveEve || instance.DomUpEve) finishDrag(instance);
	for (const key of Object.keys(to)) {
		const node = to[key];
		if (handlers[key]) instance.delEvent(node, { mousedown: handlers[key], touchstart: handlers[key] });
		removeNode(node);
		delete to[key];
	}
	instance.DivDownEVe = {};
	const boxStyle = arg.form.parentNode.style;
	for (let i = 0; i < CROP_HANDLE_STYLE_VARS.length; i++) boxStyle.removeProperty(CROP_HANDLE_STYLE_VARS[i]);
	instance._hasStretchHandles = false;
}

/*只给比例、不给宽高时推导截框尺寸：沿用给定宽度，高度按比例换算；
  先夹进编辑区，再保证不小于最小边，最后再夹一次（放大会重新越界）*/
function fitRatioCropSize(ratio, width, boxW, boxH, minSide) {
	let w = width > 0 ? width : DEFAULT_CROP_WIDTH;
	let h = Math.round(w / ratio);
	if (h > boxH) {
		h = boxH;
		w = Math.round(h * ratio);
	}
	if (w > boxW) {
		w = boxW;
		h = Math.round(w / ratio);
	}
	if (w < minSide) {
		w = minSide;
		h = Math.round(w / ratio);
	}
	if (h < minSide) {
		h = minSide;
		w = Math.round(h * ratio);
	}
	if (w > boxW) {
		w = boxW;
		h = Math.round(w / ratio);
	}
	if (h > boxH) {
		h = boxH;
		w = Math.round(h * ratio);
	}
	return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
}

/*把截框尺寸限制在图片和编辑区内，并尽量保持当前比例*/
function clampCropSize(w, h, boxW, boxH, imgW, imgH, ratio, min) {
	let maxW, maxH;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	maxW = Math.min(boxW, imgW);
	maxH = Math.min(boxH, imgH);
	w = Math.max(1, safeParseFloat(w) || 1);
	h = Math.max(1, safeParseFloat(h) || 1);
	ratio = safeParseFloat(ratio) || 0;
	if (w > maxW) {
		w = maxW;
		h = ratio > 0 ? w / ratio : Math.min(h, maxH);
	}
	if (h > maxH) {
		h = maxH;
		w = ratio > 0 ? h * ratio : Math.min(w, maxW);
	}
	if (w < min) {
		w = Math.min(min, maxW);
		h = ratio > 0 ? w / ratio : Math.max(h, Math.min(min, maxH));
	}
	if (h < min) {
		h = Math.min(min, maxH);
		w = ratio > 0 ? h * ratio : Math.max(w, Math.min(min, maxW));
	}
	w = Math.max(1, Math.round(w));
	h = Math.max(1, Math.round(h));
	/*四舍五入后再次限制，避免超出图片或编辑区*/
	if (w > maxW) {
		w = Math.max(1, Math.floor(maxW));
		h = ratio > 0 ? Math.max(1, Math.round(w / ratio)) : Math.min(h, Math.floor(maxH));
	}
	if (h > maxH) {
		h = Math.max(1, Math.floor(maxH));
		w = ratio > 0 ? Math.max(1, Math.round(h * ratio)) : Math.min(w, Math.floor(maxW));
	}
	return [w, h];
}

/*proportional 预设换算成像素尺寸后，再夹进编辑区与图片范围内*/
function resolvePresetCropSize(proportional, scopeWidth, boxW, boxH, imgW, imgH, ratio, min) {
	const preset = resolveCropPreset(proportional, scopeWidth, ratio);
	return clampCropSize(preset[0], preset[1], boxW, boxH, imgW, imgH, ratio, min);
}

/*极小视口下截框可能被压到 0, 恢复到较大视口时按初始比例还原*/
function getCropRestoreSize(arg, currentW, currentH, boxW, boxH, imgW, imgH, min) {
	let ratio;
	if (currentW >= min && currentH >= min) return false;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	/*图片或编辑区本身就小于最小截框时没有可恢复空间*/
	if (Math.min(boxW, imgW) < min || Math.min(boxH, imgH) < min) return false;
	ratio = proportionalRatio(arg.proportional);
	/*百分比预设按当前截图区宽度重新换算，恢复后不会回到旧视口的固定像素*/
	return resolvePresetCropSize(arg.proportional, boxW, boxW, boxH, imgW, imgH, ratio, min);
}



/*插件默认参数: 只放可选参数; container 必填, 不在这里兜底; uploadUrl 保存时必填*/
/*依赖地址: 文件名只从 PLUGIN_FILES 取, 固定以 CORE_BASE(shearphoto.js 所在目录)为参照解析 pluginUrl;
  pluginUrl 变化时才重新解析目录并清空完整地址缓存，同一文件第二次直接复用，不再重复拼接*/
let pluginUrlCacheKey = null;
let pluginUrlCacheBase = "";
let pluginUrlCacheFiles = Object.create(null);
function pluginUrlOf(file) {
	const pluginUrl = shearphoto.pluginUrl;
	if (pluginUrl !== pluginUrlCacheKey) {
		pluginUrlCacheKey = pluginUrl;
		pluginUrlCacheFiles = Object.create(null);
		const dir = pluginUrl.charAt(pluginUrl.length - 1) === "/" ? pluginUrl : pluginUrl + "/";
		pluginUrlCacheBase = new URL(dir, CORE_BASE).href;
	}
	return pluginUrlCacheFiles[file] || (pluginUrlCacheFiles[file] = pluginUrlCacheBase + file + PLUGIN_VERSION_QUERY);
}

const shearphotodefaults = {
	/*是否允许拖动 8 个手柄拉伸截框; false 时隐藏手柄, 只保留整体拖动*/
	isStretchCrop: true,
	/*移动端是否允许拉伸截框；默认 false 禁止拉伸，显式 true 开启，"auto" 跟随全局 isStretchCrop*/
	mobileIsStretchCrop: false,
	/*移动端是否启用双指缩放截框；默认开启*/
	mobilePinch: true,
	/*是否启用触摸操作；false 时不绑定任何触摸/手势事件，所有触摸相关事件不执行，鼠标操作不受影响*/
	isTouch: true,
	/*截框是否圆形显示；圆形时四角手柄沿圆角/椭圆边缘调整，比例非 1:1 时为椭圆*/
	roundCrop: false,
	/*移动端截框是否圆形; 默认 "auto" 跟随 roundCrop, 显式 true/false 时移动端优先*/
	mobileRoundCrop: "auto",
	/*外部接口操作时是否显示顶部 tip 提示; 默认 false, 内置界面操作不受影响*/
	isExternalApiTip: false,
	traverse: true,
	/*移动端自适应: 默认开启, 按容器宽度收缩编辑区; forceDevice 可强制布局*/
	mobile: true,
	mobileBreakpoint: 760,
	/*强制设备: auto 按视口宽度自动判断; mobile 强制手机端布局; pc 强制 PC 布局*/
	forceDevice: "auto",
	/*移动端编辑区宽度；与 scopeWidth 完全同一套逻辑，默认 100%，只影响移动端*/
	mobileScopeWidth: "100%",
	/*移动端编辑区高度; 与 scopeHeight 同一套逻辑(sh / sw 规则), 默认 100%, 只影响移动端*/
	mobileScopeHeight: "100%",
	/*移动端专用预览: 默认 false 关闭移动端预览; "auto" 跟随全局 preview; 数字 / 百分比 / 数组规则与 preview 一致*/
	mobilePreview: false,
	saveImgQuality: 0.95,
	selectImgSize: 50,
	/*保存输出格式："auto" 跟随源格式；"jpg"/"png" 全部强制；也支持 {gif:"jpg", "*":"png"} 按源格式映射，"*" 表示其它未列出的格式*/
	saveImgType: "auto",
	/*允许导入的图片扩展名数组, 如 ["jpg","png","heic"]; 默认包含全部已支持类型, false 表示不做扩展名限制*/
	imageTypes: DEFAULT_UP_TYPES.slice(),
	/*排除的图片类型，从 imageTypes 中移除；如 ["gif"] 表示即使支持 GIF 也不允许导入*/
	excludeImageTypes: false,
	/*特效栏宽度: auto 由内容自动撑开, 数字为像素, 百分比以挂载容器宽度为基准; 默认 auto*/
	effectsWidth: "auto",
	/*是否启用截图左侧特效栏(PC); false 时移除特效栏, 仍可通过外部 API 调用特效*/
	isEffects: true,
	/*移动端是否启用截图左侧特效栏: auto 跟随 isEffects, false 关闭, true 启用; 默认 auto*/
	mobileIsEffects: "auto",
	/*是否显示“选择照片”入口，默认开启*/
	selectImage: true,
	/*是否显示“拍摄照片”入口，默认开启；页面内摄像头需要 HTTPS 或 localhost*/
	camera: true,
	/*初始化时移除底部工具栏的“重新选择”“保存截图”节点，由外部界面接管操作*/
	hideSaveAndAgain: false,
	/*初始化时移除底部工具栏的左右旋转和缩放条节点，适合只保留外部缩放/旋转控制*/
	hideRotateAndZoom: false,
	/*载入前压缩大图：[最大边, 质量]；默认 [1200, 0.9]*/
	loadImgZip: [1200, 0.9],
	/*初始化后自动加载的图片地址：空字符串关闭；受 isExternalApiTip 管制，静默时载入截图区后才显示、失败回初始界面*/
	autoLoadImg: "",
	/*最大档基准: output = 最大实际输出档(默认); native = 原图裁剪区原生尺寸*/
	baseTier: "output",
	/*保存静态图时特效与基准档裁剪顺序: crop-first(默认)=先裁基准档再加特效; effect-first=整张原图先加特效再裁基准档*/
	effectCropOrder: EFFECT_CROP_ORDER_CROP_FIRST,
	preview: [150],
	/*工作模式: crop(默认)正常裁剪; magnifier 为商品主图放大镜模式*/
	mode: "crop",
	/*各模式主图与截框区域默认鼠标光标：值为 CSS cursor 字符串；空字符串表示不设置光标*/
	cursor: { crop: "move", magnifier: "" },
	/*右侧预览图来源: preview(默认)使用当前编辑预览图; original 优先使用原图*/
	previewSource: "preview",
	/*预览是否圆形显示；比例 1:1 时为正圆，其它比例显示为椭圆*/
	previewRound: false,
	/*移动端预览是否圆形; 默认 "auto" 跟随 previewRound, 显式 true/false 时移动端优先*/
	mobilePreviewRound: "auto",
	/*scopeWidth(sw): 默认 500, 数字为像素; 百分比与 auto 以挂载容器宽度为基准(auto 等价 100%)
	  scopeHeight(sh): 默认 500; 百分比/auto 取当前截图区实际宽度的百分比; sh 与 sw 都是固定数值时按 sh/sw 比例随宽度换算;
	  sh 固定数值而 sw 为百分比/auto 时高度直接取 sh 参数值，不做上限限制*/
	scopeWidth: DEFAULT_SCOPE_WIDTH,
	scopeHeight: 500,
	/*[宽高比, 截框初始宽, 截框初始高]；比例不为 0 时高度按宽度自动换算，第三项高度无效*/
	proportional: DEFAULT_PROPORTIONAL.slice(0),
	min: 50,
	/*工作图最大尺寸：数字为最长边上限；"auto" 跟随截图区宽高*/
	max: "auto",
	maskBgColor: "#000",
	maskBgOpacity: 0.7,
	/*截框内背景颜色: 默认空字符串表示无颜色; 支持带透明度的 CSS 颜色(如 rgba()、#RRGGBBAA)*/
	cropBgColor: "",
	/*选图区与截图区的背景样式: true 默认沿用 CSS 默认背景; false 清空; 字符串原样作为 CSS background 值（颜色、url()、渐变等）*/
	bgStyle: true,
	/*截框边框: 0 为动态边框, 大于 0 为静态边框粗细, false 关闭边框*/
	cropBorder: 0,
	cropBorderStyle: "solid",
	cropBorderColor: "#FFF",
	/*8 个拉伸手柄的宽高（不含 1px 描边）；数字为正方形，[宽, 高] 分别设置*/
	cropHandleSize: [8, 8],
	/*相册数据; 默认空值 false, 需要时传入 [{src, url}] 或 { list, text, title, show }*/
	album: false,
	/*脱离后端: true 时截图只生成本地 Blob 地址, 不发送 uploadUrl*/
	localSave: false,
	/*保存截图 Ajax 上传超时: 毫秒, 默认 90000(90 秒); 0 表示不超时; localSave 模式不使用*/
	saveTimeout: 90000,
	/*后端截图提交地址; localSave 为 false 时必填, 不做自动拼接*/
	uploadUrl: "",
	/*模块依赖目录: PLUGIN_FILES 里的依赖模块 / Worker 与 lang/ 全部直接拼在它后面; 相对路径固定以 shearphoto.js 所在目录为参照(默认同级 shearphoto-plugin/), 也可写根路径或 http(s):// 地址*/
	pluginUrl: "shearphoto-plugin",
	/*是否在第一次 init 时把内置样式注入 <style>；页面已自行引入样式时可传 false 关闭*/
	injectCss: true,
	/*额外提交参数; 默认空值 false, 需要时再设置对象*/
	extraParams: false,
	/*提交后端前的钩子：可修改提交参数，返回 false 取消本次提交*/
	beforeSubmit: false,
	/*图片 load 事件钩子：导入图片的 load 事件触发后原样通知 (image, event)，只做通知；等价于 on("loadImgEve", fn)*/
	loadImgEve: false,
	/*载入图片并在截图区显示后的钩子：只做通知，返回 false 中止本次加载并回到初始界面*/
	afterLoad: false,
	/*截图框变化钩子：拖动、拉伸、缩放、旋转、布局变化时触发 (crop, image)*/
	cropChange: false,
	/*放大镜模式进入主图区时触发：(event, instance)；等价于 on("magnifierHoverIn", fn)，刷新恢复时 event 为 undefined*/
	magnifierHoverIn: false,
	/*放大镜模式离开主图区时触发：(event, instance)；等价于 on("magnifierHoverOut", fn)，部分清理路径 event 为 undefined*/
	magnifierHoverOut: false,
	/*载入或保存失败时的钩子：收到 { type, code, message, detail }*/
	fail: false,
	/*截图完成回调: 等价于 photo.complete = fn, 也可以直接在 init 里传*/
	complete: false,
	/*插件加载完毕回调：等价于 photo.on("ready", fn)，在 init 返回前触发一次*/
	ready: false,
	/*界面语言：默认空（中文）；语言是全局的，多实例不同 lang 时后设置者生效*/
	lang: ""
};

/*特效点击上下文：节点 → { instance, html5, effectName }，监听器为模块级共享函数，不按节点创建闭包*/
const EFFECT_NODES = new WeakMap();

function handleEffectClick(this_, HTML5, StrEvent, effectNode, tipMuted) {
	if (HTML5.lock) return;
	if (this_._saving) {
		pointTip(this_, "wait", instanceT(this_, "tip.saving"), tipMuted);
		return;
	}
	if (HTML5.Aclick === effectNode) {
		pointTip(this_, "success", instanceT(this_, "effect.applied", { effect: instanceEffectName(this_, StrEvent) }), tipMuted);
		return;
	}
	/*特效失败时恢复上一个高亮项，保证同一个效果可以再次点击重试*/
	const ctx = effectRollbackCtx(this_, effectNode);
	setEffectBusy(this_, true);
	setEffectHighlight(HTML5, effectNode);
	/*记录当前特效名，保存时据此重新应用（顺序由 effectCropOrder 控制）*/
	HTML5._effectName = isOriginalEffect(StrEvent) ? "" : StrEvent;

	/*GIF 特效：预览、缓存与令牌都在 GIF 引擎里，这里只负责换图与提示*/
	if (this_._gifSource || this_._gifRemoteUrl) {
		applyGifEffectPipeline(this_, StrEvent, { ctx: ctx, flag: 1, tipMuted: tipMuted });
		return;
	}

	/*普通特效: 缓存、Worker / 主线程引擎调度与结果落地走统一管线*/
	applyEffectPipeline(this_, StrEvent, { ctx: ctx, quality: this_.arg.saveImgQuality, flag: 1, tipMuted: tipMuted });
}

function onEffectClick(event) {
	const effectNode = event.currentTarget,
		data = EFFECT_NODES.get(effectNode);
	if (!data) return;
	preventDefaultEvent(event);
	handleEffectClick(data.instance, data.html5, data.effectName, effectNode, false);
}

/*单轴更新 translate3d: 保留另一轴原值, 两个方向的写入逻辑共用*/
function setTransformAxis(methods, dom, value, isT) {
	const Transform = methods._transform;
	const domstyle = dom.style;
	const current = domstyle[Transform];
	const matched = methods.Reg.exec(current);
	let next;
	if (matched) {
		const parts = matched[1].split(",", 2);
		const L = isT ? parts[0] : value;
		const T = isT ? value : parts[1];
		next = current.slice(0, matched.index) + `translate3d(${L},${T},0)` + current.slice(matched.index + matched[0].length);
	} else {
		const txt = `translate3d(${isT ? 0 : value},${isT ? value : 0},0)`;
		next = current ? `${current} ${txt}` : txt;
	}
	if (current !== next) domstyle[Transform] = next;
}

/*Blob 能力探测只做一次：首次 init 检测后缓存，后续实例直接复用结果*/
let blobSupported = null;
function isBlobSupported() {
	if (blobSupported === null) {
		try {
			new Blob(["1"], { type: "text/plain" });
			blobSupported = true;
		} catch (error) {
			blobSupported = false;
		}
	}
	return blobSupported;
}

/*从输出档位列表提取 Blob: 支持单个输出对象或数组, 过滤无效项, 顺序不变*/
function outputBlobs(outputs) {
	const list = isArray(outputs) ? outputs : (outputs && outputs.blob ? [outputs] : []);
	const blobs = [];
	for (let i = 0; i < list.length; i++) {
		if (list[i] && list[i].blob) blobs.push(list[i].blob);
	}
	return blobs;
}

/*从基准档画布按输出上限逐档缩放并编码; source 画布由本函数负责释放*/
function buildStaticOutputs(context, source, baseW, baseH, makeSend) {
	/*同一时间只有一张图在编码，画布可以反复复用，减少创建和回收*/
	let canvas = null;
	let ctx = null;
	function release() {
		releaseCanvas(canvas);
		canvas = ctx = null;
		releaseCanvas(source);
		source = null;
	}
	function fail(error) {
		release();
		context.fail(error);
	}
	runOutputLimits(context.limits, baseW, baseH, context.pair, function(target, done) {
		const limit = target.limit;
		try {
			if (!canvas) {
				canvas = document.createElement("canvas");
				ctx = canvas.getContext("2d");
			}
			context.html5.CtxDrawImage(ctx, makeSend(limit), canvas, context.instance, source, context.keepAlpha, limit, baseW, baseH);
		} catch (error) {
			fail(error);
			return;
		}
		encodeCanvasBlob(context.html5, context.instance, canvas, function(blob, width, height) {
			done(createTierOutput(blob, width, height));
		}, function(error) {
			fail(error);
		});
	}, function(outputs) {
		release();
		context.success(outputs);
	});
}

/*基准档画布已校验尺寸：按输出上限逐档缩放编码，画布由 buildStaticOutputs 负责释放*/
function buildStaticBaseOutputs(context, baseCanvas, baseW, baseH) {
	/*基准档已经处理过旋转和可选特效，后续只按上限缩放；每档都给一份新参数*/
	buildStaticOutputs(context, baseCanvas, baseW, baseH, function() {
		return baseTierSend(baseW, baseH, context.sendArray, context.pair);
	});
}

/*从任意源裁出基准档, 再逐档缩放; source 为 null 时使用当前预览图。
  effectName 非空时在基准档画布上应用特效后再缩放其他档，其他档统一从该基准档输出*/
function buildStaticFromSource(context, source, sourceW, sourceH, send, ownsSource, effectName) {
	const html5 = context.html5;
	let baseCanvas;
	function releaseSource() {
		if (!ownsSource) return;
		if (isImageBitmap(source)) {
			closeBitmap(source);
		} else {
			releaseCanvas(source);
		}
		source = null;
	}
	try {
		/*baseLimit = 0: 按裁剪区原生像素输出; 否则按最大输出上限缩放*/
		baseCanvas = cropBaseCanvas(html5, context.instance, send, source, sourceW, sourceH, context.keepAlpha, context.baseLimit);
	} catch (error) {
		releaseSource();
		context.fail(error);
		return;
	}
	/*裁剪已经同步把像素画进基准档画布，源图/源画布可立即释放*/
	releaseSource();
	const baseW = baseCanvas.width;
	const baseH = baseCanvas.height;
	if (!hasValidSize(baseW, baseH)) {
		releaseCanvas(baseCanvas);
		context.fail(langError("error.image.generate"));
		return;
	}
	if (!effectName) {
		buildStaticBaseOutputs(context, baseCanvas, baseW, baseH);
		return;
	}
	function finishEffect(effectCanvas) {
		releaseCanvas(baseCanvas);
		const effectW = effectCanvas ? effectCanvas.width : 0;
		const effectH = effectCanvas ? effectCanvas.height : 0;
		if (!hasValidSize(effectW, effectH)) {
			releaseCanvas(effectCanvas);
			context.fail(langError("error.effect.failed"));
			return;
		}
		buildStaticBaseOutputs(context, effectCanvas, effectW, effectH);
	}
	function failEffect(error) {
		releaseCanvas(baseCanvas);
		context.fail(error || langError("error.effect.failed"));
	}
	/*把特效应用到基准档画布: Worker raw 优先, 主线程像素引擎兜底, 结果画布交给逐档输出释放*/
	renderEffectToCanvas(baseCanvas, effectName, finishEffect, failEffect);
}

/*输出画布统一准备：写回裁剪尺寸、开启高质量插值、按格式铺白底*/
function prepareOutputCanvas(canvas, ctx, send, width, height, keepAlpha) {
	canvas.width = send.IW = width;
	canvas.height = send.IH = height;
	useHighQualitySmoothing(ctx);
	fillOpaqueBackground(ctx, width, height, keepAlpha);
}

/*基档裁剪参数：从已处理好的基档画布按目标上限再缩放时使用；每次返回新对象，
  因为 CtxDrawImage 内的 prepareOutputCanvas 会把 send.IW / send.IH 改写成最终输出尺寸*/
function baseTierSend(baseW, baseH, sendArray, pair) {
	return { X: 0, Y: 0, IW: baseW, IH: baseH, R: 0, P: sendArray.P, RW: pair.a, RH: pair.b };
}

const shearphotohtml5 = {
		Reg: new RegExp("translate3d\\((.*?)\\)", "i"),
		_transform: "",
		getLT: function(dom) {
			const matched = this.Reg.exec(dom.style[this._transform]);
			return matched ? matched[1].split(",", 2) : [0, 0];
		},
		/*值没变时跳过 CSSOM 写入：拖动/拉伸每帧都会调用，避免无效样式失效*/
		setLT: function(dom, L, T) {
			const Transform = this._transform;
			const domstyle = dom.style;
			const domstyleTransform = domstyle[Transform];
			const txt = `translate3d(${L},${T},0)`;
			const replaced = replaceFirstMatch(domstyleTransform, this.Reg, txt);
			const next = replaced === null ? (domstyleTransform ? `${domstyleTransform} ${txt}` : txt) : replaced;
			if (domstyleTransform !== next) domstyle[Transform] = next;
		},
		setL: function(dom, L) {
			setTransformAxis(this, dom, L, false);
		},
		setT: function(dom, T) {
			setTransformAxis(this, dom, T, true);
		},
		URL: window.URL || false,
		canvas: false,
		Images: false,
		ImagesType: "image/jpeg",
		/*旋转后直接按最终画布绘制裁剪区，避免先创建整图旋转画布再 getImageData/putImageData 的双份内存和拷贝*/
		HandleRotation: function(this_, MyR, SendArry, newcanvas, ctx, p, W, H, source, keepAlpha, baseW, baseH) {
			const ImgH = positiveNumberOr(baseH, this_.ImgOHeight);
			const ImgW = positiveNumberOr(baseW, this_.ImgOWidth);
			const cropH = SendArry.IH;
			let pivotX = 0;
			let pivotY = 0;
			let angle = 0;
			switch (MyR) {
				case 90:
					pivotY = ImgW;
					angle = 270;
					break;
				case 180:
					pivotX = ImgW;
					pivotY = ImgH;
					angle = 180;
					break;
				case 270:
					pivotX = ImgH;
					angle = 90;
					break;
				default:
					return;
			}
			prepareOutputCanvas(newcanvas, ctx, SendArry, W, H, keepAlpha);
			ctx.save();
			/*先按视觉坐标等比映射到输出画布，再平移裁框原点、旋转整图；
			   不取整 drawW/drawH, 避免缩放档位下旋转后的整图尺寸被 ceil 放大产生偏移*/
			ctx.scale(p, H / cropH);
			ctx.translate(-SendArry.X, -SendArry.Y);
			ctx.translate(pivotX, pivotY);
			ctx.rotate(angle * Math.PI / 180);
			ctx.drawImage(source || this_.arg.ImgMain, 0, 0, ImgW, ImgH, 0, 0, ImgW, ImgH);
			ctx.restore();
		},
		CtxDrawImage: function(ctx, SendArry, newcanvas, this_, source, keepAlpha, outputMax, baseW, baseH) {
			const MyR = SendArry.R;
			const sourceNode = source || this_.arg.ImgMain;
			const limit = positiveNumberOr(outputMax, 0);
			const cropW = SendArry.IW;
			const cropH = SendArry.IH;
			const pair = ratioPairOf(SendArry);
			const fitted = fitSizeFromBase(cropW, cropH, pair, limit);
			const W = fitted[0];
			const H = fitted[1];
			if (MyR === 0) {
				prepareOutputCanvas(newcanvas, ctx, SendArry, W, H, keepAlpha);
				/*只绘制裁剪区，避免把裁剪框右侧/下方的整块图也交给画布裁剪*/
				ctx.drawImage(sourceNode, SendArry.X, SendArry.Y, cropW, cropH, 0, 0, W, H);
			} else {
				/*原图输出时传入原图宽高；未传时沿用预览图尺寸*/
				this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, W / cropW, W, H, sourceNode, keepAlpha, baseW, baseH);
			}
		},
		lock: false,
		SetSrc: function(newsrc, ImgMain, domimg, previewSrc = newsrc) {
			ImgMain.src = newsrc;
			/*没有预览 DOM(如移动端关闭预览、跨断点重建中)时只换编辑区大图*/
			setPreviewImageSources(domimg, previewSrc);
		},
		BOLBID: false,
		/*当前显示特效结果对应的 Blob: 同一 Blob 复用 URL, 不重复解码*/
		BOLBIDBlob: false,
		/*原图真身与地址: originalSource 为可加载地址(objectURL/远端 URL), originalPackage 为原图包指针*/
		originalSource: false,
		originalObjectUrl: false,
		originalPackage: false,
		/*预览图包：预览地址 + 对应原始包，供钩子原样取用*/
		previewPackage: false,
		originalWidth: 0,
		originalHeight: 0,
		/*压缩预览（仅 loadImgZip 命中时存在）：独立 Blob 与其 objectURL*/
		previewBlob: false,
		previewObjectUrl: false,
		separateOriginal: false,
		/*一次性交付: openImageSource 写入, run 消费*/
		pendingDelivery: false,
		Aclick: false,
		artwork: false,
		/*当前特效名; 不依赖 DOM, 关闭特效面板后外部接口也能驱动保存时重新应用*/
		_effectName: "",
		EffectsReturn: function() {
			setEffectHighlight(this, this.artwork);
			this._effectName = "";
		},
		BlobRegExp: new RegExp("^data:.*base64,"),
		/*dataURL → Blob: 字符串快路径用 exec + slice, 避免 replace 回调; 非字符串保留原替换语义*/
		FormBlob: function(dataURI) {
			let splits = false;
			let payload = dataURI;
			if (isString(dataURI)) {
				const match = this.BlobRegExp.exec(dataURI);
				if (match) {
					splits = true;
					payload = dataURI.slice(match.index + match[0].length);
				}
			} else {
				payload = dataURI.replace(this.BlobRegExp, function() {
					splits = true;
					return "";
				});
			}
			if (splits) {
				return new Blob([decodeBase64Bytes(payload)], {
					type: this.ImagesType
				});
			}
			const byteString = unescape(payload);
			const byteStringlength = byteString.length,
				ia = new Uint8Array(byteStringlength);
			for (let i = 0; i < byteStringlength; i++) {
				ia[i] = byteString.charCodeAt(i);
			}
			return new Blob([ia], {
				type: this.ImagesType
			});
		},
		IfHTML5: function(transform, H5True) {
			if (!isBlobSupported()) H5True = false;
			transform && H5True && (this.canvas = true);
		},
		/*按当前截图参数生成单张裁剪图 Blob, 供 beforeSubmit 或兜底使用*/
		CanvasBlob: function(SendArry, this_, outputMax) {
			const newcanvas = document.createElement("canvas");
			try {
				this.CtxDrawImage(newcanvas.getContext("2d"), SendArry, newcanvas, this_, null, outputAlphaEnabled(this), outputMax);
				return this.FormBlob(newcanvas.toDataURL(this.ImagesType, this_.arg.saveImgQuality));
			} finally {
				releaseCanvas(newcanvas);
			}
		},
		/*按 saveImgDimension 顺序生成静态图；后续上限能装下前一张时直接复用，不重复绘制和编码*/
		buildStatic: function(SendArry, this_, limits, success, fail) {
			const html5 = this;
			/*双图模式(loadImgZip 命中压缩): 原图 File/Blob 仅指针保留, 保存时按需解码原图;
			  单图模式: 无特效时用当前 ImgMain; 有特效时从原始载入图按 effectCropOrder 重算, 不直接复用预览特效*/
			const hasOriginal = hasSeparateOriginal(html5);
			const effectName = html5._effectName || "";
			/*默认 crop-first: 先按 baseTier 裁基准档再加特效; effect-first: 整张原图先加特效再裁基准档*/
			const effectFirst = this_.arg.effectCropOrder === EFFECT_CROP_ORDER_EFFECT_FIRST;
			const rawSingle = hasOriginal ? null : (html5.Images || null);
			/*单图 effect-first 也从原始未加特效的图重新应用特效：
			  复用预览特效图会带入预览编码/重采样差异，还会受主图尚未解码完成影响*/
			const fullEffectName = effectFirst && effectName && (hasOriginal || rawSingle) ? effectName : "";
			const afterCropEffect = effectFirst ? "" : effectName;
			const context = {
				html5: html5,
				instance: this_,
				sendArray: SendArry,
				pair: ratioPairOf(SendArry),
				/*PNG / WebP 输出保留透明, JPEG 才铺白底*/
				keepAlpha: outputAlphaEnabled(html5),
				limits: limits,
				/*基准档: output = 最大实际输出档(默认); native = 原图裁剪区原生尺寸*/
				baseLimit: getBaseLimit(this_.arg, limits),
				success: success,
				fail: fail
			};
			let image = null;
			let settled = false;
			function finish(source, owns, w, h, send, effectAfter) {
				if (settled) return;
				settled = true;
				buildStaticFromSource(context, source, w, h, send, owns, effectAfter);
			}
			function failOnce(error) {
				if (settled) return;
				settled = true;
				if (image) image.src = "";
				if (isFunction(context.fail)) context.fail(error || langError("error.image.generate"));
			}
			function finishFullEffect(effectCanvas, width, height, drawSend) {
				if (settled) {
					releaseCanvas(effectCanvas);
					return;
				}
				finish(effectCanvas, true, width, height, drawSend);
			}
			/*整图特效统一提交: 结果画布交给 finishFullEffect; 位图被 Worker transfer 后由 recover 重新取图*/
			function applyFullEffect(effectSource, width, height, drawSend, recover) {
				renderEffectToCanvas(effectSource, fullEffectName, function(effectCanvas) {
					finishFullEffect(effectCanvas, width, height, drawSend);
				}, failOnce, recover);
			}
			/*双图原图就绪后的统一分流: crop-first/无特效直接裁基准档(返回 true); effect-first 返回 false 继续整图特效*/
			function settleOriginal(source, owns, width, height, drawSend) {
				if (afterCropEffect) {
					finish(source, owns, width, height, drawSend, afterCropEffect);
					return true;
				}
				if (fullEffectName) return false;
				finish(source, owns, width, height, drawSend);
				return true;
			}
			if (!hasOriginal) {
				/*单图模式：
				   - 无特效或 effect-first 且缺少原始载入图: 沿用当前显示的 ImgMain(强制静态 GIF=冻结首帧);
				   - crop-first 且有特效：用 HTML5.Images 裁基准档后再应用特效；
				   - effect-first 且有特效：用 HTML5.Images 整张重算特效后再裁基准档，不复用预览特效结果。
				     HTML5.Images 可能是压缩后的静态首帧，裁剪坐标系以 ImgOWidth/ImgOHeight 为准，不能取压缩前的 originalWidth/Height*/
				const width = positiveNumberOr(this_.ImgOWidth, html5.originalWidth);
				const height = positiveNumberOr(this_.ImgOHeight, html5.originalHeight);
				if (fullEffectName) {
					prepareEffectImage(rawSingle, width, height);
					applyFullEffect(rawSingle, width, height, SendArry);
					return;
				}
				if (afterCropEffect && rawSingle) {
					buildStaticFromSource(context, rawSingle, width, height, SendArry, false, afterCropEffect);
				} else {
					buildStaticFromSource(context, null, 0, 0, SendArry, false);
				}
				return;
			}
			/*双图模式：把裁剪坐标从压缩预览图映射到原图像素空间*/
			const mapOriginalSend = function(width, height) {
				return mapCropSend(SendArry, this_.ImgOWidth, this_.ImgOHeight, width, height);
			};
			const workerEffectReady = !!(fullEffectName && shearphoto.effectWorker.supported());
			const runImagePath = function() {
				image = new Image();
				bindLoadError(image, function(img) {
					if (settled) return;
					const [width, height] = imagePixelSize(img);
					if (!hasValidSize(width, height)) {
						image.src = "";
						finish(null, false, 0, 0, SendArry);
						return;
					}
					const drawSend = mapOriginalSend(width, height);
					if (settleOriginal(img, false, width, height, drawSend)) {
						image.src = "";
						return;
					}
					/*总原则：整张原图特效后作为基准再裁剪。
					   Worker 可用才建 ImageBitmap transfer; 无 Worker/无 createImageBitmap 时直接把已解码的 img 交给 psLib 主线程,
					   省掉位图副本与临时中转画布(psLib 构造内部同步 drawImage+getImageData)。*/
					const runPsLibOnImage = function() {
						prepareEffectImage(img, width, height);
						applyEffectMain(img, fullEffectName, html5.ImagesType, this_.arg.saveImgQuality, true).then(function(effectCanvas) {
							image.src = "";
							finishFullEffect(effectCanvas, width, height, drawSend);
						}, function(error) {
							image.src = "";
							failOnce(error);
						});
					};
					if (!workerEffectReady) {
						runPsLibOnImage();
						return;
					}
					/*Worker 失败且位图已被 transfer 时的恢复工厂：重新解一张原图位图*/
					const recoverBitmap = function() {
						return new Promise(function(resolve, reject) {
							const again = new Image();
							bindLoadError(again, function() {
								createBitmap(again).then(function(next) {
									again.src = "";
									resolve(next);
								}, function(error) {
									again.src = "";
									reject(error);
								});
							}, function() {
								again.src = "";
								reject(langError("error.effect.failed"));
							});
							again.src = html5.originalSource;
						});
					};
					createBitmap(img).then(function(bitmap) {
						/*位图已独立持有原图数据：尽早清掉原图 Image 的解码占用*/
						image.src = "";
						applyFullEffect(bitmap, width, height, drawSend, recoverBitmap);
					}, function() {
						/*createImageBitmap 失败: img 仍已解码, 直接交给主线程像素引擎(不建中转画布)*/
						runPsLibOnImage();
					});
					return;
				}, function() {
					/*原图解码失败时回退预览图（可能已带效果，不能再应用特效）*/
					image.src = "";
					finish(null, false, 0, 0, SendArry);
				});
				image.src = html5.originalSource;
			};
			/*双图 + 原图真身是 File/Blob → 直接 createImageBitmap(blob):
			  无特效、crop-first 裁基准档后立即关闭位图，省掉 Image 解码；
			  effect-first 需要 Worker transfer 位图，无 Worker 时走 Image 直接交 psLib 更省一份副本*/
			const originalBlob = isBlobOrFile(html5.originalPackage) ? html5.originalPackage : false;
			const directBlob = !!(originalBlob && createBitmap && (!fullEffectName || workerEffectReady));
			if (directBlob) {
				const width = html5.originalWidth, height = html5.originalHeight;
				const drawSend = mapOriginalSend(width, height);
				createBitmap(originalBlob).then(function(bitmap) {
					if (settled) {
						closeBitmap(bitmap);
						return;
					}
					if (settleOriginal(bitmap, true, width, height, drawSend)) return;
					/*effect-first: Worker 失败且位图已 transfer 时, 直接再从原图 Blob 解码一张, 无需重新加载 Image*/
					applyFullEffect(bitmap, width, height, drawSend, function() { return createBitmap(originalBlob); });
				}, function() {
					/*createImageBitmap(blob) 失败（损坏/极老实现/EXIF 兼容问题）：回落到原 Image 路径*/
					runImagePath();
				});
				return;
			}
			runImagePath();
		},
		CanvasImg: function(SendArry, postArgs, this_, blobs) {
			const sourceList = isArray(blobs) ? blobs : (blobs ? [blobs] : []);
			const list = sourceList.length ? sourceList : [this.CanvasBlob(SendArry, this_, 0)];
			const readerForm = new FormData();
			if (isPlainObject(postArgs)) {
				/*旧截图字段即使出现在参数里也过滤掉，不再提交给后端*/
				const postKeys = Object.keys(postArgs);
				for (let k = 0; k < postKeys.length; k++) {
					const key = postKeys[k];
					if (!BUILTIN_SUBMIT_FIELDS[key]) {
						readerForm.append(key, postArgs[key]);
					}
				}
			}
			/*单张沿用 upImg; 多张使用 upImg[], 顺序与 saveImgDimension 一致*/
			const field = list.length > 1 ? "upImg[]" : "upImg";
			for (let i = 0; i < list.length; i++) {
				const ext = getExtensionByType(list[i] && list[i].type) || "jpg";
				readerForm.append(field, list[i], `shearphoto_${i + 1}.${ext}`);
			}
			return readerForm;
		}
	};

const shearphotosetrote = {
		run: function(DOM, Transform, RO, SL) {
			return StageGeometry.composeRotate(DOM.style[Transform], RO, SL);
		},
		runSL: function(DOM, Transform, SL) {
			return StageGeometry.composeShift(DOM.style[Transform], SL);
		}
	};

/*预览几何缓存：样式值按数值比较，避免浮点字符串被浏览器序列化后反复判定变化而每帧重写*/
function resetPreviewCaches(preview) {
	if (preview.domimg) preview.domimg._src = false;
	preview.isW = [];
	preview.isH = [];
	preview.clipW = [];
	preview.clipH = [];
	preview.clipL = [];
	preview.clipT = [];
	preview.offL = [];
	preview.offT = [];
}

/*只清预览 DOM 引用与运行态指针; WH / arg / 缓存数组由调用方按场景决定*/
function clearPreviewDomRefs(preview) {
	preview.dom = false;
	preview.domWidth = 0;
	preview.domimg = false;
	preview.tileNodes = false;
	preview._arg = false;
	preview._main = false;
	preview._clipNodes = null;
}

/*重置预览实例的 DOM 引用与运行态字段：构造初始化和销毁释放共用，避免两边字段清单不一致*/
function resetPreviewState(preview) {
	resetPreviewCaches(preview);
	clearPreviewDomRefs(preview);
	preview.WH = [];
	preview.arg = false;
}

/*批量设置预览图片 src 并同步缓存：预览渲染与 SetSrc 换图共用*/
function setPreviewImageSources(domimg, src) {
	let imgs;
	let count;
	let i;
	if (!domimg) return;
	imgs = domimg[0];
	count = domimg[1];
	for (i = 0; i < count; i++) imgs[i].src = src;
	domimg._src = src;
}

/*清空预览图片节点：右侧预览关闭与外部预览图片释放共用，返回是否有改动*/
function clearPreviewImageNodes(preview) {
	const domimg = preview.domimg;
	const imgs = domimg[0];
	let changed = false;
	let img;
	let i;
	/*即使节点已被外部置空，也要清掉图源缓存，避免下次同地址刷新被误判为未变化*/
	domimg._src = false;
	for (i = 0; i < imgs.length; i++) {
		img = imgs[i];
		if (img.src !== BLANK_IMAGE) {
			img.src = BLANK_IMAGE;
			changed = true;
		}
		if (img.style.cssText) {
			img.style.cssText = "";
			changed = true;
		}
	}
	return changed;
}

/*预览高频刷新：按数组缓存比较像素值，只在值变化时写 DOM 并回写缓存*/
function previewSetPx(cache, index, node, prop, value) {
	if (!node || cache[index] === value) return false;
	node.style[prop] = value + "px";
	cache[index] = value;
	return true;
}

/*预览图片尺寸与旋转写入，供预览重建和高频刷新复用*/
function previewApplySize(preview, main, img, WH, pro, index) {
	const W = WH[0] * pro;
	const H = WH[1] * pro;
	const widthChanged = previewSetPx(preview.isW, index, img, "width", W);
	const heightChanged = previewSetPx(preview.isH, index, img, "height", H);
	if ((widthChanged || heightChanged) && isQuarterTurn(main.rotate)) {
		const mylt = StageGeometry.rotateSlate(main.ImgWidth, main.ImgHeight, main.rotate) * pro + "px";
		img.style[main.transform] = main.SetRote.runSL(img, main.transform, `translate(${mylt},${mylt})`);
	}
}

function previewApplyRotate(main, img, styleR, R, pro) {
	const SL = R[1] * pro + "px";
	img.style[styleR] = main.SetRote.run(img, styleR, R[0], `translate(${SL},${SL})`);
}

/*向预览参数对象写入当前几何：右侧预览与外部预览共用，TF 控制是否重算图片尺寸*/
function writePreviewState(state, instance, TF) {
	state.left = instance.ImgDomL;
	state.top = instance.ImgDomT;
	state.formAllW = instance.formAllW;
	state.formAllH = instance.formAllH;
	state.imgUrl = false;
	state.TF = TF;
	state.styleR = false;
	state.R = false;
	state.HTML3D = instance.HTML5;
	return state;
}

/*右侧预览参数对象: 拖动与重绘共用同一份引用, 避免每帧新建*/
function previewStateFor(instance, TF) {
	return writePreviewState(instance._previewArg || (instance._previewArg = {}), instance, TF);
}

/*旋转覆盖参数写入预览状态: 右侧预览显式旋转与外部预览刷新共用，保证 styleR/R 成对更新*/
function applyPreviewRotationState(state, rotation) {
	if (!rotation) return false;
	state.styleR = rotation.styleR;
	state.R = rotation.R;
	return true;
}

/*写入预览图源与旋转状态：右侧预览重建与外部预览刷新共用*/
function applyPreviewContentState(state, instance, sourceMode, imageSource, rotation) {
	let rotate;
	state.imgUrl = previewDisplayUrl(instance, imageSource, sourceMode);
	if (!applyPreviewRotationState(state, rotation)) {
		rotate = instance.rotate;
		if (rotate && instance.transform) {
			state.styleR = instance.transform;
			state.R = [`rotate(${rotate}deg)`, StageGeometry.rotateSlate(instance.ImgWidth, instance.ImgHeight, rotate)];
		}
	}
	return state;
}

/*单个预览格子 HTML：右侧预览使用，格子与裁剪层均用 div，不用 a/span*/
function previewTileMarkup(width, height) {
	return `<div class="${PREVIEW_TILE_CLASS}" style="width:${width}px;height:${height}px;background-color: #F5F5F5;border: var(--shearphoto-preview-border, 2px) solid #F5F5F5;"><div class="${PREVIEW_CLIP_CLASS}" style="position:absolute;left:0;top:0;width:${width}px;height:${height}px;overflow:hidden;display:block;line-height:0;font-size:0;"><img src="${BLANK_IMAGE}"/></div></div>`;
}

/*预览格子渲染：按传入 sizes 与状态更新裁切层、图片位置、旋转与尺寸；右侧与外部预览共用*/
function renderPreviewNodes(preview, main, arg, sizes, state) {
	const domimg = preview.domimg;
	const domimgA = domimg[0];
	const clipNodes = preview._clipNodes;
	const leng = domimg[1];
	const clipWCache = preview.clipW;
	const clipHCache = preview.clipH;
	const clipLCache = preview.clipL;
	const clipTCache = preview.clipT;
	const offLCache = preview.offL;
	const offTCache = preview.offT;
	const clipRoot = !!preview.clipRoot;
	const left = state.left;
	const top = state.top;
	const hasLeft = !isBoolean(left);
	const formAllW = state.formAllW;
	const formAllH = state.formAllH;
	const imgUrl = state.imgUrl;
	const TF = state.TF;
	const styleR = state.styleR;
	const R = state.R;
	const HTML3D = state.HTML3D;
	const setSrc = !isBoolean(imgUrl);
	const srcChanged = setSrc && domimg._src !== imgUrl;
	const setRotate = !isBoolean(R);
	const borderWidth = borderWidthOf(arg);
	const leftBorder = hasLeft ? left + borderWidth : 0;
	const topBorder = hasLeft ? top + borderWidth : 0;
	if (srcChanged) setPreviewImageSources(domimg, imgUrl);
	for (let i = 0; i < leng; i++) {
		const previewItem = sizes[i];
		const domimgi = domimgA[i];
		/*contain: 按预览框与截框宽高的较小比例缩放, 完整显示截框范围; 多出的空间上下左右居中*/
		const pro = Math.min(previewItem[0] / formAllW, previewItem[1] / formAllH);
		const clip = clipNodes[i],
			clipW = formAllW * pro,
			clipH = formAllH * pro,
			clipL = (previewItem[0] - clipW) / 2,
			clipT = (previewItem[1] - clipH) / 2;
		if (clip) {
			previewSetPx(clipWCache, i, clip, "width", clipW);
			previewSetPx(clipHCache, i, clip, "height", clipH);
			previewSetPx(clipLCache, i, clip, "left", clipL);
			previewSetPx(clipTCache, i, clip, "top", clipT);
		}
		if (hasLeft) {
			const offL = leftBorder * pro + (clipRoot ? clipL : 0);
			const offT = topBorder * pro + (clipRoot ? clipT : 0);
			if (offLCache[i] !== offL || offTCache[i] !== offT) {
				HTML3D.setLT(domimgi, offL + "px", offT + "px");
				offLCache[i] = offL;
				offTCache[i] = offT;
			}
		}
		/*先写旋转再算尺寸：旋转必须排在平移修正之前，否则重建预览时 quarter-turn 平移会留在 rotate 前导致预览错位*/
		if (setRotate) previewApplyRotate(main, domimgi, styleR, R, pro);
		if (TF) previewApplySize(preview, main, domimgi, preview.WH, pro, i);
	}
}

const shearphotopreview = {
		run: function(arg, thisMain) {
			resetPreviewCaches(this);
			const leng = arg.preview.length;
			const previewDom = document.createElement("div");
			syncPreviewRoundClass(previewDom, "shearphoto-preview", arg);
			previewDom.style.display = "none";
			previewDom.style.marginLeft = PREVIEW_MARGIN + "px";
			/*排列方式与间隔固定，只在创建时写一次；后续布局只更新宽高*/
			previewDom.style.flexDirection = "column";
			previewDom.style.flexWrap = "wrap";
			previewDom.style.alignContent = "flex-start";
			previewDom.style.gap = PREVIEW_GAP + "px";
			arg.scope.parentNode.insertBefore(previewDom, arg.scope.nextSibling);
			let HTML = "";
			for (let i = 0; i < leng; i++) {
				/*裁切层按截框比例居中：预览框是正方形时，长方形截框上下或左右留出等宽背景；
				   白边框宽度走 CSS 变量: 桌面 2px, 移动端 1px, 排列占位按同一宽度计算*/
				HTML += previewTileMarkup(arg.preview[i][0], arg.preview[i][1]);
			}
			this.dom = previewDom;
			this.dom.innerHTML = HTML;
			setLayoutWidth(this.dom.parentNode, arg.scopeWidth + "px", arg.mobileUI);
			const imgNodes = this.dom.getElementsByTagName("img");
			const tileNodes = this.dom.querySelectorAll(PREVIEW_TILE_SELECTOR);
			/*裁切层与图片节点一起缓存，布局时直接复用*/
			const clipNodes = this.dom.querySelectorAll(PREVIEW_CLIP_SELECTOR);
			/*预览节点与参数缓存到预览实例，共享 handle/close_ 方法直接复用，不再每次重建闭包*/
			this._arg = arg;
			this._main = thisMain;
			this._clipNodes = clipNodes;
			this.tileNodes = Array.prototype.slice.call(tileNodes);
			/*先上下、放不下再左右；同时写入预览占位宽度*/
			applyPreviewLayout(this, arg);
			this.domimg = [imgNodes, leng];
		},
		dom: false,
		domWidth: 0,
		domimg: false,
		WH: new Array(2),
		handle: function(state, True, openArg) {
			if (!this.dom || !this.domimg || !this._main || !this._arg) {
				True && this.open_(openArg);
				return;
			}
			const arg = this._arg;
			True && this.open_(arg);
			renderPreviewNodes(this, this._main, arg, arg.preview, state);
		},
		close_: function() {
			const arg = this._arg || this.arg;
			const domimg = this.domimg;
			const liveDom = !!(this.dom && domimg && this._arg);
			let widthValue;
			if (!arg) return;
			widthValue = arg.scopeWidth + "px";
			if (liveDom) {
				clearPreviewImageNodes(this);
				setStyleIfChanged(this.dom, "display", "none");
			}
			resetPreviewCaches(this);
			if (this.dom) {
				setLayoutWidth(this.dom.parentNode, widthValue, arg.mobileUI);
				setLayoutWidth(this.dom.parentNode.parentNode, widthValue, arg.mobileUI);
			}
			if (!liveDom && arg.Shearbar) {
				setLayoutWidth(arg.Shearbar, widthValue, arg.mobileUI);
				syncShearbarCompact(arg.Shearbar, arg.scopeWidth, arg._spInstance);
			}
			syncEffectsDisplay(arg, false);
			if (arg._spInstance) arg._spInstance.syncEffectsLayout();
		},
		open_: function(arg) {
			let efffwidth = 0,
				primary, root, parentWidth, barWidth;
			let scopeWidth;
			let widthValue;
			this.arg = arg;
			if (arg.Effects && effectsEnabled(arg)) {
				syncEffectsDisplay(arg, true);
				/*特效区高度只能跟随已经算好的截图区高度*/
				syncEffectsHeight(arg);
				/*移动端 CSS 强制隐藏特效栏时实际宽度为 0, 不会占布局宽度*/
				efffwidth = effectsOuterWidth(arg.Effects);
			} else {
				syncEffectsDisplay(arg, false);
			}
			/*特效栏显示后，移动端重新按实际占用宽度排版*/
			arg._spInstance && arg._spInstance.syncEffectsLayout();
			scopeWidth = safeParseFloat(arg.scopeWidth) || 0;
			if (this.dom) {
				setStyleIfChanged(this.dom, "display", "flex");
				primary = this.dom.parentNode;
				root = primary.parentNode;
				parentWidth = scopeWidth + this.domWidth + PREVIEW_MARGIN;
				widthValue = parentWidth + "px";
				setLayoutWidth(primary, widthValue, arg.mobileUI);
				setLayoutWidth(root, parentWidth + efffwidth + "px", arg.mobileUI);
			} else if (arg.Effects) {
				setLayoutWidth(arg.Effects.parentNode, scopeWidth + this.domWidth + efffwidth + "px", arg.mobileUI);
			}
			/*工具条从插件左边缘延伸到截图区右边缘*/
			if (arg.Shearbar) {
				barWidth = efffwidth + scopeWidth;
				setLayoutWidth(arg.Shearbar, barWidth + "px", arg.mobileUI);
				syncShearbarCompact(arg.Shearbar, barWidth, arg._spInstance);
			}
		}
	};

/*--------------------------DOM 组装(buildDOM 拆分)开始-------------------------------------------------------------------------------*/
/*按实例前缀查询插件节点, 返回 dom 引用表; wrap 已挂载后调用。放大镜模式不生成 8 个拉伸手柄*/
function queryDom(p, noHandles) {
	const q = function(name) {
		return document.getElementById(p + name);
	};
	const to = {};
	if (!noHandles) {
		for (let i = 0; i < RESIZE_HANDLE_KEYS.length; i++) {
			const name = RESIZE_HANDLE_KEYS[i];
			to[name] = q(name);
		}
	}
	const dom = {
		root: q("root"),
		loading: q("loading"),
		Effects: q("Effects"),
		SelectBox: q("SelectBox"),
		selectImage: q("selectImage"),
		photoalbum: q("photoalbum"),
		albumScroll: q("albumScroll"),
		PhotoLoading: q("PhotoLoading"),
		camerasImage: q("camerasImage"),
		scope: q("main"),
		relat: q("relat"),
		smallbox: q("smallbox"),
		Shearbar: q("Shearbar"),
		LeftRotate: q("LeftRotate"),
		RightRotate: q("RightRotate"),
		ZoomGroup: q("ZoomGroup"),
		ZoomOut: q("ZoomOut"),
		ZoomIn: q("ZoomIn"),
		ZoomDist: q("ZoomDist"),
		ZoomBar: q("ZoomBar"),
		againIMG: q("againIMG"),
		saveShear: q("saveShear"),
		CamBox: q("CamBox"),
		CamFlash: q("CamFlash"),
		camStatus: q("camStatus"),
		CamOk: q("CamOk"),
		setCam: q("setCam"),
		camClose: q("camClose"),
		close: q("close"),
		to: to,
		dashSvg: q("dashSvg"),
		dashRect: q("dashRect")
	};
	dom.ImgMain = dom.relat.getElementsByTagName("img")[0];
	/*相册列表/标题节点只查一次，布局和滚动条共用*/
	dom.albumList = dom.photoalbum.getElementsByTagName("ul")[0];
	dom.albumTitle = dom.photoalbum.getElementsByTagName("h1")[0];
	dom.albumEntryText = dom.PhotoLoading.getElementsByTagName("span")[0];
	dom.albumFirstLi = dom.albumList.getElementsByTagName("li")[0] || null;
	dom.albumImages = dom.albumList.getElementsByTagName("img");
	dom.selectImageText = dom.selectImage.getElementsByTagName("span")[0] || null;
	dom.camerasText = dom.camerasImage.getElementsByTagName("span")[0] || null;
	dom.upfileInput = dom.selectImage.getElementsByTagName("input")[0] || null;
	dom.selectEntries = [dom.selectImage, dom.PhotoLoading, dom.camerasImage];
	return dom;
}

/*文案节点写入：默认文案挂语言标记并跟随语言包，自定义文案原样写入并清掉标记*/
const applyLangText = function(node, key, isDefault, value, lang) {
	if (!node) return;
	if (isDefault && isFunction(node.setAttribute)) {
		node.setAttribute("data-shearphoto-lang", key);
		setTextIfChanged(node, translate(lang, key));
		return;
	}
	if (isFunction(node.getAttribute) && node.getAttribute("data-shearphoto-lang")) {
		node.removeAttribute("data-shearphoto-lang");
	}
	setTextIfChanged(node, value);
};

/*等待型提示: 标上语言 key(特效提示再记特效标识), 切换语言时同步刷新*/
const markPointLang = function(instance, key, effectSource) {
	const node = instance && instance._pointTextNode;
	if (!node || !isFunction(node.setAttribute)) return;
	node.setAttribute("data-shearphoto-lang", key);
	if (effectSource) node.setAttribute("data-shearphoto-lang-effect", effectSource);
	else if (isFunction(node.removeAttribute)) node.removeAttribute("data-shearphoto-lang-effect");
};

/*
 * 提示统一出口: 按实例语言取词 → SendUserMsg; 实例未单独设语言时自动回退全局语言。
 * mark=true 时同时给提示节点标上语言 key, 切换语言后同一条提示跟着刷新。
 * options 省略即错误提示默认值: 5 秒、speed 0、错误色、不收工具条; effect 配合 mark 记录特效标识。
 */
/*顶部错误提示统一入口：默认 5 秒，按需联动底部工具条显隐；静默时直接跳过*/
function showErrorTip(instance, text, tipMuted = false, duration = 5e3, hideBar = false) {
	if (tipMuted) return;
	instance.SendUserMsg(text, duration, 0, TIP_COLORS.error, "#fff", hideBar, hideBar);
}

function tipWithLang(instance, key, options = {}, tipMuted = false) {
	if (tipMuted) return;
	const text = instanceT(instance, key);
	instance.SendUserMsg(
		text,
		options.duration === undefined ? 5e3 : options.duration,
		options.position === undefined ? 0 : options.position,
		options.background || TIP_COLORS.error,
		"#fff",
		false,
		options.hideBar
	);
	if (options.mark) markPointLang(instance, key, options.effect);
}

/*等待提示统一入口：静默时直接继续；非静默先展示提示，回调在提示入场后执行；读取与特效处理共用*/
function withWaitTip(instance, tipMuted, key, delay, callback, args, effectSource) {
	if (tipMuted) {
		if (isFunction(callback)) callback();
		return;
	}
	instance.pointhandle(0, delay, instanceT(instance, key, args), 1, TIP_COLORS.wait, "#fff", callback);
	markPointLang(instance, key, effectSource);
}

/*HEIC 转码等待提示：地址下载与本地文件两条流程共用*/
function showHeicConvertingTip(instance, tipMuted) {
	tipWithLang(instance, "tip.heicConverting", { duration: 0, position: 1, background: TIP_COLORS.wait, hideBar: true, mark: true }, tipMuted);
}

/*编辑被拒绝：按需弹顶部提示，保存上下文额外上报 fail 钩子；始终返回 false*/
function denyEdit(instance, context, code, message, withTip) {
	if (withTip) instance.SendUserMsg(message, 1500, 1, TIP_COLORS.wait, "#fff", false);
	if (context === "save") instance.emitError("save", code, message);
	return false;
}

/*实例级提示文案：实例切换过语言时，动态提示也用自己的语言，不跟全局走*/
const instanceT = function(instance, key, args) {
	return translate(instance && instance._lang, key, args);
};
/*按实例语言取文案后统一上报 load / save 错误，复用 emitError 的 type/code/message/detail 约定*/
function emitLangError(instance, type, code, langKey, detail) {
	instance.emitError(type, code, instanceT(instance, langKey), detail);
}
/*实例错误文案: 带语言 key 的错误按实例语言重取, 其余沿用 error.message; 无错误用兜底 key 取词*/
const errorTextFor = function(instance, error, fallbackKey) {
	if (error && error.langKey) return instanceT(instance, error.langKey, error.langArgs) + (error.langTail || "");
	if (error && error.message) return error.message;
	return instanceT(instance, fallbackKey || "error.effect.load");
};
/*特效结果无法落地时的统一错误：普通图与 GIF 共用同一条文案*/
const effectUnsupportedError = function(instance) {
	return new Error(instanceT(instance, "error.effect.unsupportedThis"));
};
/*实例级特效名：同上，避免提示语言换了、特效名还是旧语言*/
const instanceEffectName = function(instance, id) {
	return effectName(id, instance && instance._lang);
};

/*选图提示：文案跟着语言包刷新；标上 key 后全局切换或实例切换都会同步；无任何可用入口时不弹*/
const showSourceTip = function(instance) {
	if (!instance.arg._hasSourceEntry) return;
	pointTip(instance, "info", instanceT(instance, "tip.chooseSource"));
	markPointLang(instance, "tip.chooseSource");
};

/*arg 上的 DOM 节点与样式引用映射: applyArgShortcuts 与 clearInstanceArgRefs 共用同一份字段清单*/
const ARG_DOM_REFS = {
	scope: "scope",
	relat: "relat",
	form: "smallbox",
	ImgMain: "ImgMain",
	ZoomDist: "ZoomDist",
	ZoomBar: "ZoomBar",
	to: "to",
	DashSvg: "dashSvg",
	DashRect: "dashRect",
	SelectBox: "SelectBox",
	Shearbar: "Shearbar",
	Effects: "Effects"
};
const ARG_STYLE_REFS = {
	ImgMainStyle: "ImgMain",
	FormStyle: "smallbox",
	RelatStyle: "relat",
	ScopeStyle: "scope"
};
const ARG_DOM_FIELDS = Object.keys(ARG_DOM_REFS);
const ARG_STYLE_FIELDS = Object.keys(ARG_STYLE_REFS);

/*相册弹窗标题与入口文案按语言刷新：初始化与 ImportAlbum 共用*/
function applyAlbumLangText(arg, dom, lang) {
	applyLangText(dom.albumTitle, "tip.albumPick", arg._albumTitleIsDefault, arg.albumTitle, lang);
	applyLangText(dom.albumEntryText, "ui.fromAlbum", arg._albumTextIsDefault, arg.albumText, lang);
}

/*截框边框初始化: false 关闭边框(隐藏动态虚线并清掉 CSS 边框); 0 保持动态虚线; 大于 0 使用静态边框*/
function applyCropBorder(arg) {
	const formStyle = arg.form.style;
	if (arg.cropBorder === false) {
		arg.DashSvg.style.display = "none";
		formStyle.border = "0";
		return;
	}
	if (!(arg.cropBorder > 0)) return;
	/*自定义边框模式下隐藏 svg 虚线，尺寸恢复 content-box 保持原有 formAllW 算法；
	  8 个拉伸手柄继续沿用 CSS 默认配色，不随边框颜色变化*/
	arg.DashSvg.style.display = "none";
	formStyle.webkitBoxSizing = formStyle.boxSizing = "content-box";
	formStyle.border = `${arg.cropBorder}px  ${arg.cropBorderStyle}  ${arg.cropBorderColor}`;
}

/*拉伸手柄尺寸 CSS 变量名统一一份，写入与移除共用*/
const CROP_HANDLE_STYLE_VARS = [
	"--shearphoto-handle-width",
	"--shearphoto-handle-height",
	"--shearphoto-handle-x",
	"--shearphoto-handle-y",
	"--shearphoto-handle-round-radius"
];

/*拉伸手柄宽高：写 CSS 变量，偏移按外框一半计算，保证宽高不等时手柄中心仍压在截框角/边线上；
  圆形截框下圆角半径按含 1px 描边的外框短边一半计算，保证四角和上下左右中点都是圆形/胶囊形*/
function applyCropHandleSize(arg) {
	const size = arg.cropHandleSize;
	const style = arg.form.parentNode.style;
	const width = size[0];
	const height = size[1];
	const vars = CROP_HANDLE_STYLE_VARS;
	style.setProperty(vars[0], width + "px");
	style.setProperty(vars[1], height + "px");
	style.setProperty(vars[2], -(width / 2 + CROP_HANDLE_BORDER) + "px");
	style.setProperty(vars[3], -(height / 2 + CROP_HANDLE_BORDER) + "px");
	style.setProperty(vars[4], Math.min(width, height) / 2 + CROP_HANDLE_BORDER + "px");
}

/*把常用节点与样式引用挂到 arg, 关闭特效时移除特效栏; 必须在 this.dom 赋值之后调用*/
function applyArgShortcuts(arg, dom, effectsOn) {
	/*四个入口文案节点统一走 applyLangText: 默认文案挂语言包标记, 自定义文案清标记并保留用户文本*/
	applyLangText(dom.selectImageText || dom.selectImage.getElementsByTagName("span")[0], "ui.pickImage", arg._selectImageTextIsDefault, arg.selectImageText);
	applyLangText(dom.camerasText || dom.camerasImage.getElementsByTagName("span")[0], "ui.takePhoto", arg._cameraTextIsDefault, arg.cameraText);
	applyAlbumLangText(arg, dom);
	for (let i = 0; i < ARG_DOM_FIELDS.length; i++) {
		const field = ARG_DOM_FIELDS[i];
		if (field === "Effects") continue;
		arg[field] = dom[ARG_DOM_REFS[field]];
	}
	/*常用节点的 style 引用只取一次，拖动/缩放时直接复用*/
	for (let j = 0; j < ARG_STYLE_FIELDS.length; j++) {
		const styleField = ARG_STYLE_FIELDS[j];
		arg[styleField] = dom[ARG_STYLE_REFS[styleField]].style;
	}
	arg.Effects = effectsOn ? dom.Effects : false;
	/*关闭特效时直接移除特效栏，避免页面上留下空白列和可点击节点*/
	if (!effectsOn) removeNode(dom.Effects);
}
/*销毁时摘掉插件写到用户配置对象上的 DOM 引用与特效节点索引，避免外部仍持有配置时拖住旧 DOM 和实例*/
function effectLinksOf(effects) {
	if (!effects) return [];
	if (!effects._spLinks && isFunction(effects.getElementsByTagName)) effects._spLinks = effects.getElementsByTagName("a");
	return effects._spLinks || [];
}

function clearInstanceArgRefs(arg) {
	if (!arg) return;
	const links = effectLinksOf(arg.Effects);
	for (let i = 0; i < links.length; i++) EFFECT_NODES.delete(links[i]);
	arg._spInstance = false;
	/*特效宽度缓存的 widget 是真实 DOM 节点，销毁时必须一并摘掉，避免用户配置继续拖住旧节点*/
	arg._spEffectsWidthWidget = false;
	arg._spEffectsWidthState = "";
	arg._spScopeOriginal = false;
	arg._spPreviewPercent = false;
	arg._spPreviewPixels = false;
	for (let i = 0; i < ARG_DOM_FIELDS.length; i++) {
		arg[ARG_DOM_FIELDS[i]] = false;
	}
	for (let i = 0; i < ARG_STYLE_FIELDS.length; i++) {
		arg[ARG_STYLE_FIELDS[i]] = false;
	}
}

/*特效面板链接：第一列是 StrEvent 标识，第二列是已本地化的标签*/
function buildEffectsMarkup() {
	let effectsHTML = "";
	for (let i = 0; i < EFFECT_SOURCES.length; i++) {
		const source = EFFECT_SOURCES[i][0];
		effectsHTML += '<a href="javascript:;" StrEvent="' + source + '"' + (i === 0 ? ' class="Aclick"' : "") + '>' + effectLabel(source) + "</a>";
	}
	return effectsHTML;
}

/*8 个拉伸手柄 HTML：初始化与跨断点需要拉伸时共用同一份结构*/
function buildStretchHandlesHTML(p) {
	return '<i class="shearphoto-handle shearphoto-h-br" id="' + p + 'BottomRight"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tr" id="' + p + 'TopRight"></i>' +
		'<i class="shearphoto-handle shearphoto-h-bl" id="' + p + 'Bottomleft"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tl" id="' + p + 'Topleft"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tm" id="' + p + 'Topmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-lm" id="' + p + 'leftmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-rm" id="' + p + 'Rightmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-bm" id="' + p + 'Bottommiddle"></i>';
}

/*插件主体 HTML: 只做字符串拼装, 返回值交给 buildDOM 写入 wrap*/
function buildWidgetHTML(arg, p, effectsHTML, albumHTML, imageAccept) {
	let html;
	const handlesHTML = hasStretchHandles(arg) ? buildStretchHandlesHTML(p) : "";
	html =
		'<div class="shearphoto-loading" id="' + p + 'loading" data-shearphoto-lang="ui.loading">' + t("ui.loading") + '</div>' +
		'<div class="shearphoto-root" id="' + p + 'root">' +
		'<div class="shearphoto-effects" id="' + p + 'Effects">' +
		'<strong class="shearphoto-effects-strong" data-shearphoto-lang="ui.effectsTitle">' + t("ui.effectsTitle") + '</strong>' + effectsHTML +
		'</div>' +
		'<div class="shearphoto-primary">' +
		'<div class="shearphoto-scope" id="' + p + 'main">' +
		'<div class="shearphoto-selectbox" id="' + p + 'SelectBox">' +
		'<a href="javascript:;" class="shearphoto-selectimage" id="' + p + 'selectImage">' +
		'<input type="file" name="upImg" accept="' + imageAccept + '" />' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		/*图片右上角带加号，表达“添加 / 选择图片”*/
		'<path d="M16 5h6"></path>' +
		'<path d="M19 2v6"></path>' +
		'<path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"></path>' +
		'<path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>' +
		'<circle cx="9" cy="9" r="2"></circle>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.selectImageText) + '</span>' +
		'</a>' +
		'<a href="javascript:;" class="shearphoto-photoloading" id="' + p + 'PhotoLoading">' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<rect x="6" y="2" width="16" height="16" rx="3"></rect>' +
		'<path d="M18 22H4a2 2 0 0 1-2-2V6"></path>' +
		'<circle cx="12" cy="8" r="2"></circle>' +
		'<path d="M22 13l-1.3-1.3a2 2 0 0 0-2.83 0L12.6 17"></path>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.albumText) + '</span>' +
		'</a>' +
		'<a href="javascript:;" class="shearphoto-camerasimage" id="' + p + 'camerasImage">' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>' +
		'<circle cx="12" cy="13" r="3.4"></circle>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.cameraText) + '</span>' +
		'</a>' +
		'</div>' +
		'<div class="shearphoto-relat" id="' + p + 'relat">' +
		'<div class="shearphoto-movebox">' +
		'<div class="shearphoto-smallbox" id="' + p + 'smallbox">' +
		'<svg class="shearphoto-dash" id="' + p + 'dashSvg" aria-hidden="true"><rect id="' + p + 'dashRect" x="0.5" y="0.5"></rect></svg>' +
		'</div>' +
		handlesHTML +
		'</div>' +
		'<img src="' + BLANK_IMAGE + '" class="shearphoto-bigimg" />' +
		'</div>' +
		'</div>' +
		'<div class="shearphoto-shearbar" id="' + p + 'Shearbar">' +
		'<a class="shearphoto-leftrotate" id="' + p + 'LeftRotate" href="javascript:;">' + rotateButtonIcon(true) + ' <span data-shearphoto-lang="ui.rotateLeft">' + t("ui.rotateLeft") + '</span></a>' +
		/*缩放条两侧的放大镜：左减号缩小，右加号放大*/
		'<div class="shearphoto-zoomgroup" id="' + p + 'ZoomGroup">' +
		'<a class="shearphoto-zoombtn shearphoto-zoomout" id="' + p + 'ZoomOut" href="javascript:;" title="' + t("ui.zoomOut") + '" aria-label="' + t("ui.zoomOut") + '" data-shearphoto-lang-title="ui.zoomOut" data-shearphoto-lang-aria="ui.zoomOut">' +
		zoomButtonIcon(false) +
		'</a>' +
		'<div class="shearphoto-zoomdist" id="' + p + 'ZoomDist">' +
		'<div class="shearphoto-zoomcentre"></div>' +
		'<div class="shearphoto-zoombar" id="' + p + 'ZoomBar"></div>' +
		'<span class="progress"></span>' +
		'</div>' +
		'<a class="shearphoto-zoombtn" id="' + p + 'ZoomIn" href="javascript:;" title="' + t("ui.zoomIn") + '" aria-label="' + t("ui.zoomIn") + '" data-shearphoto-lang-title="ui.zoomIn" data-shearphoto-lang-aria="ui.zoomIn">' +
		zoomButtonIcon(true) +
		'</a>' +
		'</div>' +
		'<a class="shearphoto-rightrotate" id="' + p + 'RightRotate" href="javascript:;">' + '<span data-shearphoto-lang="ui.rotateRight">' + t("ui.rotateRight") + '</span>' + rotateButtonIcon(false) + '</a>' +
		'<p class="shearphoto-psava">' +
		'<a class="shearphoto-againimg" id="' + p + 'againIMG" href="javascript:;" data-shearphoto-lang="ui.again">' + t("ui.again") + '</a>' +
		'<a class="shearphoto-saveshear" id="' + p + 'saveShear" href="javascript:;" data-shearphoto-lang="ui.save">' + t("ui.save") + '</a>' +
		'</p>' +
		'</div>' +
		'</div>' +
		'<div style="clear: both"></div>' +
		'</div>' +
		'<div class="shearphoto-photoalbum" id="' + p + 'photoalbum">' +
		'<h1>' + escapeAttribute(arg.albumTitle) + '</h1>' +
		'<i class="shearphoto-close" id="' + p + 'close"></i>' +
		'<ul>' + albumHTML + '</ul>' +
		'<span class="shearphoto-album-scroll" id="' + p + 'albumScroll"><i></i></span>' +
		'</div>' +
		'<dialog class="shearphoto-cambox" id="' + p + 'CamBox">' +
		'<div class="shearphoto-cam-head">' +
		'<strong class="shearphoto-cam-title" data-shearphoto-lang="ui.camera">' + t("ui.camera") + '</strong>' +
		'<a href="javascript:;" class="shearphoto-camclose" id="' + p + 'camClose" title="' + t("ui.close") + '" data-shearphoto-lang-title="ui.close">×</a>' +
		'</div>' +
		'<div class="shearphoto-cam-stage">' +
		'<div class="shearphoto-camflash" id="' + p + 'CamFlash"></div>' +
		'<div class="shearphoto-cam-status" id="' + p + 'camStatus">' +
		'<i class="shearphoto-cam-spinner"></i>' +
		'<span data-shearphoto-lang="ui.camStarting">' + t("ui.camStarting") + '</span>' +
		'</div>' +
		'</div>' +
		'<div class="shearphoto-cambar">' +
		'<a href="javascript:;" class="shearphoto-setcam" id="' + p + 'setCam" data-shearphoto-lang="ui.switchCamera">' + t("ui.switchCamera") + '</a>' +
		'<a href="javascript:;" class="shearphoto-camok" id="' + p + 'CamOk" title="' + t("ui.camera") + '" data-shearphoto-lang-title="ui.camera"><span class="shearphoto-camok-inner"></span></a>' +
		'<span class="shearphoto-cam-spacer"></span>' +
		'</div>' +
		'</dialog>';

	return html;
}
/*--------------------------DOM 组装(buildDOM 拆分)结束-------------------------------------------------------------------------------*/

/*init 里的非中文语言包：等插件初始化完成后再加载，加载完再全局切换；不传或已注册时什么都不做；
  外挂 URL 语言包加载失败时回退中文，其他实例已切到更新语言时不再覆盖*/
function applyInitLang(instance, arg) {
	const code = normalizeLangRef(arg.lang);
	if (!code) return;
	/*参数归一化阶段已同步切过且字典未变时直接复用; ready 内补注册或覆盖字典时仍需应用*/
	const syncCode = resolveLangCodeSync(code);
	if (syncCode) {
		if (syncCode === currentLang && (langWriteSeq[syncCode] || 0) === currentLangSeq) return;
		shearphoto.setLang(syncCode);
		return;
	}
	/*异步语言包加载完成前实例已销毁、切换语言或 init.lang 变化时不得反覆盖*/
	const token = instance._langToken;
	const request = langGlobalRequest = langGlobalRequest + 1;
	const finish = function(actualCode) {
		if (request !== langGlobalRequest) return;
		if (instance._destroyed || instance._langToken !== token || normalizeLangRef(instance.arg.lang) !== code) return;
		shearphoto.setLang(actualCode);
	};
	loadLangCode(code).then(function(actualCode) {
		finish(actualCode);
	}, function() {
		finish("zh");
	});
}

/*根节点显隐统一入口：初始化、静默导入、进入编辑区与失败回初始界面共用；已销毁实例不再操作旧节点*/
function setInstanceRootVisible(instance, visible) {
	if (instance._destroyed) return;
	const root = instance.dom && instance.dom.root;
	setStyleIfChanged(root, "visibility", visible ? "visible" : "hidden");
}

/*插件加载完毕：先触发 ready 事件，再执行 init 里的 ready 回调，参数都是实例本身；回调异常不影响初始化，回调内销毁实例后不再继续*/
function fireReady(instance, arg) {
	notifyEventAndHook(instance, "ready", arg.ready, instance);
}

/*导入图片 load 事件通知：统一走事件 + option 回调派发，原样透传 load 回调参数 (image, event)*/
function fireLoadImgEve(instance, image, event) {
	notifyEventAndHook(instance, "loadImgEve", instance.arg.loadImgEve, image, event);
}

/*初始化参数归一化: defaults 合并、类型归一、入口文案与移动端默认值; 返回同一个 arg*/
function normalizeInitOptions(arg) {
	const defaults = shearphoto.defaults;
	let containerWidth;
	let rawImageTypes;
	let excludeWildcard;
	let entryConfig;
	const defaultKeys = Object.keys(defaults);
	for (let i = 0; i < defaultKeys.length; i++) {
		const key = defaultKeys[i];
		if (arg[key] === undefined) {
			arg[key] = defaults[key];
		}
	}
	/*统一 imageTypes / excludeImageTypes 配置，最终白名单 = 支持类型 - 排除类型*/
	/*空数组是一次显式配置, 表示所有类型都被排除; normalizeImageTypes 会把它归一成 false(全部允许),
	  这里必须保留空数组语义，否则 imageTypes: [] 会反向放开所有类型*/
	rawImageTypes = arg.imageTypes;
	arg.imageTypes = normalizeImageTypes(arg.imageTypes);
	if (isArray(rawImageTypes) && rawImageTypes.length === 0) {
		arg.imageTypes = [];
	}
	excludeWildcard = hasImageTypeWildcard(arg.excludeImageTypes);
	arg.excludeImageTypes = normalizeImageTypes(arg.excludeImageTypes);
	if (excludeWildcard) {
		arg.imageTypes = [];
	} else if (arg.excludeImageTypes) {
		arg.imageTypes = subtractImageTypes(arg.imageTypes === false ? DEFAULT_UP_TYPES : arg.imageTypes, arg.excludeImageTypes);
	}
	arg.mode = normalizeLowerText(arg.mode) === "magnifier" ? "magnifier" : "crop";
	/*saveImgDimension：裁剪模式必填；放大镜模式禁用保存，可省略，统一补 [0] 占位*/
	if (arg.mode === "magnifier") {
		if (arg.saveImgDimension == null) arg.saveImgDimension = [0];
	} else if (
		(isNumber(arg.saveImgDimension) && (!isFiniteNumber(arg.saveImgDimension) || arg.saveImgDimension < 0)) ||
		(isString(arg.saveImgDimension) && trimText(arg.saveImgDimension) === "") ||
		(isArray(arg.saveImgDimension) && arg.saveImgDimension.length === 0) ||
		(!isNumber(arg.saveImgDimension) && !isString(arg.saveImgDimension) && !isArray(arg.saveImgDimension))
	) {
		throw langError("error.init.saveImgDimension");
	}
	arg.saveImgDimension = normalizeSaveImgDimension(arg.saveImgDimension);
	arg.loadImgZip = normalizeLoadImgZip(arg.loadImgZip);
	arg.autoLoadImg = trimText(normalizeStringOption(arg.autoLoadImg, "autoLoadImg"));
	/*最大档基准: 只接受 output / native, 其它值回退 defaults.baseTier*/
	if (arg.baseTier !== "output" && arg.baseTier !== "native") arg.baseTier = defaults.baseTier;
	/*特效与裁剪顺序: 只接受 crop-first / effect-first, 其它值回退 defaults.effectCropOrder*/
	arg.effectCropOrder = normalizeEffectCropOrder(arg.effectCropOrder, defaults.effectCropOrder);
	arg.saveImgQuality = normalizeUnitRange(arg.saveImgQuality, defaults.saveImgQuality);
	arg.selectImgSize = normalizePositiveNumber(arg.selectImgSize, "selectImgSize");
	arg.proportional = normalizeProportional(arg.proportional);
	arg.preview = normalizePreview(arg.preview);
	/*mobilePreview: auto / true 跟随全局 preview; 未设置时用 defaults(默认 false, 关闭移动端预览); 其它值按移动端自己的预览配置解析*/
	if (isMobilePreviewAuto(arg.mobilePreview)) {
		arg.mobilePreview = "auto";
	} else if (arg.mobilePreview === null) {
		arg.mobilePreview = defaults.mobilePreview;
	} else if (arg.mobilePreview !== false) {
		arg.mobilePreview = normalizePreview(arg.mobilePreview);
	}
	arg.min = normalizePositiveNumber(arg.min, "min");
	arg.max = normalizeMaxValue(arg.max);
	if (isNumber(arg.max) && arg.max < arg.min) arg.max = arg.min;
	arg.mobileBreakpoint = normalizePositiveNumber(arg.mobileBreakpoint, "mobileBreakpoint");
	arg.forceDevice = normalizeForceDevice(arg.forceDevice);
	arg.cropBorder = normalizeBorder(arg.cropBorder);
	arg.cropHandleSize = normalizeCropHandleSize(arg.cropHandleSize);
	arg.maskBgOpacity = normalizeUnitRange(arg.maskBgOpacity, defaults.maskBgOpacity);
	arg.maskBgColor = normalizeColorOption(arg.maskBgColor, "maskBgColor");
	arg.cropBgColor = normalizeColorOption(arg.cropBgColor, "cropBgColor");
	arg.bgStyle = normalizeBgStyle(arg.bgStyle);
	arg.cursor = isPlainObject(arg.cursor) ? arg.cursor : defaults.cursor;
	arg.previewSource = normalizePreviewSource(arg.previewSource);
	arg.cropBorderStyle = normalizeStringOption(arg.cropBorderStyle, "cropBorderStyle");
	arg.cropBorderColor = normalizeStringOption(arg.cropBorderColor, "cropBorderColor");
	/*编辑区尺寸只归一化一次; PC / 移动端四参数共用同一套 auto / 百分比 / 数字规则*/
	arg.scopeWidth = normalizeScopeSize(arg.scopeWidth, "scopeWidth");
	arg.scopeHeight = normalizeScopeSize(arg.scopeHeight, "scopeHeight");
	arg.mobileScopeWidth = normalizeScopeSize(arg.mobileScopeWidth, "mobileScopeWidth");
	arg.mobileScopeHeight = normalizeScopeSize(arg.mobileScopeHeight, "mobileScopeHeight");
	/*特效栏宽度: auto 由内容自动撑开, 数字为像素, 百分比以容器宽度为基准*/
	arg.effectsWidth = normalizeScopeSize(arg.effectsWidth, "effectsWidth");
	/*特效栏开关: PC 读 isEffects; 移动端 mobileIsEffects 为 auto 时跟随 isEffects*/
	arg.isEffects = arg.isEffects !== false;
	arg.mobileIsEffects = normalizeAutoBool(arg.mobileIsEffects, "auto");
	/*记录原始尺寸，窗口变化时据此重新计算，避免百分比被反复解析成像素*/
	if (arg._spBaseWidth === undefined) {
		writeScopeDimensions(arg, arg.scopeWidth, arg.scopeHeight, arg.mobileScopeWidth, arg.mobileScopeHeight);
		arg._spBasePreview = clonePreview(arg.preview);
	}
	/*视口尺寸一次 pass 只读一次, resolve / isMobile 共用*/
	const viewportSize = readViewportSize();
	const mobileLayout = isMobileLayout(arg, viewportSize);
	/*容器宽度只读一次，避免重复触发样式计算：
	  百分比/auto 宽度取容器可用布局宽度(clientWidth 口径, 不含滚动条、不被组件外框撑大)*/
	containerWidth = getScopeContainerWidth(arg, null, mobileLayout);
	/*特效栏宽度只解析一次; auto 先记 0, 等特效栏渲染后按实际内容宽度测量;
	   宽度上限为容器宽度的 20%，超出部分由 CSS 省略号截断*/
	arg._spEffectsWidth = arg.effectsWidth === "auto" ? 0 :
		clampEffectsWidth(resolveScopeValue(arg.effectsWidth, containerWidth), containerWidth);
	/*初始选图界面没有特效区和预览区：宽高按容器宽度解析并收进容器宽度上限*/
	const initialBase = containerWidth || readLayoutViewportWidth();
	const initialSize = resolveResponsiveScopeSize(arg, mobileLayout, initialBase);
	arg.scopeWidth = initialSize.width;
	arg.scopeHeight = initialSize.height;
	arg.mobileUI = mobileLayout;
	/*界面语言: 先收口为去空白字符串; 已注册(含 zh)同步切换, 未注册的语言包(含外挂 URL)等 init 完成后再加载*/
	arg.lang = normalizeLangRef(normalizeStringOption(arg.lang, "lang"));
	const initialLang = resolveLangCodeSync(arg.lang);
	if (initialLang) shearphoto.setLang(initialLang);
	arg.uploadUrl = trimText(normalizeStringOption(arg.uploadUrl, "uploadUrl"));
	arg.pluginUrl = normalizeStringOption(arg.pluginUrl, "pluginUrl") || defaults.pluginUrl;
	arg.localSave = !!arg.localSave;
	arg.saveTimeout = normalizeNonNegativeNumber(arg.saveTimeout, "saveTimeout");
	arg.saveImgType = normalizeSaveImgType(arg.saveImgType) || normalizeSaveImgType(defaults.saveImgType);
	/*三个入口的文案与显隐：文案就写在原来的显隐参数里，保持参数数量不变*/
	const defaultSelectText = t("ui.pickImage");
	assignEntryConfig(arg, "selectImage", "selectImageText", "_selectImageTextIsDefault", arg.selectImage, defaultSelectText);
	const defaultCameraText = t("ui.takePhoto");
	assignEntryConfig(arg, "camera", "cameraText", "_cameraTextIsDefault", arg.camera, defaultCameraText);
	const defaultAlbumText = t("ui.fromAlbum");
	const defaultAlbumTitle = t("tip.albumPick");
	entryConfig = normalizeAlbumConfig(arg.album, defaultAlbumText, defaultAlbumTitle);
	arg.album = entryConfig.list;
	arg.albumShow = entryConfig.show;
	arg.albumText = entryConfig.text;
	/*记录文案是否来自默认值：之后 ImportAlbum 换列表时要按当前语言重刷，不能写回初始化时的中文*/
	arg._albumTextIsDefault = entryConfig.text === defaultAlbumText;
	/*弹窗标题并入 album 配置，不再单独占用顶层参数*/
	arg.albumTitle = entryConfig.title;
	arg._albumTitleIsDefault = entryConfig.title === defaultAlbumTitle;
	arg.hideSaveAndAgain = !!arg.hideSaveAndAgain;
	arg.hideRotateAndZoom = !!arg.hideRotateAndZoom;
	arg.isStretchCrop = arg.isStretchCrop !== false;
	/*null 兼容旧写法 auto；其它非 true/false/auto 脏值回退默认 false，不能误判为开启*/
	arg.mobileIsStretchCrop = arg.mobileIsStretchCrop === null ? "auto" :
		normalizeAutoBool(arg.mobileIsStretchCrop, defaults.mobileIsStretchCrop);
	arg.mobilePinch = arg.mobilePinch !== false;
	arg.isTouch = arg.isTouch !== false;
	arg.isExternalApiTip = !!arg.isExternalApiTip;
	arg.roundCrop = !!arg.roundCrop;
	arg.mobileRoundCrop = normalizeAutoBool(arg.mobileRoundCrop, defaults.mobileRoundCrop);
	arg.mobilePreviewRound = normalizeAutoBool(arg.mobilePreviewRound, defaults.mobilePreviewRound);
	return arg;
}

/*bindUI 第 1 段：按 hide* 参数移除节点，设置起始步骤*/
function prepareUI(instance) {
	const arg = instance.arg;
	const dom = instance.dom;
	/*按参数先移除不需要的节点，后续绑定遇到空节点由 on 统一跳过*/
	if (arg.hideSaveAndAgain) {
		/*按钮外层容器只包含这两个按钮，整块移除避免留下空白占位*/
		removeNode(dom.saveShear.parentNode);
		addClass(dom.Shearbar, "shearphoto-shearbar-no-save");
		dom.againIMG = dom.saveShear = null;
	}
	if (arg.hideRotateAndZoom) {
		removeNode(dom.LeftRotate);
		removeNode(dom.RightRotate);
		/*整组移除，放大镜按钮不能单独留在工具栏里*/
		removeNode(dom.ZoomGroup);
		addClass(dom.Shearbar, "shearphoto-shearbar-no-rotate");
		dom.LeftRotate = dom.RightRotate = dom.ZoomGroup = dom.ZoomOut = dom.ZoomIn = dom.ZoomDist = dom.ZoomBar = null;
		arg.ZoomDist = arg.ZoomBar = false;
	}
	/*放大镜模式禁用保存：未隐藏的保存按钮也标记为不可用，避免界面看起来可点却没有反馈*/
	if (arg.mode === "magnifier" && dom.saveShear) {
		dom.saveShear.setAttribute("aria-disabled", "true");
		dom.saveShear.tabIndex = -1;
		dom.saveShear.style.pointerEvents = "none";
		dom.saveShear.style.opacity = "0.55";
	}
	/*两组工具栏节点都删掉时，外层空工具栏也一并从 DOM 移除*/
	if (arg.hideSaveAndAgain && arg.hideRotateAndZoom) removeNode(dom.Shearbar);
}

/*bindUI 第 2 段：保存、左右旋转、缩放、重来的工具条事件*/
function bindToolbar(instance) {
	const this_ = instance;
	const arg = instance.arg;
	const dom = instance.dom;
	const bindClick = function(node, method, arg1) {
		instance.addEvent(node, "click", function() {
			callUiApi(this_, method, arg1);
		});
	};
	/*放大镜模式不绑定保存按钮，从 UI 入口就断开后端提交链路*/
	if (arg.mode !== "magnifier") bindClick(dom.saveShear, this_.SendServer, arg.extraParams);
	bindClick(dom.LeftRotate, this_.Rotate, "left");
	bindClick(dom.RightRotate, this_.Rotate, "right");
	bindClick(dom.ZoomOut, this_.Zoom, 1 / 1.2);
	bindClick(dom.ZoomIn, this_.Zoom, 1.2);
	instance.addEvent(dom.againIMG, "click", function() {
		if (this_._saving) return;
		callUiApi(this_, this_.again);
		pointTip(this_, "info", instanceT(this_, "tip.cancelled"));
	});

}

/*bindUI 第 3 段：选图上传器*/
function createUploader(instance) {
	const this_ = instance;
	const arg = instance.arg;
	const dom = instance.dom;
	let up;
	let upfileInput;
	/*直接从选图节点取 input, 不依赖 HTMLFormElement 命名属性, 避免部分 Safari 表单控件解析差异*/
	upfileInput = dom.upfileInput || (dom.selectImage && dom.selectImage.getElementsByTagName
		? dom.selectImage.getElementsByTagName("input")[0]
		: null);
	up = instance.up = new shearphoto.frameUpImg({
		upfile: upfileInput,
		accept: getImageAccept(arg.imageTypes),
		instance: this_,
		erro: function(msg) {
			this_.pointhandle(3e3, 10, msg, 0, TIP_COLORS.error, "#fff");
		},
		fileClick: function() {
			this_.pointhandle(-1);
		}
	});
	up.run();
	/*隐藏的文件输入不接收鼠标事件，避免浏览器显示原生“没有选择任何文件”提示；点击按钮时代为唤起选择器*/
	instance.addEvent(dom.selectImage, "click", function(event) {
		if (!up.upfile || event.target === up.upfile) return;
		up.upfile.click();
	});

	return up;
}

/*拍照弹窗优先进入顶层: dialog.showModal 不受父级 z-index / transform 影响, 确保不会被页面内容盖住*/
function showCameraBox(box) {
	if (!box) return;
	box.style.display = "";
	if (isFunction(box.showModal)) {
		if (box.open) return;
		try {
			box.showModal();
			return;
		} catch (error) {
			/*showModal 异常（嵌套 dialog 等）时降级为普通弹层，确保拍照界面能打开*/
		}
	}
	/*不支持 dialog 的老浏览器降级为普通弹层，仍用最高层级兜底*/
	addClass(box, "shearphoto-cam-fallback");
	box.style.display = "block";
}

/*关闭拍照弹窗: dialog 走原生 close, 失败或降级模式都强制隐藏*/
function hideCameraBox(box) {
	if (!box) return;
	if (isFunction(box.close)) {
		if (box.open) {
			try {
				box.close();
				return;
			} catch (error) {
				box.removeAttribute("open");
			}
		} else if (!hasClass(box, "shearphoto-cam-fallback")) {
			return;
		}
	}
	removeClass(box, "shearphoto-cam-fallback");
	box.style.display = "none";
}

/*摄像头启动状态：启动中在预览区显示提示并禁用快门，首帧就绪后才允许拍照*/
function setCameraBusy(instance, busy) {
	const dom = instance.dom;
	if (!dom) return;
	const status = dom.camStatus;
	const shutter = dom.CamOk;
	toggleClass(status, "shearphoto-cam-on", busy);
	toggleClass(shutter, "shearphoto-cam-busy", busy);
}

/*释放当前相机流与预览，不改变拍照弹窗显隐；重复打开入口时先调用它*/
function releaseCamera(instance) {
	const camera = instance.camera;
	instance.camera = null;
	try {
		if (camera) camera.close();
	} finally {
		/*相机已释放，启动态必须复位，下次打开才是“正在启动摄像头”*/
		setCameraBusy(instance, false);
	}
}

/*相机打开/切换失败统一处理：取消码静默收尾，其余关闭弹窗并提示*/
function reportCameraError(instance, err, key, fallbackKey, duration, hideBar) {
	if (err.code === CAMERA_CANCEL_CODE) return;
	instance.closeCamera();
	showErrorTip(instance, instanceT(instance, key) + errorTextFor(instance, err, fallbackKey), false, duration, hideBar);
}

/*相机启动/切换统一收口：先置忙，成功复位忙状态，失败走统一错误提示*/
function startCameraTask(instance, start, errorKey, fallbackKey, duration, hideBar) {
	setCameraBusy(instance, true);
	let settled = false;
	const done = function(err) {
		if (settled) return;
		settled = true;
		if (instance._destroyed) return;
		if (err) {
			reportCameraError(instance, err, errorKey, fallbackKey, duration, hideBar);
			return;
		}
		setCameraBusy(instance, false);
	};
	try {
		start(done);
	} catch (error) {
		/*启动/切换摄像头同步抛错时走统一失败清理，避免忙状态卡死且流未释放*/
		done(error || new Error());
	}
}

/*bindUI 第 4 段：拍照入口与无摄像头环境兜底*/
function bindCameraUI(instance, up) {
	const arg = instance.arg;
	const dom = instance.dom;
	/*非安全环境(如局域网 HTTP 的手机)没有 getUserMedia,
	手机 / 平板等触屏设备用带 capture 的文件输入直接盖在拍照按钮上，真实点击唤起系统相机；
	Windows 桌面浏览器不认 capture 属性, 统一按桌面处理, HTTP 下直接隐藏拍照入口*/
	const noCamera = window.isSecureContext === false || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia,
		isTouch = (isCoarsePointer(window) || (navigator.maxTouchPoints || 0) > 0) && !/Windows/i.test(navigator.userAgent || ""),
		/*桌面摄像头固定输出 JPEG; 最终白名单不含 JPEG 时入口无可用结果, 直接隐藏*/
		cameraTypeBlocked = arg.imageTypes && !arg.imageTypes.includes("jpeg");
	if (arg.camera === false) {
		/*主动关闭拍摄照片功能*/
		dom.camerasImage.style.display = "none";
	} else if (noCamera && isTouch) {
		const camInput = document.createElement("input");
		camInput.type = "file";
		/*可选类型与内置选图保持一致，同样跟随 imageTypes*/
		/*imageAccept 是 buildDOM 的局部变量，这里必须重新计算，否则 HTTP + 触摸设备
		  (真实 iPhone 局域网访问)会在此处抛 ReferenceError, init 永远停在加载层*/
		camInput.accept = getImageAccept(arg.imageTypes);
		camInput.setAttribute("capture", "environment");
		camInput.setAttribute("name", "CamFile");
		camInput.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:3;";
		instance.addEvent(camInput, {
			click: function(e) {
				hideAlbum(instance);
				e.stopPropagation && e.stopPropagation();
			},
			change: function() {
				if (camInput.files && camInput.files.length) {
					up.Upsubmit(camInput);
				}
				camInput.value = "";
			}
		});
		dom.camerasImage.appendChild(camInput);
		instance.camInput = camInput;
	} else if (noCamera || cameraTypeBlocked) {
		/*桌面端 HTTP 无法调用摄像头，或当前类型限制不接受 JPEG 拍照结果*/
		dom.camerasImage.style.display = "none";
	}
	if (arg.selectImage === false) {
		/*主动关闭选择照片功能*/
		dom.selectImage.style.display = "none";
	}

	return noCamera;
}

/*bindUI 第 5 段：相册滚动、入口、相册/拍照弹窗事件*/
function bindAlbumUI(instance, noCamera) {
	const this_ = instance;
	const dom = instance.dom;
	const albumList = dom.albumList,
		albumScroll = dom.albumScroll,
		albumThumb = albumScroll && albumScroll.getElementsByTagName("i")[0];
	/*移动端系统滚动条默认隐藏，用自定义轨道/滑块保证相册始终能看出可滚动*/
	instance._updateAlbumScroll = function() {
		if (!albumList || !albumScroll || !albumThumb) return;
		const scrollable = albumList.scrollHeight - albumList.clientHeight;
		let trackH;
		let thumbH;
		let maxTop;
		if (scrollable <= 1) {
			setStyleIfChanged(albumScroll, "display", "none");
			return;
		}
		setStyleIfChanged(albumScroll, "display", "block");
		trackH = albumScroll.clientHeight;
		if (!(trackH > 0)) return;
		thumbH = Math.max(24, Math.round(trackH * albumList.clientHeight / albumList.scrollHeight));
		setStyleIfChanged(albumThumb, "height", thumbH + "px");
		maxTop = Math.max(0, trackH - thumbH);
		setStyleIfChanged(albumThumb, "top", Math.round(albumList.scrollTop / scrollable * maxTop) + "px");
	};
	if (albumList) instance.addEvent(albumList, "scroll", instance._updateAlbumScroll);
	bindAlbumItems(this_);
	/*相册初始为关闭态: 写入内联 display, 让显隐判断统一按同一状态处理*/
	hideAlbum(this_);
	/*相册列表为空时隐藏相册入口，剩余入口由 CSS 弹性布局自动居中*/
	syncAlbumEntry(this_);
	instance.addEvent(dom.PhotoLoading, "click", function() {
		this_.closeCamera();
		setStyleIfChanged(dom.photoalbum, "display", "block");
		refreshAlbumView(this_);
	});
	instance.addEvent(dom.close, "click", function() {
		hideAlbum(this_);
	});
	/*打开拍照弹窗并启动摄像头：入口点击与拍照失败后的自动重试共用同一流程*/
	const openCameraView = function() {
		hideAlbum(this_);
		/*重复点击拍照入口时先释放旧流，但保持弹窗打开，避免 close/showModal 事件竞态*/
		releaseCamera(this_);
		showCameraBox(dom.CamBox);
		this_.camera = new shearphoto.Camera(dom.CamFlash, {
			width: 1920,
			height: 1440,
			quality: 0.95
		});
		/*摄像头启动完成前不允许拍照，预览区同时提示“正在启动摄像头”；失败提示并关闭弹窗*/
		startCameraTask(this_, function(done) {
			this_.camera.open(done);
		}, "error.cam.open", "error.cam.openFailed", 5e3, true);
	};
	/*拍照结果统一收口：成功进入裁剪管线；失败提示并自动重开相机，用户可直接重拍*/
	const finishShot = function(loadToken, shot) {
		if (!isLoadCurrent(this_, loadToken)) return;
		const source = shot && shot.blob;
		if (!source) {
			tipWithLang(this_, "error.cam.capture", { duration: 3e3 });
			/*弹窗已随快门关闭；仍停在选图流程且没有新相机会话时才重开，避免打断后续操作*/
			if (!this_.camera) openCameraView();
			return;
		}
		this_.loadCapturedImage(source);
	};
	instance.addEvent(dom.camerasImage, "click", function() {
		if (noCamera) {
			/*移动端由上面的相机输入框接管；桌面端 HTTP 无法调用摄像头，给出明确提示*/
			if (this_.camInput) {
				this_.camInput.click();
			} else {
				tipWithLang(this_, "error.cam.insecure", { duration: 6e3, hideBar: true });
			}
			return;
		}
		openCameraView();
	});
	instance.addEvent(dom.CamOk, "click", function() {
		const loadToken = this_._loadToken;
		/*首帧未到时拍照只会得到黑图，这里直接忽略*/
		if (!this_.camera || !this_.camera.ready) return;
		/*snapBlob 同步抓取当前帧后异步编码; 直接产出 Blob, 避免 dataURL 大字符串与二次转 Blob*/
		const shotTask = this_.camera.snapBlob();
		this_.closeCamera();
		shotTask.then(function(shot) {
			finishShot(loadToken, shot);
		}, function() {
			finishShot(loadToken, false);
		});
	});
	instance.addEvent(dom.setCam, "click", function() {
		if (!this_.camera) return;
		/*切换摄像头要重新启动，期间同样禁止拍照*/
		startCameraTask(this_, function(done) {
			this_.camera.switchCamera(done);
		}, "error.cam.switch", "error.cam.switch", 3e3, false);
	});
	const closeCameraBox = function() {
		this_.closeCamera();
	};
	instance.addEvent(dom.camClose, "click", closeCameraBox);
	/*Esc 取消时立即释放; dialog 的 close 事件异步到达, 若期间弹窗已重新打开则忽略迟到的关闭*/
	instance.addEvent(dom.CamBox, {
		cancel: closeCameraBox,
		close: function() {
			if (dom.CamBox && dom.CamBox.open) return;
			closeCameraBox();
		}
	});
	/*页面隐藏/卸载时关闭摄像头弹窗并释放流，回来后从选图界面重新进入*/
	if (this_.arg.camera !== false && !noCamera) {
		instance.addEvent(document, "visibilitychange", function() {
			if (document.visibilityState === "hidden") this_.closeCamera();
		});
		instance.addEvent(window, "pagehide", function() {
			this_.closeCamera();
		});
	}

}

/*载图解码完成：进入编辑界面并显示图片，显示完成后再触发 afterLoad 钩子。
  截框预设、单图遮罩、预览、拖拽组件、工具栏与首次响应式布局都在这里，
  run 的 onload 只负责令牌校验与来源替换*/
function enterEditStage(instance, arg, image, relatImgUrl, done, loadToken, skipAfterLoad, tipMuted) {
	const hoverHandler = instance._magnifierHoverHandler;
	replaceMainImageSource(arg, relatImgUrl);
	instance.ImgScales = StageGeometry.scale(image.width, image.height);
	const imageSize = imagePixelSize(image);
	/*未压缩单图模式：原图尺寸 = 解码尺寸；双图模式已有探测尺寸，不覆盖*/
	if (!hasValidSize(instance.HTML5.originalWidth, instance.HTML5.originalHeight)) {
		instance.HTML5.originalWidth = imageSize[0];
		instance.HTML5.originalHeight = imageSize[1];
	}
	/*GIF 未走压缩探测时从当前原图补齐；压缩 GIF 已在探测阶段记下原图尺寸，保留不被预览尺寸覆盖*/
	if ((instance._gifSource || instance._gifRemoteUrl) && !hasValidSize(instance._gifOriginalWidth, instance._gifOriginalHeight)) {
		instance._gifOriginalWidth = imageSize[0];
		instance._gifOriginalHeight = imageSize[1];
	}
	instance.min = arg.min;
	instance.BoxW = arg.scope.offsetWidth;
	instance.BoxH = arg.scope.offsetHeight;
	/*MaxMinLimit 读的是图片元素的 width / height, 实例作为第二个参数传入*/
	instance.MaxMinLimit.call(image, instance);
	instance.cropBorder = borderWidthOf(arg);
	instance.Mdouble = StageGeometry.borderDouble(instance.cropBorder);
	/*百分比宽高按当前截图区宽度换算并夹紧；纯数字配置走原固定像素逻辑*/
	const preset = resolveResponsiveCropSize(arg, instance.BoxW, instance.BoxH, instance.ImgWidth, instance.ImgHeight, instance.min) ||
		resolveCropPreset(arg.proportional, instance.BoxW);
	let W;
	let H;
	W = CropBox.inner(preset[0], instance.Mdouble);
	H = CropBox.inner(preset[1], instance.Mdouble);
	instance.formW = W = Math.round(W);
	instance.formH = H = Math.round(H);
	instance.formAllW = CropBox.outer(W, instance.Mdouble);
	instance.formAllH = CropBox.outer(H, instance.Mdouble);
	setPreviewWH(instance, instance.artworkW, instance.artworkH);
	instance.formParent = arg.form.offsetParent;
	setCropBoxVisible(instance, arg.mode !== "magnifier");
	/*图片已载入且截框已显示，按当前模式 cursor 配置写入手势光标*/
	applyInstanceCursor(arg, resolveModeCursor(arg));
	/*未生成拉伸手柄时不进入拉伸触点事件绑定*/
	if (instance._hasStretchHandles !== false) instance.et();
	resetCropHookState(instance);
	/*初始布框会多次调用 MovePhoto, 先静默, 到 ResponsiveLayout 后再统一通知一次*/
	instance._cropQuiet = true;
	instance.setinitial(arg);
	/*进入编辑状态才显示单图遮罩*/
	setCropMaskActive(instance, true);
	/*记录当前预览图地址, 断点切换重建预览节点时直接复用, GIF / 特效后的地址也不会丢*/
	instance._previewImgUrl = relatImgUrl;
	/*预览 DOM 延迟到真正载图后创建; PC 用全局 preview, 移动端按 mobilePreview 覆盖后的配置解析*/
	if (!instance._preview.dom) {
		const mobileLayout = !!arg.mobileUI;
		const previewBase = previewBaseFor(arg, mobileLayout);
		if (hasPreviewBase(previewBase)) {
			const previewWidget = widgetOf(instance);
			/*百分比预览按稳定布局宽度算基准，容器布局只测一次，结果同时给预览基准和兜底宽度复用*/
			const containerInfo = measureContainerLayoutWidth(arg.container, previewWidget);
			const layoutWidth = previewPercentFlag(instance, previewBase) ?
				measureLayoutWidth(containerInfo, mobileLayout) : 0;
			const previewLayoutWidth = layoutWidth > 0 ? layoutWidth :
				getScopeContainerWidth(arg, previewWidget, mobileLayout, containerInfo);
			/*复用预览像素缓存；只拷贝一份供本轮建 DOM，避免改到缓存结果*/
			const previewPixels = previewPixelsCache(instance, previewBase, previewLayoutWidth);
			if (previewPixels.length > 0) {
				arg.preview = clonePreview(previewPixels);
				instance._preview.run(arg, instance);
			} else {
				arg.preview = [];
			}
		} else {
			arg.preview = [];
		}
		instance._previewBase = previewBase;
	}
	/*预览关闭时没有预览 DOM, 不调用 open_ 做中间态布局, 后续 ResponsiveLayout 统一同步宽度*/
	if (instance._preview.dom) {
		/*run 进入编辑态前已复位 rotate=0，初始预览状态直接复用共享构造器*/
		const previewState = previewStateFor(instance, true);
		previewState.left = false;
		previewState.top = false;
		applyPreviewContentState(previewState, instance, undefined, relatImgUrl);
		instance._preview.handle(previewState, true, arg);
	}
	const str = instance.MoveDiv = new shearphoto.MoveDiv();
	str._size_(arg.relat);
	str.HTML5 = instance.HTML5;
	str.run({
		to: new Array(arg.form),
		form: instance.formParent,
		isTouch: arg.isTouch,
		cursor: resolveModeCursor(arg),
		MoveWidth: instance.relatW,
		MoveHeight: instance.relatH,
		center: 1,
		centerFront: function() {
			return [instance.relatW, instance.relatH];
		},
		DivDownFun: function(t) {
			syncMoveDivBounds(instance, t);
		},
		centerfun: function(l, t, tt) {
			instance.formLeft = l;
			instance.formTop = t;
			syncSaveOffset(instance);
			instance.MovePhoto(false, 0, 0);
			syncMoveDivBounds(instance, tt);
		},
		zIndex: 100,
		MoveFun: function(iL, iT) {
			instance.formLeft = iL;
			instance.formTop = iT;
			/*同步记录当前位置，缩放图片时才能原样保持，而不是跳回上一次的位置*/
			syncSaveOffset(instance);
			instance.MovePhoto(true, 0, 0);
		}
	});
	instance.MoveDivEve = str.delDownEve.bind(str);
	/*交给 CSS 决定布局：桌面 flex、移动端 grid*/
	setStyleIfChanged(arg.Shearbar, "display", "");
	arg.SelectBox.style.visibility = "hidden";
	instance.zoom();
	/*载图进入编辑界面：按特效栏/预览占位重新收缩一次，初始界面不预留这些宽度；
	  这里先保持静默，等 afterLoad 通过后再统一通知初始裁剪位置，避免 afterLoad 中止或重入时先弹出 cropChange*/
	instance.ResponsiveLayout();
	if (hoverHandler) {
		/*新图布局完成后先按最后指针重验悬停状态，再恢复刷新前保存的指针位置*/
		hoverHandler.reapply();
		hoverHandler.restore();
	}
	/*外部接口静默时先收起仍在显示的加载/等待提示，不误清显式 showTip 或 afterLoad 钩子新提示*/
	if (tipMuted) dismissPendingTip(instance);
	/*图片已在截图区显示: 此时触发 afterLoad, 只做通知; 钩子重入时跳过本轮后续通知与回调*/
	instance.notifyAfterLoad(image, skipAfterLoad, tipMuted);
	if (lifecycleAborted(instance, loadToken)) return;
	instance._cropQuiet = false;
	instance.refreshPreview();
	if (lifecycleAborted(instance, loadToken)) return;
	setInstanceRootVisible(instance, true);
	if (hoverHandler) hoverHandler.hoverExposed();
	if (!tipMuted) instance.pointhandle(2e3, 10, instanceT(instance, "tip.dragHint"), 3, TIP_COLORS.success, "#fff");
	if (isFunction(done)) done(image);
}

/*载图失败后回到初始选图界面：走统一重选清理链恢复布局，并释放已空出的 Worker*/
function resetAfterLoadFailure(instance, tipMuted) {
	instance.again(tipMuted);
	instance.releaseMemory({ worker: true });
}

/*载图失败：清掉上一轮残留的冻结标记与原图包，提示、统一上报并回调 done(false)*/
function handleRunError(instance, relatImgUrl, done, options, tipMuted) {
	const config = isObject(options) ? options : {};
	const detail = { url: errorUrlText(relatImgUrl) };
	if (config.reason) detail.reason = config.reason;
	/*新图没载入成功：丢弃本轮登记的原图/预览/特效字段，并恢复初始选图界面，避免保存时误用为基准*/
	resetAfterLoadFailure(instance, tipMuted);
	if (!tipMuted) instance.pointhandle(config.tipDuration || 0, 10, config.tip || instanceT(instance, "error.image.read"), 0, TIP_COLORS.error, "#fff");
	instance.emitError("load", config.code || "LOAD_ERROR", config.message || instanceT(instance, "error.image.readDetail"), detail);
	if (isFunction(done)) done(false);
}

/*载图解码完成后的 GIF 首帧冻结：返回本轮可用的图片地址。
  afterLoad 钩子在图片进入截图区显示后执行，见 enterEditStage*/
/*加载令牌是否仍有效：实例未销毁且令牌未被新一轮加载取代*/
function isLoadCurrent(instance, token) {
	return !instance._destroyed && token === instance._loadToken;
}

/*给 ImageSource.open 的 guard 用：闭包只捕获实例引用与令牌*/
function makeLoadGuard(instance, token) {
	return function() {
		return isLoadCurrent(instance, token);
	};
}

/*加载/编辑生命周期是否已被取消：销毁、重选、换图、重置都会让 _loadToken 失效，事件派发与异步回调统一用它判断*/
function lifecycleAborted(instance, loadToken) {
	return !instance.arg || !isLoadCurrent(instance, loadToken);
}

/*新一轮加载令牌: 先递增让旧回调立即失效, 再中止上一轮仍挂起的下载/探测*/
function nextLoadToken(instance) {
	instance._loadToken = instance._loadToken + 1;
	const controller = instance._sourceAbort;
	if (controller) {
		instance._sourceAbort = false;
		controller.abort();
	}
	clearGifProbe(instance, instance._gifProbe);
	return instance._loadToken;
}

/*取消 GIF 尺寸探测: 清掉实例登记并中止仍挂起的图片下载; 与加载/失败回调共用*/
function clearGifProbe(instance, image) {
	if (!image) return;
	if (instance._gifProbe === image) instance._gifProbe = false;
	image.src = "";
}

/*结束当前 fetch: 仅清理自己写入的控制器, 避免迟到的旧任务误清新一轮控制器*/
function endSourceFetch(instance, controller) {
	if (controller && instance._sourceAbort === controller) instance._sourceAbort = false;
}

/*带中止能力的图片源 fetch: bodyType 为 "arrayBuffer" 时读字节, 否则读 Blob; errorKey 指定业务失败文案;
  换图/重选/销毁时由 nextLoadToken 统一中止旧轮, 本轮完成后只清理自己的控制器*/
function fetchSourceWithAbort(instance, url, bodyType, errorKey) {
	let controller = false;
	if (instance && isFunction(window.AbortController)) controller = instance._sourceAbort = new window.AbortController();
	let request;
	try {
		request = controller ? window.fetch(url, { signal: controller.signal }) : window.fetch(url);
	} catch (error) {
		endSourceFetch(instance, controller);
		throw error;
	}
	return request.then(function(response) {
		if (!response || !response.ok) throw errorKey ? langError(errorKey) : new Error("HTTP " + (response ? response.status : ""));
		return bodyType === "arrayBuffer" ? response.arrayBuffer() : response.blob();
	}).then(function(result) {
		endSourceFetch(instance, controller);
		return result;
	}, function(error) {
		endSourceFetch(instance, controller);
		throw error;
	});
}

/*提示动画令牌: 切换/隐藏/清理提示时推进，旧定时回调据此丢弃*/
function nextPointToken(instance) {
	return instance._pointToken = instance._pointToken + 1;
}

/*语言请求令牌: 实例切语言、setLang、销毁时推进，迟到的语言包请求据此丢弃*/
function nextLangToken(instance) {
	return instance._langToken = instance._langToken + 1;
}

/*主线程特效令牌: 发起特效、换图、清理编辑态及重置/销毁时推进，迟到的特效结果与失败据此丢弃*/
function nextMainEffectToken(html5) {
	html5.effectToken = html5.effectToken + 1;
	return html5.effectToken;
}

function resolveLoadedSource(instance, image, relatImgUrl, loadToken) {
	/*GIF 强制静态时用首帧替换源: 直接 canvas.toBlob 得静态 PNG Blob, 再统一建 Blob URL*/
	if (instance._freezeGifFirstFrame) {
		instance._freezeGifFirstFrame = false;
		return freezeGifFirstFrameBlob(image, relatImgUrl).then(function(frozen) {
			if (lifecycleAborted(instance, loadToken)) return null;
			return applyFrozenGifFrame(instance, image, frozen);
		});
	}
	return relatImgUrl;
}

/*拖拽手势启动前导: 无效手势直接返回 false; 按下但非活动态时结束当前拖拽*/
function beginDragGesture(instance, event) {
	const gesture = dragGestureStart(instance, event);
	if (!gesture) return false;
	if (!gesture.active) {
		finishDrag(instance);
		return false;
	}
	return gesture;
}

/*拉伸手柄按下处理器：每次手柄共用实例状态 + 固定配置，按 D3 用 class 承载，监听器只创建一次*/
class CropResizeDownHandler {
	constructor(this_, name) {
		this._this = this_;
		this._cfg = RESIZE_HANDLES[name];
	}
	handleEvent(event) {
		const this_ = this._this;
		const cfg = this._cfg;
		const gesture = beginDragGesture(this_, event);
		if (!gesture) return false;
		const W = this_.formAllW;
		const H = this_.formAllH;
		const left = this_.formLeft;
		const top = this_.formTop;
		const maxW = resizeMaxSpace(cfg.maxW, left, top, W, H, this_.relatW, this_.relatH);
		const maxH = resizeMaxSpace(cfg.maxH, left, top, W, H, this_.relatW, this_.relatH);
		this_.PointerShape(cfg.cursor);
		attachDragMove(this_, this_.DomMove(this_, gesture.clientX - cfg.pnw * W, gesture.clientY - cfg.pnh * H, cfg, maxW, maxH));
		return false;
	}
}

/*缩放条轨道事件处理器：鼠标与触摸共用同一实例，按事件类型分发到共享函数，状态放在 zoom state 上*/
class ZoomTrackHandler {
	constructor(state) {
		this._state = state;
	}
	handleEvent(event) {
		const state = this._state;
		const type = event.type;
		if (type === "mousedown" || type === "touchstart") zoomTrackStart(state, event);
		else if (type === "mousemove" || type === "touchmove") zoomTrackMove(state, event);
		else if (type === "mouseup" || type === "touchend" || type === "touchcancel") zoomEndTrackDrag(state, event);
		else if (type === "blur") zoomStopTrackDrag(state);
	}
}

/*缩放条拖动共享函数：原 zoom() 内闭包按 D3 提升为顶层函数，每次缩放的独立状态通过 state 显式传入*/
function zoomPoint(event) {
	if (event && event.touches) return event.touches.length ? event.touches[0] : null;
	return event || null;
}

function zoomApplyTrackPoint(state, point) {
	const zoom = state.zoom;
	const rect = state.trackRect || state.track.getBoundingClientRect();
	const barWidth = state.barWidth;
	const maxL = Math.max(0, zoom.ReckonWH.W - barWidth);
	let L = point.clientX - rect.left - barWidth / 2;
	const top = state.barTop;
	L = clampRange(L, 0, maxL);
	/*走统一的位置写入，避免拖动时直接改样式造成偏移叠加*/
	zoom.HTML5.setLT(state.Draggable, L + "px", top + "px");
	zoomMoveFun(state, L);
}

function zoomStopTrackDrag(state) {
	const trackDrag = state.trackDrag;
	if (!trackDrag) return;
	const handler = state.handler;
	const instance = state.this_;
	let i;
	for (i = 0; i < trackDrag.moves.length; i++) instance.delEvent(document, trackDrag.moves[i], handler);
	for (i = 0; i < trackDrag.ends.length; i++) {
		instance.delEvent(document, trackDrag.ends[i], handler);
	}
	instance.delEvent(window, "blur", handler);
	state.trackRect = null;
	state.trackDrag = null;
}

function zoomEndTrackDrag(state, event) {
	if (state.trackDrag && event) {
		const point = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0] : event;
		if (point && isNumber(point.clientX)) zoomApplyTrackPoint(state, point);
	}
	zoomStopTrackDrag(state);
}

function zoomTrackMove(state, event) {
	const instance = state.this_;
	if (!state.trackDrag || instance.pinchActive || instance._saving) return;
	const point = zoomPoint(event);
	let now;
	if (!point) return;
	preventDefaultEvent(event);
	now = Date.now();
	if (now - state.trackLast < 15) return;
	state.trackLast = now;
	zoomApplyTrackPoint(state, point);
}

function zoomTrackStart(state, event) {
	const instance = state.this_;
	const target = event.target || event.srcElement;
	const point = zoomPoint(event);
	let i;
	if (!point || target === state.Draggable || instance.pinchActive || instance._saving) return;
	/*正在拖动截框或手柄时，第二根手指不要再来抢滑块*/
	if (instance.DomMoveEve || (instance.MoveDiv && instance.MoveDiv.DomMoveEve)) return;
	if (event.touches && event.touches.length > 1) return;
	preventDefaultEvent(event);
	zoomStopTrackDrag(state);
	state.trackRect = state.track.getBoundingClientRect();
	zoomApplyTrackPoint(state, point);
	state.trackLast = Date.now();
	state.trackDrag = event.touches
		? { moves: ["touchmove"], ends: ["touchend", "touchcancel"] }
		: { moves: ["mousemove"], ends: ["mouseup"] };
	instance.addEvent(document, state.trackDrag.moves[0], state.handler);
	for (i = 0; i < state.trackDrag.ends.length; i++) instance.addEvent(document, state.trackDrag.ends[i], state.handler);
	instance.addEvent(window, "blur", state.handler);
}

function zoomUnbindTrack(state) {
	zoomStopTrackDrag(state);
	state.this_.delEvent(state.track, "mousedown", state.handler);
	state.this_.delEvent(state.track, "touchstart", state.handler);
}

function zoomMoveFun(state, L) {
	const this_ = state.this_;
	const bisect = state.bisect;
	const zoom = state.zoom;
	const Draggable = state.Draggable;
	let schedule;
	if (L < bisect) schedule = Math.round(state.Zoomout * L + 10) / 100;
	else schedule = Math.round(L * state.magnify - 100) / 100;
	let W = Math.round(this_.artworkW * schedule),
		H = Math.round(this_.artworkH * schedule);
	W < state.MW && (W = state.MW, H = Math.round(W / this_.ImgScales));
	H < state.MH && (H = state.MH, W = Math.round(H * this_.ImgScales));
	syncImageWorkSize(this_, W, H);
	this_.setinitial(this_.arg, true);
	/*移动端轨道加高到 40px 后，拖动仍只允许横向；纵向强制居中，
	  否则手指上下滑动会把蓝色滑块拖离轨道*/
	zoom.HTML5.setLT(Draggable, L + "px", state.barTop + "px");
}

function zoomDivDownFun(this_, state) {
	syncSaveOffset(state.this_);
}

/*缩放条统一解绑：原 zoomEve 闭包提升为共享函数，从实例的 _zoomState 读取本次缩放状态*/
function zoomCleanup() {
	const state = this._zoomState;
	if (!state) return;
	this._zoomState = null;
	const zoom = state.zoom;
	zoom.delDownEve();
	if (zoom.eveMold) unbindDrag(zoom);
	zoomUnbindTrack(state);
}

/*按轨道与滑块实测尺寸刷新缩放条几何与缓存：重建与就地更新共用*/
function syncZoomMetrics(instance, state, track, bar, maxL) {
	const trackW = track.offsetWidth;
	const trackH = track.offsetHeight;
	const barW = bar.offsetWidth;
	const barH = bar.offsetHeight;
	const trackClientH = track.clientHeight;
	const max = maxL === undefined ? Math.max(0, trackW - barW) : maxL;
	const zoom = state.zoom;
	zoom.ReckonWH = { W: trackW, H: trackH, CW: trackW, CH: trackH };
	zoom.DivW = barW;
	zoom.DivH = barH;
	zoom.arg.MoveWidth = trackW;
	zoom.arg.MoveHeight = trackH;
	state.bisect = max * .5;
	state.magnify = 200 / state.bisect;
	state.Zoomout = 90 / state.bisect;
	state.barWidth = barW;
	state.barTop = Math.max(0, Math.round((trackClientH - barH) / 2));
	/*轨道位置可能随布局变化，拖动中的缓存矩形作废，下次拖动重新量*/
	state.trackRect = null;
	instance._zoomMaxL = max;
	instance._zoomBisect = state.bisect;
	instance._zoomBarWidth = barW;
	instance._zoomBarTop = state.barTop;
	instance._zoomTrackHeight = trackClientH;
}

/*AmendOffset 专用：按比例由高度回算宽度；超过 maxW 时改用 maxW 反推整数高度并重新取整宽度*/
function fitRatioWidthInMax(height, ratio, maxW) {
	let width = Math.round(height * ratio);
	if (width > maxW) {
		width = maxW;
		height = Math.floor(width / ratio);
		width = Math.round(height * ratio);
	}
	return [width, height];
}

/*双指触点距离：触点重合时回退 1，避免缩放比例除以 0*/
function pinchDistance(touches) {
	const t0 = touches[0],
		t1 = touches[1],
		dx = t0.clientX - t1.clientX,
		dy = t0.clientY - t1.clientY;
	return Math.sqrt(dx * dx + dy * dy) || 1;
}

/*结束或取消双指缩放时统一清除实例与移动组件的活动标记，避免两处状态不同步*/
function deactivatePinch(instance, state) {
	if (state) state.active = false;
	instance.pinchActive = false;
	if (instance.MoveDiv) instance.MoveDiv.pinchActive = false;
}

/*从图片地址提取文件名（去掉协议、主机、查询串与 hash），无文件名时按 MIME 补扩展名*/
function imageFileNameFromUrl(url, mime) {
	let path = urlWithoutSuffix(url).replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/]*/, "");
	const slash = path.lastIndexOf("/");
	let name = slash >= 0 ? path.slice(slash + 1) : path;
	try { name = decodeURIComponent(name); } catch (error) {}
	if (name && name !== "." && name !== "..") return name;
	const ext = getExtensionByType(mime);
	return "image" + (ext ? "." + ext : "");
}
/*把预下载 Blob 包装成 File，保留源文件名/扩展名与 MIME；File 构造失败返回 false*/
function createNamedImageFile(blob, url, mime) {
	const name = imageFileNameFromUrl(url, mime);
	const detected = canonicalImageMime(mime || (blob && blob.type) || "");
	const type = detected.indexOf("image/") === 0 ? detected : (getImageTypeByName(name) || detected);
	try {
		return new window.File([blob], name, type ? { type: type } : undefined);
	} catch (error) {
		return false;
	}
}
/*判断地址是否与当前页面同源；优先用 URL 构造器，取不到时退回字符串协议+主机比较*/
function isSameOriginImageUrl(url) {
	const base = window.location && window.location.href && window.location.href.indexOf("about:") !== 0 ?
		window.location.href : (window.document && window.document.baseURI) || "";
	if (!base) return false;
	if (isFunction(window.URL)) {
		try {
			return new window.URL(url, base).origin === new window.URL(base).origin;
		} catch (error) {}
	}
	const baseMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]+)/.exec(base);
	const urlMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]+)/.exec(url);
	if (urlMatch) return !!baseMatch && urlMatch[1].toLowerCase() === baseMatch[1].toLowerCase();
	return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url) && !!baseMatch;
}

class shearphoto {
	constructor() {
		this.transform = "transform";
		this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = false;
		this.pinchActive = false;
		this.pinchState = false;
		this.DivDownEVe = {};
		this._events = {};
		/*没有 cropChange 钩子时跳过整套裁剪钩子计算*/
		this._cropHookActive = false;
		this._cropNotifying = false;
		this._cropNotifyPending = false;
		this._cropHookClearPending = false;
		/*GIF 原图像素尺寸：压缩预览只用于显示，裁剪钩子与保存链都以原图尺寸为画布基准*/
		this._gifOriginalWidth = this._gifOriginalHeight = 0;
		this._gifPreviewPackage = false;
		/*右侧预览原图模式按需保存的本地 GIF 原文件 objectURL, 随 GIF 源统一释放*/
		this._gifOriginalObjectUrl = false;
		/*通过实例 addEvent 绑定的 DOM 监听统一登记, destroy 时逐个解绑, 避免卸载后仍持有回调*/
		this._domEvents = [];
		this._pointToken = 0;
		this._pointTimers = {};
		this._pointSwitchTimers = {};
		this._cropMaskToken = 0;
		this._saving = false;
		this._saveToken = 0;
		this._saveRaf = 0;
		/*自定义 complete 返回 false 时保留的特效名：下一次保存完成后按名字清掉*/
		this._keepEffectNames = [];
		this._effectBusy = false;
		this._busyLocked = false;
		this._loadToken = 0;
		this._langToken = 0;
		this._uiActionDepth = 0;
		this._responsiveRaf = 0;
		this._responsiveFrame = null;
		this._syncTimer = null;
		this._syncEffectsFrame = null;
		this._maskTimer = null;
		this._tipTimer = null;
		this.uid = ++shearphotouid;
		/*随机后缀，避免与用户页面已有 id 冲突*/
		this.idPrefix = `shearphoto-${this.uid}_${Math.random().toString(36).slice(2, 7)}_`;
		/*每个实例独占 HTML5 / preview, 避免多实例共享状态*/
		this.HTML5 = shearClone(shearphoto.prototype.HTML5);
		this.HTML5._transform = this.transform;
		this.HTML5.canvas = false;
		this.HTML5.Images = false;
		this.HTML5.ImagesType = "image/jpeg";
		this.HTML5.lock = false;
		this.HTML5.BOLBID = false;
		this.HTML5.BOLBIDBlob = false;
		/*原图真身与地址: originalSource 为可加载地址(objectURL/远端 URL), originalPackage 为原图包指针*/
		this.HTML5.originalSource = false;
		this.HTML5.originalObjectUrl = false;
		this.HTML5.originalPackage = false;
		this.HTML5.previewPackage = false;
		this.HTML5.originalWidth = 0;
		this.HTML5.originalHeight = 0;
		/*压缩预览（仅 loadImgZip 命中时存在）：独立 Blob 与其 objectURL*/
		this.HTML5.previewBlob = false;
		this.HTML5.previewObjectUrl = false;
		this.HTML5.separateOriginal = false;
		/*一次性交付: openImageSource 写入, run 消费*/
		this.HTML5.pendingDelivery = false;
		this.HTML5.Aclick = false;
		this.HTML5.artwork = false;
		this.HTML5.effectCache = new Map();
		/*特效任务版本号：换图、重选、销毁时递增，丢弃旧图片的迟到结果*/
		this.HTML5.effectToken = 0;
		this._preview = shearClone(shearphoto.prototype._preview);
		resetPreviewState(this._preview);
		/*外部预览接口状态: 与右侧预览独立，右侧关闭不影响*/
		this._extPreviews = false;
		this._extVisibleCount = 0;
		this._extViewCount = 0;
	}
	/*按当前旋转角度返回逻辑尺寸; 90 / 270 时同步写入旋转补偿平移*/
	ImgRotateFun(W, H) {
		const IfRotate = this.rotate;
		if (isQuarterTurn(IfRotate)) {
			const offset = StageGeometry.rotateOffset(W, H, IfRotate) + "px",
				arg = this.arg,
				str = `translate(${offset},${offset})`;
			arg.ImgMain.style[this.transform] = this.SetRote.runSL(arg.ImgMain, this.transform, str);
		}
		return StageGeometry.rotatedSize(W, H, IfRotate);
	}
	_exchange_() {
		const width = this.ImgWidth;
		this.ImgWidth = this.ImgHeight;
		this.ImgHeight = width;
		const IfRotate = this.rotate;
		if (!isQuarterTurn(IfRotate)) setPreviewWH(this, this.ImgWidth, this.ImgHeight);
	}
	/*是否处于可编辑状态：已载入图片、未完成截图、无特效处理*/
	canEdit(context, tipMuted) {
		if (!this.arg) return false;
		if (this._saving) return denyEdit(this, context, "SAVE_BUSY", instanceT(this, "tip.saving"), !tipMuted);
		if (!this.artworkW || !this.artworkH) {
			/*初始界面：外部调用放大、旋转、特效、保存时直接返回，不弹提示*/
			return denyEdit(this, context, "SAVE_NO_IMAGE", instanceT(this, "error.noImage"), false);
		}
		if (this._completed) {
			/*完成界面已经提供“完成 / 重新选择”出口：编辑、保存直接忽略，
			  不再弹提示盖住截图结果；保存仍保留 fail 上报*/
			return denyEdit(this, context, "SAVE_COMPLETED", instanceT(this, "error.busyCropping"), false);
		}
		if (this.HTML5.lock) return denyEdit(this, context, "SAVE_LOCKED", instanceT(this, "tip.effectBusy"), !tipMuted);
		return true;
	}
	Rotate(arg) {
		if (arg !== "left" && arg !== "right") return;
		if (!this.canEdit(undefined, isApiTipMuted(this))) return;
		let rotate;
		syncSaveOffset(this);
		arg === "left" ? this.rotate -= 90 : this.rotate += 90;
		this.rotate = normalizeRotateAngle(this.rotate);
		rotate = `rotate(${this.rotate}deg)`;
		const IfRotate = this.rotate;
		/*setinitial 内会刷新预览并触发钩子, 此时旋转样式还没写进 ImgMain, 0° 分支会量到旧 transform;
		  先静默中间态，旋转样式写完后按最终几何一次性补发 cropChange 与预览尺寸/旋转*/
		const cropQuietBefore = this._cropQuiet;
		const previewQuietBefore = this._previewQuiet;
		this._cropQuiet = true;
		this._previewQuiet = true;
		this._exchange_();
		this.setinitial(this.arg, true);
		this._cropQuiet = cropQuietBefore;
		this._previewQuiet = previewQuietBefore;
		const SL = applyStageRotation(this, IfRotate, this.arg.ImgMain, rotate);
		this.refreshPreview(true, false, { styleR: this.transform, R: [rotate, SL] });
	}
	/*提示裁剪层按当前截图区位置和尺寸重新对齐，避免布局切换后提示走位*/
	positionPoint(clip) {
		const arg = this.arg,
			widget = widgetOf(this);
		if (!arg || !arg.scope || !widget) return;
		clip = clip || this._pointClip;
		if (!clip || clip.parentNode !== widget) return;
		const scopeRect = arg.scope.getBoundingClientRect(),
			widgetRect = widget.getBoundingClientRect(),
			left = scopeRect.left - widgetRect.left,
			top = scopeRect.top - widgetRect.top,
			width = Math.max(0, scopeRect.width),
			height = Math.max(0, scopeRect.height);
		setStyleIfChanged(clip, "left", left + "px");
		setStyleIfChanged(clip, "top", top + "px");
		setStyleSize(clip, width + "px", height + "px");
	}
	/*拖动视口期间逐帧重排，避免防抖窗口内插件保持旧尺寸而溢出用户容器；
	  同一帧内 resize / orientationchange / ResizeObserver 多次通知只排一次，布局读取统一放在帧内*/
	scheduleResponsiveLayout() {
		let run;
		if (this._responsiveRaf) return;
		if (!this._responsiveFrame) {
			const this_ = this;
			this._responsiveFrame = function() {
				this_._responsiveRaf = 0;
				this_.runResponsiveLayout();
			};
		}
		run = this._responsiveFrame;
		if (requestFrame) {
			this._responsiveRaf = requestFrame(run);
		} else {
			run();
		}
	}
	/*帧内统一读一次视口与容器宽度: resize 事件和 ResizeObserver 会重复通知同一尺寸,
	  宽度与视口都没变就不重排, 变化才更新基准并交给 ResponsiveLayout; 提示层由收尾的 positionPoint 统一对齐。
	  测量帧一次算齐视口、布局模式与容器布局，排版阶段直接复用，不再二次读布局*/
	runResponsiveLayout() {
		const arg = this.arg;
		let frame;
		if (!arg || !arg.container) return;
		frame = this.measureResponsiveFrame();
		if (frame.width === this._responsiveLastWidth &&
			frame.mobileLayout === this._responsiveLastMobile &&
			frame.viewportSize[0] === this._responsiveLastViewportWidth &&
			frame.viewportSize[1] === this._responsiveLastViewportHeight) return;
		this.updateResponsiveBaseline(frame);
		this.ResponsiveLayout(frame.width, 0, frame);
	}
	pointhandle(residencetime, speed, txt, Position, backgroundColor, color, functions) {
		if (!this.arg || this._destroyed) return;
		const token = nextPointToken(this);
		clearPointSwitchTimers(this);
		const pointTimers = this._pointTimers;
		const pointSwitchTimers = this._pointSwitchTimers;
		let entryTimer;
		let holdTimer;
		const widget = widgetOf(this);
		let pointClip = this._pointClip;
		let point = this._pointNode;
		removeNode(pointClip);
		removeNode(point);
		clearPointRefs(this);
		this._pointClip = false;
		if (residencetime === -1) return;
		point = document.createElement("div");
		point.className = "point";
		point.setAttribute("aria-atomic", "true");
		if (widget) {
			/*挂在截图区上方的裁剪层里：既能盖住选图层，又严格限制在截图区范围内动画*/
			pointClip = document.createElement("div");
			pointClip.className = "shearphoto-point-clip";
			widget.appendChild(pointClip);
			pointClip.appendChild(point);
			this._pointClip = pointClip;
			this.positionPoint(pointClip);
		} else {
			this.arg.scope.insertBefore(point, this.arg.scope.childNodes[0]);
		}
		const this_ = this;
		const num = -35;
		/*沿用 speed 参数换算过渡时长，保留内部调用的快慢差异，同时用 CSS 缓动让动画更顺滑*/
		const pointInDuration = Math.max(450, Math.min(900, (safeParseFloat(speed) || 1) * 55));
		const pointOutDuration = Math.max(300, Math.min(650, Math.round(pointInDuration * .72)));
		const pointInEase = "cubic-bezier(.22,1,.36,1)";
		const pointOutEase = "cubic-bezier(.55,0,.85,.36)";
		let entered = false;

		/*驻留计时统一入口：入场完成和同提示再次呼出都走这里，重复点击只续时，不重建提示*/
		function clearHoldTimer() {
			if (!holdTimer) return;
			clearTimer(holdTimer);
			delete pointTimers[holdTimer];
			delete pointSwitchTimers[holdTimer];
			holdTimer = 0;
		}
		function startHoldTimer() {
			clearHoldTimer();
			const timerId = setTimer(0, function() {
				if (holdTimer !== timerId) {
					delete pointTimers[timerId];
					delete pointSwitchTimers[timerId];
					return;
				}
				clearHoldTimer();
				if (this_._destroyed || !this_.arg || token !== this_._pointToken) return;
				if (isFunction(this_._pointHide)) this_._pointHide();
			}, residencetime);
			holdTimer = timerId;
			pointTimers[timerId] = pointSwitchTimers[timerId] = timerId;
		}

		function removePoint(runToken) {
			if (this_._destroyed || !this_.arg || runToken !== this_._pointToken) return;
			this_._pointHiding = false;
			if (pointClip) removeNode(pointClip);
			else removeNode(point);
			if (this_._pointNode === point) {
				clearPointRefs(this_);
				this_._pointClip = false;
			} else if (this_._pointClip === pointClip) {
				this_._pointClip = false;
			}
		}

		/*当前纵向位移：入场过程中收起时，从当前视觉位置继续上滑*/
		function currentOffset() {
			let transform = "",
				match,
				values,
				value;
			if (window.getComputedStyle) {
				try {
					transform = window.getComputedStyle(point).transform || "";
				} catch (error) {
					transform = "";
				}
			}
			transform = transform || point.style.transform || "";
			match = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
			if (match) {
				values = match[1].split(",");
				value = safeParseFloat(values.length > 6 ? values[13] : values[5]);
			} else {
				match = transform.match(/translate3d\([^,]+,\s*(-?[\d.]+)px/);
				value = match ? safeParseFloat(match[1]) : NaN;
			}
			return isFiniteNumber(value) ? value : 0;
		}

		/*动画统一交给 CSS transform 过渡，由合成器执行，避免逐像素定时器造成抖动*/
		point.style.transform = `translate3d(0,${num}px,0)`;

		/*供 showTip / hideTip 使用：从当前位置平滑上滑收起提示*/
		this._pointHide = function() {
			const hideToken = nextPointToken(this_);
			this_._pointHiding = true;
			clearHoldTimer();
			const current = currentOffset();
			let finished = false;
			let hideTimer = 0;
			/*已经滑出截图区，直接移除，避免空白等待*/
			if (current <= num + .5) {
				removePoint(hideToken);
				return;
			}
			function finish(event) {
				if (event && (event.target !== point || event.propertyName !== "transform")) return;
				if (finished) return;
				finished = true;
				clearTimer(hideTimer);
				delete pointTimers[hideTimer];
				delete pointSwitchTimers[hideTimer];
				hideTimer = 0;
				off(point, "transitionend", finish);
				removePoint(hideToken);
			}
			point.style.transition = `transform ${pointOutDuration}ms ${pointOutEase}`;
			point.style.transform = `translate3d(0,${num}px,0)`;
			on(point, "transitionend", finish);
			hideTimer = setTimer(0, finish, pointOutDuration + 80);
			pointTimers[hideTimer] = pointSwitchTimers[hideTimer] = hideTimer;
		};
		/*提示已显示时再次呼出: 交替播放两个等价 keyframes, 避免强制重排*/
		this._pointSwitch = function() {
			if (this_._destroyed || !point.parentNode || !entered) return;
			this_.switchPoint(point);
		};
		/*同提示仍在显示时再次呼出，仅延长驻留时间，避免连续点击时提示反复消失重建*/
		this._pointRefresh = function() {
			if (this_._destroyed || token !== this_._pointToken || this_._pointHiding || !entered || !residencetime) return false;
			startHoldTimer();
			return true;
		};
		point.innerHTML = "<i></i>";
		const pointText = document.createElement("span");
		pointText.className = "shearphoto-point-text";
		pointText.textContent = toDisplayText(txt);
		point.appendChild(pointText);
		this._pointNode = point;
		this._pointTextNode = pointText;
		setPointStyle(point, Position, backgroundColor, color);

		/*强制一次样式计算，确保 -35px 被浏览器记录为过渡起点*/
		if (point.offsetHeight) {}
		point.style.transition = `transform ${pointInDuration}ms ${pointInEase}`;
		point.style.transform = "translate3d(0,0,0)";
		/*入场完成后再开始计时驻留，避免提示还没滑入就消费停留时间*/
		entryTimer = setTimer(0, function() {
			delete pointTimers[entryTimer];
			entered = true;
			if (this_._destroyed || !this_.arg) return;
			if (token !== this_._pointToken) {
				/*提示被新的提示替换或收起，只影响外观；未执行的业务回调仍要补跑一次*/
				if (isFunction(functions)) functions();
				return;
			}
			if (residencetime) startHoldTimer();
			else if (isFunction(functions)) {
				functions();
			}
		}, pointInDuration + 20);
		pointTimers[entryTimer] = entryTimer;
	}
	setinitial(arg, TF) {
		let cl = 0;
		let ct = 0;
		const TrueTraverse = !arg.traverse;
		const HTML53D = this.HTML5;
		const relatStyle = arg.RelatStyle || arg.relat.style;
		/*已有截框位置时，先记录它当前的屏幕中心；重排后放回同一位置，避免缩放时向左/右漂移。
			  中心用定位链算术得出(relat 偏移 + 截框偏移 + 外框半宽),
			  避免缩放每帧 getBoundingClientRect 强制同步重排；截图区隐藏时不取值*/
		const prevCenter = (this.saveL && this.formAllW > 0 && this.formAllH > 0 && !this._completed) ?
				[this.relatL + this.formLeft + this.formAllW * .5, this.relatT + this.formTop + this.formAllH * .5] : null;
		let RL;
		let RT;
		if (this.BoxW > this.ImgWidth) {
			this.relatW = this.ImgWidth;
			const BiW = Math.round((this.BoxW - this.ImgWidth) * .5);
			RL = (this.relatL = BiW) + "px";
		} else {
			this.relatW = this.BoxW;
			RL = this.relatL = 0;
			TrueTraverse && (cl = (this.BoxW - this.ImgWidth) * .5);
		}
		if (this.BoxH > this.ImgHeight) {
			this.relatH = this.ImgHeight;
			const BiH = Math.round((this.BoxH - this.ImgHeight) * .5);
			this.relatT = BiH;
			RT = BiH + "px";
		} else {
			this.relatH = this.BoxH;
			RT = this.relatT = 0;
			TrueTraverse && (ct = (this.BoxH - this.ImgHeight) * .5);
		}
		/*值没变时跳过写入：缩放夹住后尺寸不再变化，避免每帧无效样式失效*/
		const rw = this.relatW + "px",
			rh = this.relatH + "px";
		if (relatStyle.width !== rw) relatStyle.width = rw;
		if (relatStyle.height !== rh) relatStyle.height = rh;
		HTML53D.setLT(arg.relat, RL, RT);
		this.AmendOffset(prevCenter);
		this.MovePhoto(TF, cl, ct, TrueTraverse);
	}
	MovePhoto(TF, cl, ct, True) {
		const arg = this.arg;
		const ImgMain = arg.ImgMain;
		let also;
		let scale;
		let ImgMainL;
		let ImgMainT;
		let ImgDomL;
		let ImgDomT;
		const HTML3D = this.HTML5;
		if (arg.traverse && this.BoxW < this.ImgWidth) {
			const MinusImgWBoxW = this.ImgWidth - this.BoxW;
			also = this.BoxW - this.formAllW;
			scale = also && MinusImgWBoxW / also;
			const L = Math.round(-this.formLeft * scale);
			ImgMainL = L;
			ImgDomL = L - this.formLeft - this.cropBorder;
		} else {
			ImgMainL = cl = arg.traverse ? 0 : True ? cl : this.ImgMainL;
			ImgDomL = cl - this.formLeft - this.cropBorder;
		}
		if (arg.traverse && this.BoxH < this.ImgHeight) {
			const MinusImgHBoxH = this.ImgHeight - this.BoxH;
			also = this.BoxH - this.formAllH;
			scale = also && MinusImgHBoxH / also;
			const T = Math.round(-this.formTop * scale);
			ImgMainT = T;
			ImgDomT = T - this.formTop - this.cropBorder;
		} else {
			ImgMainT = ct = arg.traverse ? 0 : True ? ct : this.ImgMainT;
			ImgDomT = ct - this.formTop - this.cropBorder;
		}
		this.ImgMainT = ImgMainT, this.ImgMainL = ImgMainL;
		this.ImgDomL = ImgDomL, this.ImgDomT = ImgDomT;
		HTML3D.setLT(ImgMain, ImgMainL + "px", ImgMainT + "px");
		/*预览关闭且没有 cropChange/外部预览时，拖动/拉伸逐帧不再进入预览刷新*/
		if (this._cropHookActive || previewVisible(this._preview) || hasVisibleExternalPreview(this)) {
			this.refreshPreview(TF, false);
		}
	}
	AmendOffset(prevCenter) {
		const HTML53D = this.HTML5;
		let LT3D;
		if (this.saveL) {
			this.formLeft = this.saveL - this.relatL;
			this.formTop = this.saveT - this.relatT;
		} else {
			LT3D = HTML53D.getLT(this.formParent);
			isBoolean(this.formLeft) && (this.formLeft = safeParseFloat(LT3D[0]));
			isBoolean(this.formTop) && (this.formTop = safeParseFloat(LT3D[1]));
			this.formLeft -= this.relatL;
			this.formTop -= this.relatT;
		}
		this.formLeft < 0 && (this.formLeft = 0, this.saveL = this.relatL);
		this.formTop < 0 && (this.formTop = 0, this.saveT = this.relatT);
		const formWL = this.formLeft + this.formAllW,
			formHT = this.formTop + this.formAllH;
		if (formWL > this.relatW) {
			const FrL = formWL - this.relatW;
			if (FrL > this.formLeft) {
				this.formW = this.formW - (FrL - this.formLeft);
				this.formLeft = 0;
				this.saveL = this.relatL;
				this.formAllW = CropBox.outer(this.formW, this.Mdouble);
			} else {
				this.formLeft -= FrL;
				this.saveL = this.formLeft + this.relatL;
			}
		}
		if (formHT > this.relatH) {
			const FrT = formHT - this.relatH;
			if (FrT > this.formTop) {
				this.formH = this.formH - (FrT - this.formTop);
				this.formTop = 0;
				this.saveT = this.relatT;
				this.formAllH = CropBox.outer(this.formH, this.Mdouble);
			} else {
				this.formTop -= FrT;
				this.saveT = this.formTop + this.relatT;
			}
		}
		HTML53D.setLT(this.formParent, this.formLeft + "px", this.formTop + "px");
		if (this.arg.proportional[0]) {
			const ratio = this.arg.proportional[0];
			/*旋转/缩放改变可视区后，按比例取能完整放进图片的最大整数尺寸*/
			const maxH = Math.min(Math.floor(this.relatH), Math.floor(this.relatW / ratio));
			const maxW = Math.floor(maxH * ratio);
			let W = Math.min(Math.round(this.formAllW), maxW);
			let H = Math.min(maxH, Math.round(W / ratio));
			let fitted = fitRatioWidthInMax(H, ratio, maxW);
			W = fitted[0];
			H = fitted[1];
			H = Math.max(1, H);
			W = Math.max(1, W);
			/*空间足够时恢复到最小尺寸，避免视口变大后截框仍然偏小*/
			if (H < this.min && maxH >= this.min) {
				fitted = fitRatioWidthInMax(this.min, ratio, maxW);
				W = fitted[0];
				H = fitted[1];
			}
			if (W < this.min && maxW >= this.min) {
				W = this.min;
				H = Math.round(W / ratio);
			}
			/*连最小尺寸都放不下时直接用满可用空间，避免截框停在半大不小的状态*/
			if (H < this.min && maxH < this.min) {
				H = maxH;
				W = maxW;
			}
			setCropFrameSize(this, W, H, false);
			/*尺寸恢复后重新夹紧位置，避免右下角被顶出图片*/
			setFormPosition(this,
				clampRange(this.formLeft, 0, this.relatW - W),
				clampRange(this.formTop, 0, this.relatH - H));
		}
		/*按进入前记录的真实中心重新定位截框：缩放使图片变化时截框保持原位，缩小时仍居中。
		  这里不取整，保留亚像素，避免宽高为奇数时反复四舍五入累积成可见偏移*/
		if (prevCenter && isFiniteNumber(prevCenter[0]) && isFiniteNumber(prevCenter[1])) {
			setFormPosition(this,
				clampRange(prevCenter[0] - this.relatL - this.formAllW * .5, 0, this.relatW - this.formAllW),
				clampRange(prevCenter[1] - this.relatT - this.formAllH * .5, 0, this.relatH - this.formAllH));
		}
		setFormSize(this, this.formW, this.formH);
		/*布局修正结束后记录最终位置，后续缩放图片时不会恢复到旧坐标*/
		syncSaveOffset(this);

	}
	MaxMinLimit(this_) {
		const width = Math.max(1, Math.round(safeParseFloat(this.width) || 0)),
			height = Math.max(1, Math.round(safeParseFloat(this.height) || 0));
		this_.ImgOWidth = width;
		this_.ImgOHeight = height;
		/*auto 且截图区尚未布局时，先按原图尺寸工作，布局完成后由 refreshMaxLimit 修正*/
		applyMaxWorkingSize(this_, width, height, false);
	}
	/*max="auto" 时截图区尺寸 / 旋转变化后重新计算工作图尺寸，并保留当前缩放比例；返回是否已重算*/
	refreshMaxLimit() {
		if (!this.arg || this.arg.max !== "auto" || !(this.ImgOWidth > 0) || !(this.ImgOHeight > 0)) return false;
		if (!(this.BoxW > 0) || !(this.BoxH > 0)) return false;
		const key = this.ImgOWidth + "|" + this.ImgOHeight + "|" + this.BoxW + "|" + this.BoxH + "|" + this.rotate + "|" + this.arg.max + "|" + this.min + "|" + proportionalRatio(this.arg.proportional);
		/*同尺寸重复布局不再按四舍五入后的显示宽度二次反推缩放比例，避免 54/55 来回抖动*/
		if (this._maxLimitKey === key) return false;
		this._maxLimitKey = key;
		applyMaxWorkingSize(this, this.ImgOWidth, this.ImgOHeight, true);
		return true;
	}
	/*图片已载入时原地切换截框比例：只调整截框尺寸和位置，不重新载入图片。
	  usePreset=true 表示调用方显式给了宽高（数组形式），按配置的宽高重排；数字形式沿用当前截框宽度。
	  自由比例且没有显式宽高时截框保持不动，只让预览按自由比例重算*/
	applyProportionalInPlace(ratio, usePreset) {
		const arg = this.arg;
		const boxW = this.relatW;
		const boxH = this.relatH;
		let size;
		let left;
		let top;
		if (!arg.form || !this.formParent || !(boxW > 0) || !(boxH > 0)) return false;
		if (ratio > 0 || usePreset) {
			if (usePreset) {
				/*百分比宽高按当前截图区宽度重算，数字宽高按原值；比例 > 0 时第三项不参与*/
				size = resolvePresetCropSize(arg.proportional, this.BoxW || boxW, boxW, boxH, this.ImgWidth, this.ImgHeight, ratio, this.min);
			} else {
				/*数字形式只给了比例：沿用当前截框宽度，高度按比例推导*/
				size = fitRatioCropSize(ratio, this.formAllW > 0 ? this.formAllW :
					resolveProportionalSide(arg.proportional[1], this.BoxW || boxW, DEFAULT_CROP_WIDTH),
					boxW, boxH, CropBox.minSide(this.min, this.Mdouble));
			}
			if (!size) return false;
			/*以原中心为基准缩放，再夹回截图区内*/
			left = Math.round((this.formLeft || 0) + (this.formAllW || 0) / 2 - size[0] / 2);
			top = Math.round((this.formTop || 0) + (this.formAllH || 0) / 2 - size[1] / 2);
			setCropFrameSize(this, size[0], size[1], true);
			setFormPosition(this, clampRange(left, 0, boxW - size[0]), clampRange(top, 0, boxH - size[1]));
			setFormSize(this, this.formW, this.formH);
		}
		/*配置已经生效：预览按新比例重算，大图原地不动，避免反复切换比例时页面抖动*/
		movePhotoStill(this);
		return true;
	}
	SetProportional(pro) {
		let current;
		let next;
		let changed = false;
		let tipMuted;
		let i;
		if (!this.arg || this._destroyed) return false;
		tipMuted = isApiTipMuted(this);
		/*已载入图片时与其他编辑接口保持一致：保存中、完成界面或锁定时不再改截框；无图片时允许预配置*/
		if (this.artworkW && this.artworkH && !this.canEdit(undefined, tipMuted)) return false;
		current = this.arg.proportional;
		next = normalizeProportional(pro, current);
		/*原地改三项：比例、宽度、高度都与 init 里的 proportional 是同一份配置*/
		for (i = 0; i < 3; i++) {
			if (next[i] === current[i]) continue;
			current[i] = next[i];
			changed = true;
		}
		if (!changed) return false;
		this._cropRestore = false;
		if (!this.runImgUrl) return true;
		/*图片已载入时原地调整截框，避免来回切换比例时反复重载图片、页面猛抖*/
		if (this.applyProportionalInPlace(next[0], isArray(pro))) return true;
		const Type = this.HTML5.ImagesType,
			this_ = this,
			runImgUrl = this.runImgUrl,
			reload = function() {
				this_.reset(true);
				this_.run(runImgUrl[0], runImgUrl[1], runImgUrl[2], undefined, tipMuted);
				this_.HTML5.ImagesType = Type;
			};
		this._preview.close_();
		withWaitTip(this, tipMuted, "tip.changingRatio", 1, reload);
		return true;
	}
	/*外部预览接口: 传配置创建/更新；传 delete 清除界面保留容器；hide/show 控制容器显隐*/
	preview(options, action) {
		if (!this.arg || this._destroyed) return false;
		if (action !== undefined) return runExternalPreviewAction(this, options, action);
		if (isString(options)) {
			const command = resolveExternalPreviewAction(options);
			const first = command && this._extPreviews ? this._extPreviews[0] : false;
			return first ? applyExternalPreviewAction(first, this, command) : false;
		}
		if (!isPlainObject(options)) return false;
		return createOrUpdateExternalPreview(this, options);
	}
	/*外部接口: 同时修改 scopeWidth / scopeHeight / mobileScopeWidth / mobileScopeHeight 四个尺寸配置；
	  支持正数、百分比和 "auto"；传 false 解除覆盖并恢复首次覆盖前的原始配置*/
	setScope(width, height) {
		if (!this.arg || this._destroyed) return false;
		const arg = this.arg;
		const original = arg._spScopeOriginal;
		if (width === false) {
			if (height !== undefined) return false;
			if (!original) return true;
			writeScopeDimensions(arg, original.scopeWidth, original.scopeHeight, original.mobileScopeWidth, original.mobileScopeHeight);
			arg._spScopeOriginal = false;
		} else {
			const w = normalizeScopeValue(width);
			const h = normalizeScopeValue(height);
			if (w === false || h === false) return false;
			const baseWidth = responsiveBaseWidth(arg, false);
			const baseHeight = responsiveBaseHeight(arg, false);
			/*四项配置已完全一致时不重复写入和重排，保持 setScope 幂等*/
			if (scopeDimensionsMatch(baseWidth, baseHeight, arg.mobileScopeWidth, arg.mobileScopeHeight, w, h)) return true;
			if (!original) {
				arg._spScopeOriginal = {
					scopeWidth: baseWidth,
					scopeHeight: baseHeight,
					mobileScopeWidth: arg.mobileScopeWidth,
					mobileScopeHeight: arg.mobileScopeHeight
				};
			} else if (scopeDimensionsMatch(original.scopeWidth, original.scopeHeight, original.mobileScopeWidth, original.mobileScopeHeight, w, h)) {
				/*显式设回原始四项配置时清除覆盖快照，避免后续 false 再做无意义布局*/
				arg._spScopeOriginal = false;
			}
			writeScopeDimensions(arg, w, h, w, h);
		}
		/*配置写入或恢复后统一交给响应式布局刷新 DOM、预览和完成层*/
		this.ResponsiveLayout();
		return true;
	}
	/*放大/缩小已载入的图片: factor 是相对倍数, 1.2 放大 20%, 0.8 缩小 20%*/
	/*调用截图特效: name 支持“美肤”或“美肤效果”; 关闭特效面板后也能直接调用*/
	ApplyEffect(name) {
		const tipMuted = isApiTipMuted(this);
		if (!this.canEdit(undefined, tipMuted)) return false;
		const target = trimText(toDisplayText(name));
		let resolved = "";
		const links = effectLinksOf(this.arg.Effects);
		let link;
		let eventName;
		let label;
		let item;
		let i;
		if (!target) {
			tipWithLang(this, "error.effect.noName", { duration: 2000 }, tipMuted);
			return false;
		}
		const targetLower = target.toLowerCase();
		const lang = this._lang;
		/*先用内置列表解析，不依赖特效 DOM*/
		for (i = 0; i < EFFECT_SOURCES.length; i++) {
			item = EFFECT_SOURCES[i];
			eventName = item[0];
			label = effectLabel(eventName, lang);
			if (eventName === target || label === target || eventName.toLowerCase() === targetLower || label.toLowerCase() === targetLower) {
				resolved = eventName;
				break;
			}
		}
		for (i = 0; i < links.length; i++) {
			link = links[i];
			eventName = link.getAttribute("StrEvent") || "";
			label = trimText(link.textContent);
			if (resolved ? eventName === resolved : (eventName === target || label === target || eventName.toLowerCase() === targetLower || label.toLowerCase() === targetLower)) {
				handleEffectClick(this, this.HTML5, eventName, link, tipMuted);
				return true;
			}
		}
		if (resolved) return this.applyEffectExternal(resolved, tipMuted);
		showErrorTip(this, instanceT(this, "error.effect.notFound") + target, tipMuted, 2000);
		return false;
	}
	/*关闭特效面板时的外部特效入口：预览照常更新，保存时按 effectCropOrder 从原图重新应用*/
	applyEffectExternal(name, tipMuted) {
		if (!this.arg || this._destroyed) return false;
		if (this._gifSource || this._gifRemoteUrl) return this.applyGifEffectExternal(name, tipMuted);
		const HTML5 = this.HTML5;
		const arg = this.arg;
		/*外部入口不改面板高亮，回滚时只恢复特效名*/
		const ctx = effectRollbackCtx(this, false);
		if (effectEntryBlocked(this, tipMuted)) return false;
		if (!HTML5.Images) {
			pointTip(this, "error", instanceT(this, "error.image.notLoaded"), tipMuted);
			return false;
		}
		setEffectBusy(this, true);
		HTML5._effectName = isOriginalEffect(name) ? "" : name;
		/*缓存、Worker / 主线程引擎调度与结果落地都在统一管线里，这里只负责锁与返回值*/
		applyEffectPipeline(this, name, {
			ctx: ctx,
			quality: arg.saveImgQuality,
			flag: 0,
			tipMuted: tipMuted
		});
		return true;
	}
	applyGifEffectExternal(name, tipMuted) {
		const HTML5 = this.HTML5;
		/*外部入口不改面板高亮，回滚时只恢复特效名*/
		const ctx = effectRollbackCtx(this, false);
		if (effectEntryBlocked(this, tipMuted)) return false;
		if (isOriginalEffect(name)) {
			HTML5._effectName = "";
			return applyGifEffectPipeline(this, name, { ctx: ctx, flag: 0, tipMuted: tipMuted });
		}
		setEffectBusy(this, true);
		HTML5._effectName = name;
		return applyGifEffectPipeline(this, name, { ctx: ctx, flag: 0, tipMuted: tipMuted });
	}
	Zoom(factor) {
		factor = safeParseFloat(factor);
		if (!this.canEdit(undefined, isApiTipMuted(this))) return false;
		if (!this.ImgScales || !(factor > 0) || !isFiniteNumber(factor)) {
			return false;
		}
		const arg = this.arg;
		const mainStyle = mainStyleOf(arg);
		let W = safeParseFloat(mainStyle.width) || this.artworkW;
		let scale;
		W *= factor;
		/*高度由宽度按原图比例推导，避免连续缩放时宽高分别取整造成图片比例漂移*/
		let H = Math.round(W / this.ImgScales);
		/*不能小于 min 对应尺寸，也不能超过原图 3 倍，与缩放条保持一致*/
		const minSize = minWorkingSize(arg.proportional[0], this.min);
		const MW = minSize[0];
		const MH = minSize[1];
		if (W < MW) {
			W = MW;
			H = Math.round(W / this.ImgScales);
		}
		if (H < MH) {
			H = MH;
			W = Math.round(H * this.ImgScales);
		}
		if (W > this.artworkW * 3) {
			W = this.artworkW * 3;
			H = Math.round(W / this.ImgScales);
		}
		if (H > this.artworkH * 3) {
			H = this.artworkH * 3;
			W = Math.round(H * this.ImgScales);
		}
		W = Math.round(W);
		H = Math.round(H);
		syncImageWorkSize(this, W, H);
		this.setinitial(arg, true);
		scale = W / this.artworkW;
		this.restoreZoom(scale);
		return true;
	}
	/*图片已在截图区显示后的通知钩子：事件或 option 返回 false 时中止本次加载并回到初始界面；
	  skipAfterLoad 用于 SetProportional 原地重跑，改比例不算重新载图，不重复触发*/
	notifyAfterLoad(image, skipAfterLoad, tipMuted) {
		if (skipAfterLoad) return;
		const afterLoad = this.arg.afterLoad;
		const hasEvent = hasHookListener(this, "afterLoad");
		if (!hasEvent && !isFunction(afterLoad)) return;
		const loadToken = this._loadToken;
		if (hasEvent) {
			const eventResult = dispatchEvent(this, "afterLoad", [image, this], lifecycleAborted, loadToken);
			if (lifecycleAborted(this, loadToken)) return;
			if (eventResult === false) {
				this.again(tipMuted);
				return;
			}
		}
		if (!isFunction(afterLoad)) return;
		const optionResult = invokeHook(afterLoad, this, image, this);
		if (lifecycleAborted(this, loadToken)) return;
		if (optionResult === false) this.again(tipMuted);
	}
	/*从图片地址提取文件名（去掉协议、主机、查询串与 hash），无文件名时按 MIME 补扩展名*/
	/*慢网切图暂存：已有编辑图时先把新图下载成 File，下载完成前旧图与编辑状态保持原样；
	  下载失败/无 File 能力时回落原直连流程，同源失败直接提示并保留当前图*/
	run(ImgUrl, done, SetPro, sourceTypeHint, tipMutedOverride, skipStage) {
		if (!this.arg || this._destroyed) return false;
		const this_ = this;
		const tipMuted = resolveTipMuted(this, tipMutedOverride);
		if (isString(ImgUrl)) ImgUrl = trimText(ImgUrl);
		if (!isString(ImgUrl) || ImgUrl === "") {
			tipWithLang(this, "error.image.badUrl", { duration: 2000 }, tipMuted);
			emitLangError(this, "load", "INVALID_URL", "error.image.badUrl", ImgUrl);
			if (isFunction(done)) done(false);
			return false;
		}
		const allowedTypes = this.arg.imageTypes;
		/*白名单为空表示所有类型都已排除: data/blob 地址也必须拒绝, 不能借协议绕过空名单;
		  非空白名单沿用约定, data/blob 地址不做扩展名限制*/
		if (allowedTypes) {
			const urlExt = allowedTypes.length === 0 || /^(data|blob):/i.test(ImgUrl) ? "" : getImageExtension(ImgUrl);
			if (allowedTypes.length === 0 || (urlExt && !allowedTypes.includes(urlExt))) {
				notifyTypeDenied(this, allowedTypes, { url: ImgUrl }, tipMuted);
				if (isFunction(done)) done(false);
				return false;
			}
		}
		/*校验通过后立即关闭相册并释放残留摄像头，避免旧弹层与媒体流跨图残留*/
		prepareSourceImport(this);
		const html5 = this.HTML5;
		/*比例重算等 SetPro 复跑当前 GIF 特效时, GifEngine 里仍保留生效特效地址;
		  与本地/远端原图地址一起视为同一 GIF 的现有状态，避免把特效烘焙图误当新源释放原图*/
		const gifEffect = SetPro ? GifEngine.currentEffect(this) : false;
		const gifEffectUrl = gifEffect ? gifEffect.url : "";
		const gifStateUrl = (!!this._gifUrl && ImgUrl === this._gifUrl) ||
			(!!this._gifRemoteUrl && ImgUrl === this._gifRemoteUrl) ||
			(!!gifEffectUrl && ImgUrl === gifEffectUrl);
		/*外部远端地址但当前已有编辑图：先下载新图，下载完成前不清理旧图、截框、预览、保存或 GIF 状态*/
		if (!skipStage && !SetPro && !html5.pendingDelivery && !gifStateUrl &&
			hasValidSize(this.artworkW, this.artworkH) && !reusableOriginUrl(html5, ImgUrl) &&
			!isBlobUrl(ImgUrl) && ImgUrl.indexOf("data:") !== 0 &&
			isFunction(window.fetch) && isFunction(window.File)) {
			const stageToken = nextLoadToken(this);
			const stageFail = function() {
				if (isSameOriginImageUrl(ImgUrl)) {
					tipWithLang(this_, "error.image.read", undefined, tipMuted);
					emitLangError(this_, "load", "LOAD_ERROR", "error.image.read", { url: errorUrlText(ImgUrl) });
					if (isFunction(done)) done(false);
					return;
				}
				this_.run(ImgUrl, done, SetPro, sourceTypeHint, tipMuted, true);
			};
			const onBlob = function(blob) {
				if (!isLoadCurrent(this_, stageToken)) return;
				const mime = blob && blob.type ? normalizeMimeType(blob.type) : "";
				const file = createNamedImageFile(blob, ImgUrl, mime);
				if (!file) {
					stageFail();
					return;
				}
				this_.loadFile(file, done, tipMuted, true);
			};
			try {
				fetchSourceWithAbort(this, ImgUrl).then(onBlob, function() {
					if (isLoadCurrent(this_, stageToken)) stageFail();
				});
			} catch (error) {
				stageFail();
			}
			return true;
		}
		/*外部 blob: 地址既没有扩展名, 也拿不到真实源 MIME; 先读取 Blob.type 作为源格式提示再重入 run,
		  避免把上一张图的 ImagesType 当成新图源格式；读取期间不改当前图片状态，读取失败按无源格式继续*/
		if (isBlobUrl(ImgUrl) && !isString(sourceTypeHint) && !gifStateUrl &&
			!html5.pendingDelivery && !reusableOriginUrl(html5, ImgUrl) && isFunction(window.fetch)) {
			const URLFun = urlApiOf(html5);
			const token = nextLoadToken(this);
			const resume = function(type, nextUrl) {
				if (!isLoadCurrent(this_, token)) {
					if (nextUrl) revokeBlobUrl(URLFun, nextUrl);
					return;
				}
				if (this_.run(nextUrl || ImgUrl, done, SetPro, nextUrl ? "image/gif" : type, tipMuted) === false && nextUrl) {
					revokeBlobUrl(URLFun, nextUrl);
				}
			};
			try {
				fetchSourceWithAbort(this_, ImgUrl).then(function(blob) {
					const type = blob && blob.type ? normalizeMimeType(blob.type) : "";
					if (isGifType(type) && !resolveForcedSaveType(this_.arg, type)) {
						/*外部 blob: 动画 GIF 自动模式：用读到的 Blob 建插件自有临时地址进入 GIF 动画管线，原 blob: 地址仍归调用方，清理时不撤销*/
						const owned = createBlobUrl(URLFun, blob);
						if (owned) {
							resume("image/gif", owned);
							return;
						}
						resume("");
						return;
					}
					resume(type);
				}, function() {
					resume("");
				});
			} catch (error) {
				resume("");
			}
			return true;
		}
		/*校验通过后才释放旧状态：无效地址/类型不影响当前图片、完成层与特效保留缓存*/
		releaseLocalResults(this);
		resetCropHookState(this);
		/*换图后上一轮保留的特效名作废，避免新图同名特效被误删*/
		this._keepEffectNames = [];
		/*上一轮异常残留的冻结地址不带到下一张图*/
		this._frozenGifUrl = false;
		/*接手交付信息: openImageSource 预置时直接消费; 外部直接 run 时按入口类型现造*/
		/*普通换图清掉上一轮中断残留的 GIF 冻结标记；一次性交付的强制静态 GIF 通过 pendingDelivery 保留*/
		if (!html5.pendingDelivery) this._freezeGifFirstFrame = false;
		/*原地复跑识别: SetProportional 的 reset(true)→run(runImgUrl[0]) 或外部重复导入当前同一张图时,
		  地址仍等于当前预览/原图/当前显示特效地址 → 沿用现有字段与 objectURL, 不重新交付、不释放(reset 不释放原图)*/
		let reuseOrigin = false;
		if (!html5.pendingDelivery) {
			const reuseUrl = reusableOriginUrl(html5, ImgUrl);
			if (reuseUrl) {
				reuseOrigin = true;
				ImgUrl = reuseUrl;
			}
		}
		let delivery = html5.pendingDelivery || false;
		html5.pendingDelivery = false;
		/*已由 ImageSource 交付的格式以及原地复跑都是最终输出格式，不能再次按目标格式套 saveImgType 映射，避免 png↔jpg 互相翻转*/
		const formatResolved = !!delivery || reuseOrigin;
		const dataType = RE_DATA_IMAGE_MIME.exec(ImgUrl);
		const dataGifType = dataType ? dataType[1] : false;
		if (!delivery && !reuseOrigin) {
			if (dataType) {
				/*外部直接 run(dataURL): 一次性转 Blob, 原字符串立即丢弃(不常驻、不进 originalPackage)*/
				let blob = false;
				try { blob = html5.FormBlob(ImgUrl); } catch (error) { blob = false; }
				const blobUrl = blob ? createBlobUrl(urlApiOf(html5), blob) : "";
				if (blobUrl) {
					delivery = createDelivery({
						blob: blob,
						url: blobUrl,
						objectUrl: true,
						package: blob
					});
					ImgUrl = blobUrl;
				} else {
					delivery = createDelivery({
						url: ImgUrl,
						package: blob || ImgUrl
					});
				}
			} else {
				/*外部 run(url)：远端 URL 直通 / blobURL 由调用方持有*/
				delivery = createDelivery({
					url: ImgUrl,
					package: ImgUrl
				});
			}
		}
		/*进入编辑的地址 = 预览地址(单图=原图 URL; 双图=压缩预览 URL; 原地复跑=当前预览地址)*/
		if (delivery) ImgUrl = delivery.previewUrl || delivery.url || ImgUrl;
		/*导入新图前取消旧保存请求、关掉旧的截图完成界面，并让旧加载失效*/
		this.cancelSave();
		this.clearComplete();
		this._cropRestore = false;
		/*换图后清空上一张图的截框记录位置，避免新图沿用旧中心*/
		this.saveL = this.saveT = false;
		const loadToken = nextLoadToken(this);
		setRunImageUrl(this, ImgUrl);
		/*预览图包：压缩管线已记录 Blob / base64 时保留，直接按地址导入时原样记地址*/
		ensurePreviewPackage(html5, ImgUrl);
		const arg = this.arg;
		let relatImgUrl = ImgUrl;
		let image = new Image();
		const stale = function() {
			if (isLoadCurrent(this_, loadToken)) return false;
			if (image) image.src = "";
			image = null;
			return true;
		};
		const hintedSourceType = isString(sourceTypeHint) ? normalizeMimeType(sourceTypeHint) : "";
		const validHintedType = hintedSourceType.indexOf("image/") === 0 ? hintedSourceType : "";
		/*data URI 没有扩展名, GIF 要按 MIME 识别, 否则动图会被当成静态图;
		   blob: 地址没有扩展名，源格式只认内部传入的 MIME 提示，不再沿用上一张图的 ImagesType*/
		const runSourceType = gifStateUrl || isGifType(dataGifType) || isGifType(validHintedType) ? "image/gif" :
				(dataGifType ? dataGifType :
					(validHintedType ? validHintedType :
						(isBlobUrl(relatImgUrl) ? "" : this.getImageType(relatImgUrl))));
		const sourceIsGif = runSourceType === "image/gif";
		/*saveImgType: 按源格式决定强制输出格式; GIF 强制静态时不走 GIF 动画模块*/
		const forcedSaveType = formatResolved ? false : resolveForcedSaveType(arg, runSourceType);
		if (!formatResolved) html5.ImagesType = saveImgMime(forcedSaveType, defaultSaveMime(runSourceType));
		let reuseGifDisplay = false;
		if (!formatResolved && forcedSaveType && runSourceType === "image/gif") {
			/*强制静态: 切断 GIF 动画模块资源(detachGifAnimation 内部已走 releaseGifSource, 含旧 blob 地址撤销), 加载完成后冻结第一帧作为静态源*/
			detachGifAnimation(this, true);
		} else if (gifStateUrl) {
			/*当前 GIF 原图 / 压缩预览 / 生效特效地址：保留 GIF 源与特效状态，直接复用已有显示地址*/
			reuseGifDisplay = true;
		} else {
			/*换图先彻底释放上一张 GIF(含 blob URL)*/
			releaseGifSource(this);
			if (sourceIsGif) {
				/*换入新的远端 GIF / dataURL GIF 转出的 blob 地址: 保留原地址, _gifUrl 留给压缩预览或留空*/
				this._gifSource = false;
				this._gifUrl = false;
				this._gifRemoteUrl = relatImgUrl;
				/*远端 / data GIF 的预览包先记原始地址，命中压缩后由 StageSource 换成压缩预览 Blob*/
				this._gifPreviewPackage = relatImgUrl;
			} else {
				/*换成静态图: GIF 状态已由 releaseGifSource 彻底释放, 这里只需保持 _gifRemoteUrl=false*/
				this._gifRemoteUrl = false;
			}
		}
		/*真正换入新图前清空外部预览里的上一张图；原地复跑/复用当前 GIF 或特效地址时保留当前预览*/
		if (!reuseOrigin && !reuseGifDisplay) clearExternalPreviewImages(this);
		/*切图: 先撤销旧的特效 URL(BOLBID)与旧静态图对象地址; GIF 的 BOLBID 归 releaseGifSource 管, 不在这里碰*/
		if (!reuseGifDisplay && html5.BOLBID && html5.BOLBID !== relatImgUrl) releaseBlobUrl(html5);
		/*GIF 路径（本地 GIF / 远端 GIF / 强制静态由静态交付处理）保持现状：不套用静态图 delivery 字段*/
		const gifFlow = !!(this._gifSource || this._gifRemoteUrl || (this._gifUrl && relatImgUrl === this._gifUrl));
		if (reuseGifDisplay) {
			/*原图复跑回到已有预览地址（远端 GIF 用压缩预览），特效复跑保持特效地址；
			   预览包继续指向原有 Blob / File 指针，不新建对象也不退回普通地址字符串*/
			const gifEffectActive = !!gifEffectUrl && relatImgUrl === gifEffectUrl;
			const displayUrl = gifEffectActive ? gifEffectUrl : (this._gifUrl || this._gifRemoteUrl || relatImgUrl);
			const packageSource = gifEffectActive ? (gifEffect.blob || relatImgUrl) : (this._gifPreviewPackage || relatImgUrl);
			if (displayUrl !== relatImgUrl) {
				relatImgUrl = displayUrl;
				ImgUrl = displayUrl;
			}
			setPreviewPackage(html5, packageSource, relatImgUrl);
			setRunImageUrl(this, relatImgUrl);
		}
		if (reuseOrigin) {
			/*原地复跑同一张图: 保留既有 original/preview 字段与 objectURL(绝不 releaseOrigin), 只恢复预览包指针;
			   若复跑的是当前特效地址, 预览包指向 BOLBIDBlob(同一 Blob 指针, 不新建解码)*/
			setPreviewPackage(html5, html5.BOLBIDBlob || html5.previewBlob || html5.originalPackage || ImgUrl, ImgUrl);
		} else if (gifFlow) {
			releaseOrigin(html5);
		} else {
			/*静态图: 一次性把原图/预览/尺寸登记到 HTML5, 旧字段由 releaseOrigin 内部释放*/
			applyOriginDelivery(html5, delivery);
		}
		if (!SetPro) {
			html5.EffectsReturn();
			replaceLoaderImage(html5, image);
			releaseEffectCache(this);
			nextMainEffectToken(html5);
		}
		this.defaultShear();
		this.arg = arg;
		if (isHeicUrl(relatImgUrl)) {
			this.loadHeicUrl(relatImgUrl, loadToken, SetPro, done, tipMuted);
			return true;
		}
		bindLoadError(image, function(currentImg, event) {
			if (stale()) return;
			fireLoadImgEve(this_, currentImg, event);
			if (stale()) return;
			this.width = Math.round(this.width);
			this.height = Math.round(this.height);
			if (!hasValidSize(this.width, this.height)) {
				const wrongFile = instanceT(this_, "error.image.wrongFile");
				handleRunError(this_, relatImgUrl, done, {
					tip: wrongFile,
					tipDuration: 3e3,
					code: "LOAD_INVALID_IMAGE",
					message: wrongFile,
					reason: "empty"
				}, tipMuted);
				return;
			}
			/*GIF 首帧冻结：返回本轮可用的地址，冻结失败或令牌失效时返回 null*/
			const resolved = resolveLoadedSource(this_, image, relatImgUrl, loadToken);
			const finishEnter = function(resolvedUrl) {
				if (stale()) return;
				if (!resolvedUrl) { image = null; return; }
				relatImgUrl = resolvedUrl;
				enterEditStage(this_, arg, image, relatImgUrl, done, loadToken, SetPro, tipMuted);
				/*afterLoad 内重新 run / again / destroy 或事件返回 false 回到初始界面时，旧流程已失效，不再碰新一轮状态*/
				if (stale()) return;
				/*强制静态 GIF 冻结成功时, loader Image(常规流程里同时是 HTML5.Images 特效源)切到静态首帧 URL,
				   丢弃动图解码; 尺寸已在 enterEditStage 内读旧 image 完成, 重复 load 不会重跑回调(LoadErrorHandler 一次性解绑)*/
				const frozenGifUrl = this_._frozenGifUrl;
				this_._frozenGifUrl = false;
				if (frozenGifUrl && image) {
					try {
						image.src = html5.Images === image ? frozenGifUrl : "";
					} catch (error) {
						/*极端环境给已卸载图像写 src 失败不影响后续清空引用*/
					}
				}
				relatImgUrl = null;
				ImgUrl = null;
			};
			const resolvedThen = getThen(resolved);
			if (resolvedThen) {
				/*强制静态 GIF 冻结为异步 toBlob: 等静态 Blob/objectURL 落地后再进入编辑态*/
				resolvedThen.call(resolved, finishEnter, function() {
					if (stale()) return;
					handleRunError(this_, relatImgUrl, done, undefined, tipMuted);
				});
				return;
			}
			finishEnter(resolved);
		}, function() {
			if (stale()) return;
			handleRunError(this_, relatImgUrl, done, undefined, tipMuted);
		});
		withWaitTip(this, tipMuted, "tip.creating", 1);
		/*立即开始解码图片，不再等待提示动画的定时器，避免后台标签页被节流*/
		/*取图分流交给 StageSource: 只决定解码方式, 裁剪与 DOM 初始化仍在 run*/
		StageSource.attach(this, image, relatImgUrl, {
			token: loadToken,
			forcedSaveType: forcedSaveType,
			/*已有 GIF 状态（含当前特效与压缩预览）直接沿用显示地址，避免重复探测/压缩覆盖当前画面*/
			reuseGifDisplay: reuseGifDisplay,
			setUrl: function(src) {
				relatImgUrl = src;
			}
		});
		return true;
	}
	/*桌面拍照结果按 loadImgZip 处理后再进入裁剪流程；原拍照图保留给保存*/
	loadCapturedImage(source) {
		if (!this.arg || this._destroyed) return;
		const allowedTypes = this.arg.imageTypes;
		/*拍照结果是 JPEG, 类型限制同样生效, 避免内部直达渲染管线绕过最终白名单*/
		if (allowedTypes && !allowedTypes.includes("jpeg")) {
			notifyTypeDenied(this, allowedTypes);
			return;
		}
		const this_ = this,
			zip = this.arg.loadImgZip,
			forcedSaveType = resolveForcedSaveType(this.arg, "image/jpeg"),
			type = saveImgMime(forcedSaveType, "image/jpeg");
		const loadToken = nextLoadToken(this);
		const previousImagesType = this.HTML5.ImagesType;
		prepareSourceImport(this);
		this.HTML5.ImagesType = type;
		const sourceIsBlob = isBlobOrFile(source);
		if (!sourceIsBlob && !zip) {
			this.run(source, undefined, undefined, undefined, false);
			return;
		}
		const options = {
			source: source,
			type: type,
			previewQuality: CAMERA_PREVIEW_QUALITY,
			guard: makeLoadGuard(this_, loadToken),
			success: function(previewUrl) {
				this_.run(previewUrl, undefined, undefined, undefined, false);
			},
			fail: function() {
				this_.HTML5.ImagesType = previousImagesType;
				this_.run(source, undefined, undefined, undefined, false);
			}
		};
		/*新拍照入口直接给 Blob: 零 base64、零 FormBlob, 原图 Blob 直接作为唯一真身进统一管线;
		  失败时转 loadFile 兜底，与普通 JPEG 预览失败回落 run 保持一致*/
		if (sourceIsBlob) {
			options.mime = "image/jpeg";
			options.forcedSaveType = forcedSaveType;
			options.keepGif = false;
			options.originalBlob = source;
			options.fail = function() {
				this_.HTML5.ImagesType = previousImagesType;
				this_.loadFile(source, undefined, false);
			};
		}
		openImageSourceFor(this, options);
	}
	/*按地址导入 HEIC / HEIF: 下载与转码都交给统一入口, 转出的 PNG 再按普通图片走裁剪流程*/
	loadHeicUrl(url, loadToken, SetPro, done, tipMuted) {
		const this_ = this;
		/*HEIC 失败统一回到初始选图界面并释放本轮状态，再提示/上报/回调；无 fetch 与下载转码失败共用同一清理链*/
		const failHeic = function(code, langKey, detail) {
			resetAfterLoadFailure(this_, tipMuted);
			tipWithLang(this_, langKey, undefined, tipMuted);
			emitLangError(this_, "load", code, langKey, detail);
			if (isFunction(done)) done(false);
		};
		if (!isFunction(window.fetch)) {
			failHeic("HEIC_UNSUPPORTED", "error.heic.unsupported", { url: url });
			return;
		}
		showHeicConvertingTip(this, tipMuted);
		openImageSourceFor(this, {
			source: url,
			guard: makeLoadGuard(this_, loadToken),
			success: function(DataUrl) {
				this_.run(DataUrl, done, SetPro, undefined, tipMuted);
			},
			fail: function(reason, detail) {
				if (reason === "fetch") {
					failHeic("HEIC_LOAD_ERROR", "error.heic.readCors", detail);
					return;
				}
				failHeic("HEIC_DECODE_ERROR", "error.heic.convertHint", reason === "convert" ? detail : undefined);
			}
		});
	}
	/*从外部 input 的 File 对象导入图片: 自动校验类型/大小, 按 loadImgZip 压缩后载入; callback 收到加载完成的图片对象或 false
	   fromRunUrl 表示由 run 慢网预下载转入的远端源，跳过本地文件大小/类型限制以保持 run 原有行为*/
	loadFile(file, callback, tipMutedOverride, fromRunUrl) {
		const this_ = this;
		if (!this.arg || this._destroyed) {
			if (isFunction(callback)) callback(false);
			return false;
		}
		const tipMuted = resolveTipMuted(this, tipMutedOverride);
		const previousImagesType = this.HTML5.ImagesType;

		function fail(message, code, detail) {
			this_.HTML5.ImagesType = previousImagesType;
			showErrorTip(this_, message, tipMuted);
			this_.emitError("load", code || "LOAD_ERROR", message, detail);
			if (isFunction(callback)) callback(false);
			return false;
		}

		if (!file || !isFiniteNumber(file.size)) {
			return fail(instanceT(this_, "error.file.choose"), "INVALID_FILE", file || null);
		}
		const fileName = file.name || "";
		const maxSize = this.arg.selectImgSize * 1024 * 1024;
		const fileInfo = ImageSource.describeFile(file, file.type, this.arg);
		const fileType = fileInfo.mime;
		const heic = fileInfo.isHeic;
		const type = fileInfo.saveType;
		const forcedSaveType = fileInfo.forcedSaveType;
		/*先按真实 MIME 排除明确的非图片类型(text/plain 等), 避免被误报成“白名单不允许”;
		  通用二进制 MIME 交给扩展名白名单和浏览器解码，兼容 imageTypes 自定义格式*/
		if (!fromRunUrl && !heic && fileType && fileType !== "application/octet-stream" && (
			!/^image\//i.test(fileType) ||
			(!this.arg.imageTypes && !LOAD_ALLOWED_TYPES.includes(fileType))
		)) {
			return fail(instanceT(this_, "error.file.chooseTypes"), "UNSUPPORTED_TYPE", {
				fileName: fileName,
				fileType: fileType,
				size: file.size
			});
		}
		const nameExt = getImageExtension(fileName);
		const mimeExt = getExtensionByType(fileType);
		/*扩展名与真实 MIME 只要有一方能识别，就都必须落在最终白名单内，避免改名文件绕过排除列表*/
		if (!fromRunUrl && this.arg.imageTypes && (
			(!nameExt && !mimeExt) ||
			(nameExt && !this.arg.imageTypes.includes(nameExt)) ||
			(mimeExt && !this.arg.imageTypes.includes(mimeExt))
		)) {
			return fail(imageTypeDeniedMessage(this.arg.imageTypes, this_), "TYPE_NOT_ALLOWED", {
				fileName: fileName,
				fileType: fileType,
				allowed: this.arg.imageTypes
			});
		}
		if (!fromRunUrl && file.size <= 0) {
			return fail(instanceT(this_, "error.file.empty"), "EMPTY_FILE");
		}
		if (!fromRunUrl && file.size > maxSize) {
			return fail(instanceT(this_, "error.file.tooBig") + Math.round(maxSize / 1024 / 1024) + "M", "FILE_TOO_LARGE", {
				size: file.size,
				maxSize: maxSize
			});
		}
		if (!window.FileReader) {
			return fail(instanceT(this_, "error.file.localUnsupported"), "READER_UNSUPPORTED");
		}
		/*校验通过后才关闭相册、释放摄像头并占用新令牌：无效文件不影响当前图片、相册、完成层与相机占用；本地结果地址等真正导入新图时由 run 释放*/
		prepareSourceImport(this);
		const loadToken = nextLoadToken(this);
		const keepGif = fileType === "image/gif" && !forcedSaveType;
		const sourceFile = fileType === "image/gif" && forcedSaveType ? null : file;
		/*强制静态 GIF 的旧动画源等读取成功进入 run 时再统一释放；读取失败则保留当前图片的 GIF 状态*/
		/*HEIC 的 PNG 只作为加载/裁剪基准, 截图输出默认 JPEG; saveImgType 强制时按强制格式; HEIC 解码成功后再写入类型, 避免失败污染当前图片*/
		/*本地导入统一走 ImageSource: 这里只补充实例、格式与并发令牌；ImagesType 等交付成功进入 run 前再写，压缩/读取期间不污染当前图*/
		const startRead = function() {
			/*等待提示期间已换图/销毁：旧令牌直接放弃，避免本地 GIF/HEIC 分支提前清理当前图片状态*/
			if (this_._destroyed || !isLoadCurrent(this_, loadToken)) return;
			openImageSourceFor(this_, {
				source: file,
				mime: fileType,
				type: type,
				forcedSaveType: forcedSaveType,
				keepGif: keepGif,
				originalBlob: sourceFile,
				guard: makeLoadGuard(this_, loadToken),
				success: function(previewUrl) {
					if (!keepGif && !heic) this_.HTML5.ImagesType = type;
					this_.run(previewUrl, callback, undefined, undefined, tipMuted);
				},
				fail: function(reason, detail) {
					if (reason === "gif") {
						fail(instanceT(this_, "error.gif.noAnim"), "GIF_UNSUPPORTED");
					} else if (reason === "read") {
						fail(instanceT(this_, "error.image.readRetry"), "READ_ERROR");
					} else if (reason === "convert") {
						fail(instanceT(this_, "error.heic.convertHint"), "HEIC_DECODE_ERROR", detail);
					} else {
						fail(instanceT(this_, "error.image.decode"), "DECODE_ERROR");
					}
				}
			});
		};
		if (heic) {
			showHeicConvertingTip(this, tipMuted);
			startRead();
		} else {
			/*内置“选择图片”与外部 loadFile 共用同一流程：提示入场后再开始读取*/
			withWaitTip(this_, tipMuted, "tip.loading", 10, startRead);
		}
		return true;
	}
	on(name, fun) {
		if (this._destroyed) return this;
		if (isFunction(fun)) {
			const key = eventKeyOf(name);
			(this._events[key] || (this._events[key] = [])).push(fun);
			if (key === EVENT_CROP_CHANGE) syncCropHookActive(this);
		}
		return this;
	}
	/*解绑事件监听：不传 callback 时移除该事件全部回调，传 callback 时移除对应指针；
	  约定：本方法直接索引遍历，不使用内嵌闭包或带回调的数组方法*/
	off(name, callback) {
		const key = eventKeyOf(name);
		const events = this._events;
		const list = events[key];
		let next;
		let i;
		if (!list) return this;
		if (callback === undefined) {
			delete events[key];
		} else {
			if (!isFunction(callback)) return this;
			next = [];
			for (i = 0; i < list.length; i++) {
				if (list[i] !== callback) next.push(list[i]);
			}
			if (next.length === list.length) return this;
			if (next.length) events[key] = next;
			else delete events[key];
		}
		if (key === EVENT_CROP_CHANGE) syncCropHookActive(this);
		return this;
	}
	emit(name) {
		return dispatchEvent(this, name, Array.prototype.slice.call(arguments, 1));
	}
	getImageType(url) {
		const ext = getImageExtension(url);
		return (ext && EXT_TO_MIME[ext]) || "image/jpeg";
	}
	closeCamera() {
		/*先摘掉实例引用并释放流, dialog 的 close 事件再进来时不会重复关闭*/
		try {
			releaseCamera(this);
		} finally {
			hideCameraBox(this.dom && this.dom.CamBox);
		}
	}
	buildDOM(arg) {
		const p = this.idPrefix;
		let container = arg.container;
		let html;
		let wrap;
		/*任一布局启用特效栏就保留面板节点，另一布局在布局切换时隐藏*/
		const effectsOn = effectsEnabled(arg, false) || effectsEnabled(arg, true);
		const imageAccept = getImageAccept(arg.imageTypes);
		let albumHTML;
		const albumItems = [];
		container = resolveContainerElement(container);
		if (!container || !isFunction(container.appendChild)) throw langError("error.init.container");
		arg.container = container;
		const effectsHTML = buildEffectsMarkup();
		albumHTML = buildAlbumMarkup(arg.album, albumItems);
		/*以实际渲染的有效项为准，点击与追加导入都直接读 arg.album*/
		arg.album = albumItems;
		html = buildWidgetHTML(arg, p, effectsHTML, albumHTML, imageAccept);
		wrap = document.createElement("div");
		wrap.className = "shearphoto-widget";
		wrap.innerHTML = html;
		container.appendChild(wrap);
		this._hasStretchHandles = hasStretchHandles(arg);
		this.dom = queryDom(p, !this._hasStretchHandles);
		applyArgShortcuts(arg, this.dom, effectsOn);
	}
	bindUI() {
		prepareUI(this);
		bindToolbar(this);
		const up = createUploader(this);
		const noCamera = bindCameraUI(this, up);
		bindAlbumUI(this, noCamera);

	}

	init(arg) {
		let selectBoxRoot;
		if (!isObject(arg)) throw langError("error.init.invalid");
		if (this.arg) throw langError("error.init.duplicated");
		if (this._destroyed) throw langError("error.init.destroyed");
		normalizeInitOptions(arg);
		/*核心样式随脚本发布: 第一次 init 时注入, 页面不再需要 <link>; injectCss:false 可关闭*/
		if (arg.injectCss !== false) injectCss();
		/*插件依赖目录：已在 normalizeInitOptions 归一化，页面内共享同一套静态资源*/
		shearphoto.pluginUrl = arg.pluginUrl;
		const mobileUI = arg.mobileUI;
		/*强制使用 HTML5, 本地压缩、本地截图后直接提交*/
		this.HTML5.IfHTML5(this.transform, true);
		if (!this.HTML5.canvas) throw langError("error.upload.unsupported");
		/*container 必填，由 buildDOM 统一校验并挂载；缺失时直接报错*/
		this.buildDOM(arg);
		/*工具条升到根节点，横向拉满整个插件宽度（含左侧特效栏）*/
		if (arg.Shearbar && arg.Shearbar.parentNode && arg.Shearbar.parentNode.parentNode) {
			arg.Shearbar.parentNode.parentNode.appendChild(arg.Shearbar);
		}
		/*移动端选图界面升到根节点，未选图时可占满整行宽度*/
		selectBoxRoot = mobileUI && arg.SelectBox && arg.SelectBox.parentNode && arg.SelectBox.parentNode.parentNode && arg.SelectBox.parentNode.parentNode.parentNode;
		if (selectBoxRoot) selectBoxRoot.appendChild(arg.SelectBox);
		/*移动端布局由类名驱动，让 mobileBreakpoint / mobile 参数真正控制排版*/
		if (mobileUI && this.dom && this.dom.root) {
			const widget = widgetOf(this);
			addClass(widget, "shearphoto-mobile");
			if (previewEnabled(arg, true)) addClass(widget, "shearphoto-mobile-preview");
			syncMobileMetrics(arg, widget, false);
		}
		/*特效栏宽度变量桌面和移动端都要同步*/
		const widget = widgetOf(this);
		syncEffectsWidth(arg, widget, false);
		applyBgStyle(arg);
		/*isTouch:false 时不限制浏览器触摸手势，各模式统一放开默认 touch-action*/
		const noTouch = skipTouchEvents(arg);
		const pointerEvents = noTouch && typeof window.PointerEvent === "function";
		if (noTouch) widget.style.touchAction = "auto";
		if (!arg.scope) throw langError("error.init.containerScope");
		this.arg = arg;
		setCropBoxVisible(this, false);
		if (pointerEvents) {
			const touchGuard = new TouchGuardHandler();
			this.addEvent(widget, {
				pointerdown: [touchGuard, { capture: true, passive: false }],
				click: [touchGuard, { capture: true }]
			});
		} else if (noTouch) {
			createLegacyTouchGuard(widget, this._domEvents);
		}
		const autoLoadImg = arg.autoLoadImg;
		/*option 钩子或提前通过 on 订阅的 cropChange 监听器存在时才启用钩子计算*/
		syncCropHookActive(this);
		/*按参数与当前断点同步截框类名（手柄显隐/圆形）与遮罩*/
		syncCropBoxState(this);
		/*未载入图片时不设置手势光标，等进入编辑态后再按 cursor 配置写入*/
		/*供预览/特效面板切换显示状态时回调，重新计算移动端宽度*/
		arg._spInstance = this;
		LIVE_INSTANCES.add(this);
		/*支持在 init 里直接传 complete 回调；也保留 photo.complete = fn 的写法*/
		if (isFunction(arg.complete)) this.complete = arg.complete;
		setStyleIfChanged(arg.Shearbar, "display", "none");
		applyScopeSize(this, arg.scopeWidth, arg.scopeHeight);
		const scopeparentNode = arg.scope.parentNode;
		setLayoutWidth(scopeparentNode, arg.scopeWidth + "px", arg.mobileUI);
		setLayoutWidth(scopeparentNode.parentNode, arg.scopeWidth + "px", arg.mobileUI);
		applyCropBorder(arg);
		/*未生成拉伸手柄时不写入手柄尺寸变量*/
		if (this._hasStretchHandles !== false) applyCropHandleSize(arg);
		this._preview.arg = arg;
		/*工具条拉满整个插件宽度，旋转按钮分列滑条左右*/
		setLayoutWidth(arg.Shearbar, "100%", arg.mobileUI);
		/*安卓长按图片会弹出“保存图片”菜单并打断拖动，编辑态统一屏蔽截图区右键/长按菜单；
		  完成界面（桌面端挂在截图区内）保留右键，方便直接另存结果图*/
		this.addEvent(arg.scope, {
			dragstart: preventDefaultEvent,
			contextmenu: function(event) {
				if (!(arg._spInstance && arg._spInstance._completed)) preventDefaultEvent(event);
			}
		});
		if (arg.mode === "magnifier") {
			const handler = new MagnifierHoverHandler(this);
			this._magnifierHoverHandler = handler;
			/*截框仅作放大镜显示层，不拦截鼠标/触摸；触摸事件复用 bindPinch 已绑定的 scope 触摸监听*/
			arg.form.parentNode.style.pointerEvents = "none";
			/*isTouch:true 时禁止图片区触摸滚动；false 时初始化已统一放开 widget 的 touch-action*/
			if (!noTouch) arg.relat.style.touchAction = "none";
			/*isTouch:true 只绑鼠标事件，不引入任何 pointer 判断；触摸由 bindPinch 的 touch 事件单独处理。
			  isTouch:false 且支持 PointerEvent 时才用 pointer 事件并按 pointerType 排除触摸，避免 iOS 合成 mouse 触发白框*/
			if (pointerEvents) {
				this.addEvent(arg.relat, {
					pointermove: [handler, { passive: true }],
					pointerleave: handler
				});
			} else {
				this.addEvent(arg.relat, { mousemove: handler, mouseleave: handler });
			}
			/*窗口失焦、尺寸变化或刷新卸载时复用同一个 handler 隐藏/保存最后指针位置*/
			this.addEvent(window, { blur: handler, resize: handler, pagehide: handler });
		}
		if (arg.Effects) {
			const EffectsA = effectLinksOf(arg.Effects);
			let EffectsAi;
			this.HTML5.artwork = this.HTML5.Aclick = EffectsA[0];
			for (let i = 0; i < EffectsA.length; i++) {
				EffectsAi = EffectsA[i];
				EFFECT_NODES.set(EffectsAi, { instance: this, html5: this.HTML5, effectName: EffectsAi.getAttribute("StrEvent") });
				this.addEvent(EffectsAi, "click", onEffectClick);
			}
		}
		this.bindUI();
		this.bindPinch();
		removeNode(this.dom.loading);
		this.bindResponsive();
		/*自动加载与外部接口共用同一静音判定；提示状态在初始化时确定，避免 ready 修改开关后显隐与 run 不一致*/
		const autoLoadSilent = !!autoLoadImg && isApiTipMuted(this);
		if (autoLoadSilent) {
			setInstanceRootVisible(this, false);
		} else {
			setInstanceRootVisible(this, true);
			showSourceTip(this);
		}
		const langTokenBeforeReady = this._langToken;
		fireReady(this, arg);
		/*语言包必须等插件加载完毕(ready 之后)再请求; ready 内已销毁或自行切换语言时不再用 init 的 lang 反覆盖*/
		if (!this._destroyed && this._langToken === langTokenBeforeReady) applyInitLang(this, arg);
		if (autoLoadImg && this._loadToken === 0) {
			if (this.run(autoLoadImg, undefined, undefined, undefined, autoLoadSilent) === false && autoLoadSilent) {
				setInstanceRootVisible(this, true);
			}
		}
		return this;
	}
	/*监听窗口变化，动态切换移动端布局 / 调整编辑区尺寸*/
	bindResponsive() {
		const this_ = this;
		const arg = this.arg;
		let handleChange;
		if (this._responsiveBound || !arg || !arg.container) return;
		this._responsiveBound = true;
		/*事件回调只排队：视口与容器宽度的布局读取统一放到帧内，避免三路通知各自强制一次布局；
		  逐帧重排已经覆盖拖动过程，最后一帧就是最终尺寸，不再额外做延时重排*/
		handleChange = function() {
			if (!this_.arg || !this_.arg.container) return;
			this_.scheduleResponsiveLayout();
		};
		this.addEvent(window, "resize", handleChange);
		this.addEvent(window, "orientationchange", handleChange);
		/*记录初始尺寸，跳过 ResizeObserver 对初始布局的重复通知*/
		this.updateResponsiveBaseline(this.measureResponsiveFrame());
		if (isFunction(window.ResizeObserver)) {
			this._resizeObserver = new window.ResizeObserver(handleChange);
			this._resizeObserver.observe(arg.container);
		}
	}
	/*响应式测量帧：视口尺寸、布局模式、容器布局实测一次算齐，
	  排版与去重基准共用同一份数据，避免同一帧内重复读布局触发强制重排*/
	measureResponsiveFrame(containerWidth) {
		const arg = this.arg;
		const viewportSize = readViewportSize();
		const mobileLayout = isMobileLayout(arg, viewportSize);
		const widget = widgetOf(this);
		const editing = responsiveEditing(this);
		const baseWidth = responsiveBaseWidth(arg, mobileLayout);
		/*固定像素宽度且非编辑态时排版只用容器自身宽度，不必走祖先链测量*/
		const info = isString(baseWidth) || editing ? measureContainerLayoutWidth(arg.container, widget) : null;
		const resolved = resolveResponsiveContainerWidth(arg, widget, mobileLayout, baseWidth, editing, containerWidth, info);
		return {
			viewportSize: viewportSize,
			mobileLayout: mobileLayout,
			widget: widget,
			editing: editing,
			baseWidth: baseWidth,
			info: info,
			layoutWidth: resolved.layoutWidth,
			width: resolved.width
		};
	}
	/*记录本轮响应式基准，避免 resize / ResizeObserver 重复重排；
	  宽度与布局模式取自同一次测量，保证去重口径和排版口径一致；
	  布局模式也参与比较：跨断点时即使两种模式排版宽度相同也要重排一次*/
	updateResponsiveBaseline(frame) {
		const viewportSize = frame.viewportSize;
		this._responsiveLastWidth = frame.width;
		this._responsiveLastMobile = frame.mobileLayout;
		this._responsiveLastViewportWidth = viewportSize[0];
		this._responsiveLastViewportHeight = viewportSize[1];
	}
	/*响应式收尾：移动端 widget 像素宽度已在布局前同步断开宽度循环；
	  桌面端恢复 widget 原样式并记录上次桌面外框宽度，供跨断点探测使用，最后刷新响应式基准*/
	commitResponsiveLayout(widget, containerWidth, mobileLayout) {
		const arg = this.arg;
		let root;
		let outer;
		if (!mobileLayout) {
			root = this.dom && this.dom.root;
			outer = root ? parseFloat(root.style.width) || 0 : 0;
			if (widget && arg._spMobileWidgetSaved) {
				widget.style.width = arg._spMobileWidgetSaved.width;
				widget.style.maxWidth = arg._spMobileWidgetSaved.maxWidth;
				arg._spMobileWidgetSaved = null;
			}
			this._spDesktopOuter = outer > 0 ? outer : containerWidth;
		}
		/*外部预览按 auto/百分比宽高随布局同步；未创建/隐藏/删除时不进入同步逻辑*/
		if (hasVisibleExternalPreview(this)) syncVisibleExternalPreviewLayouts(this);
		/*排版后重新量一次容器宽度作为基准：下一轮测量用的是同一套解析口径，尺寸没变时不会多余重排*/
		this.updateResponsiveBaseline(this.measureResponsiveFrame());
	}
	/*按当前容器和视口重新计算布局; containerWidth 由调用方传入时复用, 避免重复读取布局;
	  frame 由调用方传入时复用已测好的视口、布局模式与容器布局，避免同一帧内重复读布局*/
	ResponsiveLayout(containerWidth, retry = 0, frame) {
		const arg = this.arg;
		let preview;
		let previewBase;
		let previewBaseWidth;
		let hasPreview;
		let effectsShown;
		let mobileLayout;
		let baseWidth;
		let baseHeight;
		let effectsWidth;
		let effectsSetting;
		let effectsMax;
		let previewPixels;
		let previewAreaWidth;
		let chromeWidth;
		let gaps;
		let layout;
		let size;
		let previewSame = true;
		if (!arg || !arg.scope || arg._spBaseWidth === undefined) return;
		/*测量帧只建一次：视口、布局模式、容器布局实测、编辑态与容器宽度全部复用*/
		const measure = frame || this.measureResponsiveFrame(containerWidth);
		mobileLayout = measure.mobileLayout;
		const widget = measure.widget;
		const editing = measure.editing;
		/*PC 用 scopeWidth/scopeHeight, 移动端用 mobileScopeWidth/mobileScopeHeight*/
		baseWidth = measure.baseWidth;
		baseHeight = responsiveBaseHeight(arg, mobileLayout);
		containerWidth = measure.width;
		if (mobileLayout && widget) containerWidth = probeMobileHostWidth(arg, widget, containerWidth);
		if (arg.mobileUI && !mobileLayout && widget) containerWidth = probeDesktopAutoWidth(this, arg, widget, containerWidth);
		syncMobileWidgetWidth(arg, widget, containerWidth, mobileLayout);
		/*特效栏宽度按当前容器宽度重新解析; auto 先让 CSS 撑开, 再读实际宽度*/
		effectsSetting = arg.effectsWidth;
		effectsMax = effectsMaxWidth(containerWidth);
		/*特效区最大宽度 = 容器宽度 x 0.2: 上限写进 CSS 变量, auto 撑开时也在这里截断, 文字用省略号*/
		if (widget) setWidgetVar(widget, "--shearphoto-effects-max-width", effectsMax > 0 ? effectsMax + "px" : null);
		if (effectsSetting !== "auto") {
			arg._spEffectsWidth = clampEffectsWidth(resolveScopeValue(effectsSetting, containerWidth), containerWidth);
		}
		/*特效栏先按目标布局同步显隐：选图/完成态隐藏，编辑态由 isEffects / mobileIsEffects 决定*/
		syncEffectsDisplay(arg, effectsEnabled(arg, mobileLayout) && editing);
		/*特效栏显隐、断点判定一次 pass 只算一次，向下复用*/
		effectsShown = effectsVisible(arg, mobileLayout);
		syncEffectsWidth(arg, widget, effectsShown);
		if (effectsSetting === "auto") {
			/*syncEffectsWidth 只在状态变化时写 class/变量：稳态下这里读宽度不会触发写后读的强制同步布局*/
			arg._spEffectsWidth = clampEffectsWidth(measureEffectsWidth(arg, effectsShown), containerWidth);
		}
		/*当前布局没有预览配置时，预览不占布局宽度，也不做排列计算*/
		previewBase = editing ? previewBaseFor(arg, mobileLayout) : false;
		hasPreview = hasPreviewBase(previewBase);
		/*特效区宽、两侧栏间隔都实时占容器宽度；关闭的侧栏对应部分为 0*/
		effectsWidth = effectsShown ? arg._spEffectsWidth : 0;
		/*预览百分比使用稳定布局宽度作基准；否则固定 scopeWidth 的内容撑开型容器会被预览撑大后反复迭代。
		  百分比判定与像素解析都按配置引用缓存：同一份配置每轮只解析一次*/
		previewBaseWidth = containerWidth;
		if (hasPreview && previewPercentFlag(this, previewBase)) {
			previewBaseWidth = measure.layoutWidth || containerWidth;
		}
		/*预览配置解析成像素并封顶，两个排版分支和迭代过程共用，避免重复解析百分比；
		  预览关闭时不计算上限也不解析预览配置*/
		previewPixels = hasPreview ? capPreviewSizes(clonePreview(previewPixelsCache(this, previewBase, previewBaseWidth)), Math.max(0, (previewBaseWidth - effectsWidth) * PREVIEW_MAX_RATIO)) : [];
		/*间隔只读一次: 截图区排版用 total, 移动端工具条占位直接复用 preview*/
		gaps = pluginGaps(arg, this._preview.dom, effectsShown, hasPreview);
		chromeWidth = effectsWidth + gaps.total;
		preview = hasPreview ? clonePreview(previewBase) : arg.preview;
		const room = Math.max(0, containerWidth - chromeWidth);
		if (!editing) {
			/*初始选图界面没有特效区和预览区：宽高取设定值与容器宽度的较小值*/
			size = resolveScopeSize(baseWidth, baseHeight, containerWidth, containerWidth);
		} else if (!hasPreview) {
			/*预览关闭：只按特效区宽度排版，不进入预览排列*/
			size = resolveScopeSize(baseWidth, baseHeight, containerWidth, room);
		} else {
			/*预览单格白边框占用: 移动端 1pxx2, 桌面 2pxx2; 排列和占位宽度都按这个值算*/
			const previewBorder = previewBorderWidth(mobileLayout);
			/*截图区优先：先按设定宽高给截图区留够位置，预览等比缩小到剩余宽度；
			   预览优先在一列里上下排，超过截图区高度才换到右侧新列*/
			const wantWidth = resolveScopeValue(baseWidth, containerWidth);
			const want = resolveScopeSizeFromWidth(baseWidth, baseHeight, wantWidth, room);
			layout = fitPreviewBesideScope(previewPixels, wantWidth, want.height, room, previewBorder);
			if (layout) {
				preview = layout.sizes;
				size = resolveScopeSizeFromWidth(baseWidth, baseHeight, wantWidth, room - layout.width);
			}
			if (!size) {
				/*设定尺寸本身占满可用宽度(例如 100% / auto): 截图区和预览互相约束, 迭代到稳定*/
				const fitted = fitPreviewScope(previewPixels, baseWidth, baseHeight, containerWidth, chromeWidth, previewBorder);
				preview = fitted.preview;
				size = fitted.size;
				layout = fitted.layout;
				/*预览全部无效时按没有预览的规则收尾*/
				if (!size) size = resolveScopeSize(baseWidth, baseHeight, containerWidth, room);
			}
		}
		/*特效栏 auto 宽度在高度出现滚动条后会变宽：按最终截框高度复测一次，
		  宽度变化时用新宽度重排，避免组件外框超出容器可用宽度*/
		if (effectsSetting === "auto" && effectsShown && size && arg.Effects) {
			syncEffectsHeight(arg, size.height);
			const finalEffectsWidth = clampEffectsWidth(measureEffectsWidth(arg, effectsShown), containerWidth);
			if (finalEffectsWidth > 0 && finalEffectsWidth !== arg._spEffectsWidth && retry < 4) {
				arg._spEffectsWidth = finalEffectsWidth;
				return this.ResponsiveLayout(containerWidth, retry + 1);
			}
		}
		/*移动端工具条只在特效区和截图区之间居中：记下预览区实际占位（含间隔）；
		   预览未显示时不补占位，工具条跟随特效区 + 截图区居中*/
		previewAreaWidth = hasPreview && layout && previewVisible(this._preview) ? layout.width + gaps.preview : 0;
		arg._spPreviewAreaWidth = previewAreaWidth;
		/*视口宽度变化时百分比预览会重新解析，尺寸没变也要同步预览格子；预览关闭时跳过*/
		if (hasPreview) {
			if (isArray(preview) && isArray(arg.preview) && preview.length === arg.preview.length) {
				for (let i = 0; i < preview.length; i++) {
					if (preview[i][0] !== arg.preview[i][0] || preview[i][1] !== arg.preview[i][1]) {
						previewSame = false;
						break;
					}
				}
			} else if (preview !== arg.preview) {
				previewSame = false;
			}
		}
		if (size.width === arg.scopeWidth && size.height === arg.scopeHeight && mobileLayout === arg.mobileUI) {
			if (!previewSame) {
				/*仅预览尺寸随视口变化：只同步预览格子，不重排整张图；节点重建时重算一轮布局*/
				const oldPreviewDom = this._preview.dom;
				arg.preview = preview;
				syncPreviewDom(this, arg);
				if (restartAfterPreviewSync(this, containerWidth, retry, oldPreviewDom)) return;
				this.syncPreviewSize(arg);
				if (previewVisible(this._preview)) {
					this._preview.open_(arg);
				}
			}
			/*跨断点重建预览 DOM 时，上一轮在真正重排前就 return 了：
			   截图区 DOM 可能还停在上一个断点的尺寸，这里按最终尺寸补一次同步*/
			let resized = false;
			const selectBoxWidth = arg.mobileUI ? "" : size.width + "px";
			/*选择器尺寸也要和截框一起同步：编辑态收窄后完成界面恢复初始尺寸，再次回到选图界面时
			  若只判断截图区样式, 隐藏期间残留旧宽度的选择器会跳过 resizeLayout, 导致选图按钮居中偏移*/
			if (arg.scope.style.width !== size.width + "px" ||
				arg.scope.style.height !== size.height + "px" ||
				(arg.SelectBox && (arg.SelectBox.style.width !== selectBoxWidth ||
					arg.SelectBox.style.height !== size.height + "px"))) {
				this.resizeLayout();
				resized = true;
			}
			if (!resized) {
				/*预览尺寸/位置可能在上面的更新里用的是中间态：按当前图片和截框再渲染一次*/
				this.refreshPreview();
			}
			/*截图区尺寸没变，但特效区、工具条、滑块与完成界面可能随视口/语言变化*/
			finishResponsiveLayout(this, effectsShown, true);
			this.commitResponsiveLayout(widget, containerWidth, mobileLayout);
			return;
		}
		arg.scopeWidth = size.width;
		arg.scopeHeight = size.height;
		arg.preview = preview;
		if (mobileLayout !== arg.mobileUI) {
			arg.mobileUI = mobileLayout;
			this.applyMobile(mobileLayout, effectsShown);
		}
		/*完成界面与初始选图界面不参与编辑态预览：完成层显示期间不断改视口（尤其跨断点）时，
		  不能重建/打开预览 DOM, 否则会把已隐藏的特效栏和预览区重新显示出来*/
		if (editing && (hasPreview || this._preview.dom)) {
			const oldPreviewDom = this._preview.dom;
			syncPreviewDom(this, arg);
			/*预览 DOM 刚创建或重建：再算一次，把预览区的实际间隔也算进最大承载宽度*/
			if (restartAfterPreviewSync(this, containerWidth, retry, oldPreviewDom)) return;
		}
		this.resizeLayout();
		finishResponsiveLayout(this, effectsShown, false);
		this.commitResponsiveLayout(widget, containerWidth, mobileLayout);
	}
	/*切换移动端 / 桌面端标记，并调整选图层的归属*/
	applyMobile(mobile, visible) {
		const arg = this.arg,
			widget = widgetOf(this);
		if (!widget) return;
		/*跨断点后截图区实际渲染尺寸缓存失效*/
		resetScopeRenderedSize(this);
		toggleClass(widget, "shearphoto-mobile", mobile);
		syncMobileEffectsClass(widget, mobile && visible);
		toggleClass(widget, "shearphoto-mobile-preview", mobile && previewEnabled(arg, true));
		syncMobileMetrics(arg, widget, visible);
		if (mobile) {
			if (arg.SelectBox && arg.SelectBox.parentNode !== this.dom.root) {
				this.dom.root.appendChild(arg.SelectBox);
			}
		} else if (arg.SelectBox && arg.SelectBox.parentNode !== arg.scope) {
			arg.scope.insertBefore(arg.SelectBox, arg.relat);
		}
		/*跨断点后按当前生效的拉伸开关增删拉伸手柄与事件，再同步截框形状*/
		syncStretchHandles(this);
		syncCropBoxState(this);
		syncPreviewRoundState(this);
	}
	/*特效栏显示/隐藏后同步截图区圆角状态，移动端再按实际占用宽度重排*/
	syncEffectsLayout() {
		const arg = this.arg;
		const widget = widgetOf(this);
		let visible;
		let hasEffects;
		if (!arg || !widget) return;
		visible = effectsVisible(arg);
		syncEffectsWidth(arg, widget, visible);
		if (!arg.mobileUI) return;
		hasEffects = hasClass(widget, "shearphoto-mobile-effects");
		/*特效栏显隐状态没有变化时不需要再重排，避免 resize 期间产生成倍的空重排*/
		if (visible === hasEffects) return;
		toggleClass(widget, "shearphoto-mobile-effects", visible);
		/*放到当前调用栈之后执行，避免预览/特效打开过程中重复排版*/
		if (!this._syncEffectsFrame) {
			const this_ = this;
			this._syncEffectsFrame = function() {
				this_._syncTimer = null;
				this_.ResponsiveLayout();
			};
		}
		this._syncTimer = setTimer(this._syncTimer, this._syncEffectsFrame, 0);
	}
	/*只调整尺寸和位置, 不重建 DOM, 图片、旋转和特效都保留*/
	resizeLayout() {
		const arg = this.arg;
		const scope = arg.scope;
		/*旧尺寸直接取上一轮记下的实际渲染尺寸，省掉一次 offsetWidth、offsetHeight 布局读取*/
		const oldScopeW = this._scopeRenderedW || scope.offsetWidth;
		const oldScopeH = this._scopeRenderedH || scope.offsetHeight;
		const oldFrameW = this.formAllW;
		const oldFrameH = this.formAllH;
		let previewShown;
		applyScopeSize(this, arg.scopeWidth, arg.scopeHeight);
		/*没载入图片、已点“重新选择”, 或当前布局没有预览配置时, 预览处于隐藏状态, resize 不能把它重新显示出来*/
		previewShown = previewVisible(this._preview);
		if (previewShown) {
			this.syncPreviewSize(arg);
			this._preview.open_(arg);
		} else {
			/*无预览时外层宽度、工具条宽度统一交给工具条布局同步*/
			syncShearbarWidth(arg, !!(arg.Effects && arg.Effects.style.display !== "none"));
		}
		if (!this.ImgWidth) return;
		/*按新的编辑区尺寸重新摆放图片和截框*/
		const scopeW = scope.offsetWidth;
		const scopeH = scope.offsetHeight;
		this.BoxW = scopeW;
		this.BoxH = scopeH;
		/*记住本轮实际渲染尺寸：下一轮 resizeLayout 直接当旧尺寸用，省掉一次布局读取*/
		this._scopeRenderedW = scopeW;
		this._scopeRenderedH = scopeH;
		/*max="auto" 时工作图上限跟随截图区尺寸，先重算再还原截框*/
		this.refreshMaxLimit();
		this.saveL = this.saveT = false;
		this.formLeft = this.formTop = false;
		const shrink = scopeW < oldScopeW - 1 || scopeH < oldScopeH - 1;
		const grow = scopeW > oldScopeW + 1 || scopeH > oldScopeH + 1;
		let presetSize;
		let maxW;
		let maxH;
		let restoreSize = null;
		let restoreMin;
		/*百分比宽高按截图区实际宽度重算：不能只看 offsetWidth 前后变化，
		  移动端 CSS 可能先把实际宽度收窄，再由脚本写入同值，严格比较会漏掉百分比；
		  纯数字配置返回 null, 保持原有固定像素逻辑*/
		presetSize = resolveResponsiveCropSize(arg, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, this.min);
		if (presetSize) {
			restoreSize = presetSize;
			this._cropRestore = false;
		} else {
			/*缩小时记住当前截框尺寸，恢复大视口时还原，避免被临时压小后回不来*/
			if (shrink && oldFrameW > this.Mdouble && oldFrameH > this.Mdouble) {
				this._cropRestore = [oldFrameW, oldFrameH];
			}
			if (grow && this._cropRestore) {
				maxW = Math.min(this.BoxW, this.ImgWidth);
				maxH = Math.min(this.BoxH, this.ImgHeight);
				if (maxW >= this._cropRestore[0] && maxH >= this._cropRestore[1]) {
					restoreSize = [this._cropRestore[0], this._cropRestore[1]];
					this._cropRestore = false;
				}
			}
			if (!restoreSize) {
				/*没有可还原的旧尺寸时，只处理被压到 min 以下的极端情况；
				  编辑区本身小于 min 时按可用空间降级，避免截框直接变成 0*/
				restoreMin = Math.min(this.min, Math.max(1, Math.min(this.BoxW, this.BoxH) - 2));
				restoreSize = getCropRestoreSize(arg, this.formAllW, this.formAllH, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, restoreMin);
			}
		}
		if (restoreSize) {
			setCropFrameSize(this, restoreSize[0], restoreSize[1], false);
		}
		/*整段布局会多次移动截框(setinitial / SetCenter), 静默中间态, 只在最终位置触发一次钩子;
		  预览同理: 中间态不重复写预览 DOM, 末尾由 refreshPreview 按最终几何渲染一次; 外层已静默时保持静默*/
		const cropQuietBefore = this._cropQuiet;
		const previewQuietBefore = this._previewQuiet;
		const maskBatchBefore = arg._spMaskBatch;
		this._cropQuiet = true;
		this._previewQuiet = true;
		arg._spMaskBatch = true;
		this.setinitial(arg, true);
		if (this.MoveDiv) {
			/*截图区尺寸已由 setinitial 写进 relat: MoveWidth / MoveHeight / DivW / DivH 按实例值同步,
			  SetCenter 的 centerFront 也给同一份尺寸，不需要再读一次布局*/
			syncMoveDivBounds(this);
			/*尺寸变化后重新居中截框，避免载图时移动端特效栏展开、截图区收缩后截框停在旧坐标*/
			this.MoveDiv.SetCenter(this.MoveDiv.arg);
		}
		this._cropQuiet = cropQuietBefore;
		this._previewQuiet = previewQuietBefore;
		arg._spMaskBatch = maskBatchBefore;
		/*setinitial 与 SetCenter 中间会多次改截框：遮罩只按最终几何写一次*/
		if (!maskBatchBefore) syncCropMaskGeometry(this);
		/*缩放条几何（可移动距离 / 轨道高度）变了才重建拖动映射并还原滑块位置，没变时保留当前位置*/
		this.refreshZoomBar();
		/*图片和截框都摆好后按当前几何再通知钩子并渲染一次预览*/
		this.refreshPreview();
		if (this._completed) this.layoutComplete();
	}
	/*视口变化但截图区尺寸没变时，工具栏宽度也可能变化；重新对齐缩放滑块，避免蓝点偏移*/
	refreshZoomBar() {
		const arg = this.arg;
		const track = arg && arg.ZoomDist;
		const bar = arg && arg.ZoomBar;
		const state = this._zoomState;
		let maxL;
		let trackHeight;
		let scale;
		if (!this.ImgWidth || !track || !bar || !track.offsetWidth || !bar.offsetWidth) return;
		maxL = Math.max(0, track.offsetWidth - bar.offsetWidth);
		trackHeight = track.clientHeight;
		/*可移动距离和轨道高度都没变时保留当前位置，避免每次 resize 都重建拖动映射把滑块重置*/
		if (Math.abs(maxL - (this._zoomMaxL || 0)) <= 1 && trackHeight === this._zoomTrackHeight) return;
		scale = currentZoomScale(this);
		/*轨道与滑块节点没换时只更新几何，省掉每帧 new MoveDiv + 重绑拖动事件；
		  节点被重建（跨断点重建工具栏）时只能整体重建拖动映射*/
		if (state && state.track === track && state.Draggable === bar) {
			this.updateZoomGeometry();
		} else {
			this.zoom();
		}
		this.restoreZoom(scale);
	}
	/*缩放条几何就地更新：轨道与滑块尺寸变化时同步拖动映射和滑块位置，
	  不重建 MoveDiv、不重绑事件, 避免 resize 期间反复创建和销毁监听*/
	updateZoomGeometry() {
		const state = this._zoomState;
		syncZoomMetrics(this, state, state.track, state.Draggable);
	}
	/*视口切换后重新挂载截图完成层，避免跨断点后被旧的挂载点或旧高度卡住*/
	layoutComplete() {
		const arg = this.arg;
		const complete = this._completeNode;
		if (!arg || !complete) return;
		const scope = arg.scope;
		/*跨断点后完成层也按预览圆形规则同步，保持与当前断点的 previewRound 一致*/
		syncPreviewRoundClass(complete, "shearphoto-complete", arg);
		/*完成层始终挂在截图区，跨断点后由响应式布局重新给截图区定尺寸*/
		if (complete.parentNode !== scope) scope.insertBefore(complete, scope.childNodes[0]);
		syncCompleteHeight(this);
		layoutCompleteImages(this);
	}
	/*按当前预览像素 pair 重设预览框，窗口收缩时预览不会超出可用宽度*/
	syncPreviewSize(arg) {
		const preview = this._preview;
		const sizes = arg.preview;
		let nodes;
		let pair;
		let i;
		if (!preview.dom || !isArray(sizes)) return;
		nodes = preview.tileNodes || preview.dom.querySelectorAll(PREVIEW_TILE_SELECTOR);
		for (i = 0; i < nodes.length && i < sizes.length; i++) {
			pair = sizes[i];
			const w = pair[0] + "px",
				h = pair[1] + "px";
			setStyleSize(nodes[i], w, h);
		}
		/*尺寸变化后重新判断上下/左右排列，并同步占位宽度*/
		applyPreviewLayout(preview, arg);
	}
	/*按当前图片实际显示尺寸和截框位置重新渲染预览：
	   裁剪钩子、右侧预览和外部预览共用同一套刷新入口；rotation 仅旋转后传入*/
	refreshPreview(TF = true, syncWH = true, rotation) {
		const preview = this._preview;
		const arg = this.arg;
		let rightVisible;
		let extVisible;
		let state;
		/*旋转/重排中间态整段静默，钩子与预览都由调用方在最终态统一补发*/
		if (!arg || this._previewQuiet) return;
		/*先按共享状态判断外部预览是否需要跑：未创建/隐藏/删除都视为关闭*/
		extVisible = hasVisibleExternalPreview(this);
		/*没有钩子、右侧预览 DOM 未创建且外部预览关闭时，直接返回*/
		if (!this._cropHookActive && !preview.dom && !extVisible) return;
		rightVisible = previewVisible(preview);
		if (this._cropHookActive) notifyCropChange(this);
		/*右侧预览和外部预览都未开启时跳过后续参数读取与渲染*/
		if (!rightVisible && !extVisible) return;
		if (!previewCropGeometryReady(this)) return;
		if (rightVisible) {
			/*预览图按主图当前显示宽度映射：工作图可能被压缩/缩放，用原图尺寸会让预览画面和截框对不上*/
			if (syncWH) syncPreviewWHFor(this, preview);
			state = previewStateFor(this, TF);
			applyPreviewRotationState(state, rotation);
			preview.handle(state);
		}
		if (extVisible) refreshVisibleExternalPreviews(this, TF, syncWH, rotation);
	}
	/*根据当前缩放比例还原缩放条滑块位置*/
	restoreZoom(scale) {
		const arg = this.arg;
		const track = arg.ZoomDist;
		const bar = arg.ZoomBar;
		let maxL;
		let bisect;
		let L;
		let top;
		if (!track || !bar || !track.clientWidth) return;
		/*优先使用拖动时的实际可移动距离，避免轨道边框造成几个像素的偏差*/
		maxL = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, track.clientWidth - (this._zoomBarWidth || bar.offsetWidth));
		bisect = this._zoomBisect > 0 ? this._zoomBisect : maxL / 2;
		if (!(scale > 0)) scale = 1;
		/*与 zoomMoveFun 的比例映射保持一致: 0.1~1 对应左半段, 1~3 对应右半段*/
		L = scale <= 1 ? (scale * 100 - 10) * bisect / 90 : (scale + 1) * bisect / 2;
		L = clampRange(L, 0, maxL);
		top = isNumber(this._zoomBarTop) ? this._zoomBarTop : Math.max(0, Math.round((track.clientHeight - bar.offsetHeight) / 2));
		this.HTML5.setLT(bar, L + "px", top + "px");
	}
	zoom() {
		const this_ = this;
		/*重建前先清理上一轮缩放条拖动与轨道监听, 避免重复绑定泄漏; 先清理再判断参数, arg 失效时旧监听也能解绑*/
		clearEveHandler(this_, "zoomEve");
		if (!this_.arg || !this_.arg.ZoomDist || !this_.arg.ZoomBar) return;
		const zoom = new shearphoto.MoveDiv();
		zoom._size_(this_.arg.ZoomDist);
		zoom.HTML5 = this.HTML5;
		const Draggable = this_.arg.ZoomBar;
		const track = this_.arg.ZoomDist;
		const minSize = minWorkingSize(this_.arg.proportional[0], this_.min);
		const MW = minSize[0];
		const MH = minSize[1];
		/*保持原变量语义: 先声明后赋值, zoomMoveFun 在赋值点之前被调用时读到 undefined 而不是抛 TDZ*/
		const state = {
			this_: this_,
			zoom: zoom,
			track: track,
			Draggable: Draggable,
			MW: MW,
			MH: MH,
			bisect: undefined,
			magnify: undefined,
			Zoomout: undefined,
			barTop: undefined,
			barWidth: undefined,
			/*缓存轨道位置：拖动过程中页面不会移动，避免每个 touchmove 都强制重排*/
			trackDrag: null,
			trackLast: 0,
			trackRect: null,
			handler: null
		};
		state.handler = new ZoomTrackHandler(state);
		zoom.run({
			to: [Draggable],
			form: Draggable,
			isTouch: this_.arg.isTouch,
			MoveWidth: zoom.ReckonWH.W,
			MoveHeight: zoom.ReckonWH.H,
			center: 1,
			zIndex: 100,
			DivDownFun: zoomDivDownFun,
			DivDownFunCtx: state,
			cursor: "pointer",
			MoveFun: zoomMoveFun,
			MoveCtx: state
		});
		syncZoomMetrics(this_, state, track, Draggable, zoom.ReckonWH.W - zoom.DivW);
		/*进度条支持点击 / 拖动跳转; 触摸事件使用 passive:false, 并由 track 接管整段拖动*/
		this_._zoomState = state;
		this_.addEvent(track, "mousedown", state.handler);
		this_.addEvent(track, "touchstart", state.handler);
		this_.zoomEve = zoomCleanup;
	}
	PointerShape(Shape) {
		applyInstanceCursor(this.arg, Shape);
	}
	DelPointerShape() {
		applyInstanceCursor(this.arg, resolveModeCursor(this.arg));
	}
	/*提示内容切换：交替两个等价 keyframes 重新触发动画，避免读取布局强制重排*/
	switchPoint(point) {
		if (!point) return;
		const next = point._tipSwitch === "shearphoto-point-switch-a" ? "shearphoto-point-switch-b" : "shearphoto-point-switch-a";
		point._tipSwitch = next;
		removeClass(point, "shearphoto-point-switch-a");
		removeClass(point, "shearphoto-point-switch-b");
		addClass(point, next);
	}
	et() {
		for (const [key, dom] of Object.entries(this.arg.to)) {
			let handler = this.DivDownEVe[key];
			if (!handler) {
				handler = this.DivDownEVe[key] = new CropResizeDownHandler(this, key);
			} else {
				this.delEvent(dom, { mousedown: handler, touchstart: handler });
			}
			this.addEvent(dom, { mousedown: handler, touchstart: handler });
		}
	}
	/*触摸屏双指缩放截框：以截框中心为基准缩放，靠近图片边缘时自动向图片内部扩展*/
	cancelPinch() {
		const state = this.pinchState,
			wasActive = !!(state && state.active);
		if (state && state.batch) state.batch.cancel();
		deactivatePinch(this, state);
		if (this._magnifierHoverHandler) this._magnifierHoverHandler.hide();
		/*手势被外部中断（旋转、重置、销毁）时也要解除页面手势锁，避免页面永久不能滚动*/
		if (wasActive) unlockPageGesture();
	}
	bindPinch() {
		const this_ = this,
			arg = this.arg,
			scope = arg.scope,
			magnifier = arg.mode === "magnifier",
			state = this.pinchState = { active: false, magnifierTouch: false };
		if (!magnifier) {
			state.invDist = state.w = state.h = state.cx = state.cy = state.min = state.max = 0;
			state.p0 = { clientX: 0, clientY: 0 };
			state.p1 = { clientX: 0, clientY: 0 };
		}
		/*isTouch:false 时无需创建触摸/手势处理器，所有触摸监听由绑定层统一跳过*/
		if (skipTouchEvents(arg)) return;
		if (!magnifier) {
			/*坐标对象与数组全程复用，避免高刷屏每个 touchmove 分配小对象；按帧合并复用统一 FrameBatcher*/
			state.lastArr = [state.p0, state.p1];
			state.batch = new FrameBatcher();
			state.batch.applyFrame = apply;
		}
		function start(e) {
			const touches = e.touches;
			if (magnifier) {
				/*只接管落在图片区内的单指触摸；多指出现时隐藏放大镜，不进入捏合事件逻辑*/
				if (touches.length === 1 && this_.arg.relat.contains(e.target)) {
					state.magnifierTouch = true;
					this_._magnifierHoverHandler.handleEvent(e);
				} else if (this_._magnifierHoverHandler._inside) {
					/*单指落在图外或多指落下：只要放大镜仍处于激活态就收起并通知离开*/
					this_._magnifierHoverHandler.hide(e);
				}
				return;
			}
			/*保存期间不接管双指手势，避免修改截框并拦截页面滚动*/
			if (this_._saving) return;
			/*移动端关闭双指缩放后，不启动捏合手势，也不抢占页面触摸*/
			if (this_.arg.mobilePinch === false && this_.arg.mobileUI) return;
			/*缩放进行中额外落下的手指一并拦截默认行为，避免页面跟着滚动或缩放*/
			if (this_.pinchActive) {
				preventDefaultEvent(e);
				return;
			}
			/*两指都必须起始于截图区内，避免一指在页面外时误触发缩放*/
			if (!this_.formAllW || touches.length !== 2 ||
				!scope.contains(touches[0].target) || !scope.contains(touches[1].target)) return;
			preventDefaultEvent(e);
			e.stopPropagation && e.stopPropagation();
			/*双指开始前先结算上一路拖动还没执行的最后一帧，避免尺寸回跳*/
			if (this_.DomMoveEve) this_.DomMoveEve.flush();
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) this_.MoveDiv.DomMoveEve.flush();
			/*补帧可能触发 cropChange 钩子销毁或重置实例，重新确认仍处于可缩放编辑态*/
			if (this_._destroyed || !this_.formAllW) return;
			/*取消上一轮尚未执行的帧，避免旧坐标覆盖本轮手势*/
			state.batch.cancel();
			this_.pinchActive = true;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = true;
			state.active = true;
			lockPageGesture();
			state.invDist = 1 / pinchDistance(touches);
			state.w = this_.formAllW;
			state.h = this_.formAllH;
			state.cx = this_.formLeft + state.w / 2;
			state.cy = this_.formTop + state.h / 2;
			const minSize = this_.min;
			const maxW = this_.relatW;
			const maxH = this_.relatH;
			const minW = minSize < maxW ? minSize : maxW;
			const minH = minSize < maxH ? minSize : maxH;
			const ratio = this_.arg.proportional[0];
			state.min = Math.max(minSize / state.w, minSize / state.h);
			/*最大不超过整张图片；靠近边缘时由 L/T 约束自动向图片内部扩展*/
			state.max = Math.max(Math.min(maxW / state.w, maxH / state.h), state.min);
			/*比例、最小/最大边界在整个手势期间不变，开始时快照供每帧复用，避免重复读配置和算整数区间*/
			state.ratio = ratio;
			state.maxW = maxW;
			state.maxH = maxH;
			state.minW = minW;
			state.minH = minH;
			if (ratio) {
				let loH = Math.max(minH, Math.ceil(minW / ratio));
				const hiH = Math.min(maxH, Math.floor(maxW / ratio));
				if (loH > hiH) loH = Math.min(hiH, minH);
				state.loH = loH;
				state.hiH = hiH;
				const fitH = Math.max(1, Math.floor(minW / ratio));
				state.fitW = Math.round(fitH * ratio);
				state.fitH = Math.min(fitH, maxH);
			}
		}
		function apply(touches) {
			if (!state.active) return;
			const ratio = state.ratio;
			const maxW = state.maxW;
			const maxH = state.maxH;
			const minW = state.minW;
			const scale = clampRange(pinchDistance(touches) * state.invDist, state.min, state.max);
			let iW = Math.round(state.w * scale);
			let iH = Math.round(state.h * scale);
			if (ratio) {
				/*高度可用区间已按手势快照预计算，每帧只做夹紧与比例取整*/
				iH = clampRange(iH, state.loH, state.hiH);
				iW = Math.round(iH * ratio);
				if (iW < minW) {
					iW = state.fitW;
					iH = state.fitH;
				}
			} else {
				iW = clampRange(iW, minW, maxW);
				iH = clampRange(iH, state.minH, maxH);
			}
			this_._cropRestore = false;
			/*中心与最大边界未变时，尺寸相同则位置必然相同，直接跳过位置计算与 DOM 写入*/
			if (iW === this_.formAllW && iH === this_.formAllH) return;
			/*位置保留亚像素：尺寸取整后中心可能落在 .5px，四舍五入会让连续双指缩放每次偏移 0.5px*/
			const L = clampRange(state.cx - iW / 2, 0, maxW - iW);
			const T = clampRange(state.cy - iH / 2, 0, maxH - iH);
			setCropFrameSize(this_, iW, iH, false);
			/*尺寸加在小图上，位置移动外层的截框容器，和拉伸手柄的布局方式保持一致*/
			setFormPosition(this_, L, T);
			setFormSize(this_, this_.formW, this_.formH);
			/*缩放截框时临时冻结大图，避免 traverse 跟随计算导致图片抖动*/
			movePhotoStill(this_);
		}
		function move(e) {
			const touches = e.touches;
			if (!state.active || touches.length !== 2) {
				/*缩放进行中触点数量异常时也阻止页面滚动；单指拖动/拉伸时,
				  部分 WebView 会把 document 级 touchmove 当 passive，这里在 scope 上再兜底阻止一次页面滚动*/
				if (state.active || (touches.length === 1 &&
					(this_.DomMoveEve || (this_.MoveDiv && this_.MoveDiv.DomMoveEve)))) {
					preventDefaultEvent(e);
				}
				return;
			}
			preventDefaultEvent(e);
			/*只记录最新坐标, 每帧最多更新一次 DOM, 降低高刷屏上的重排次数*/
			const t0 = touches[0],
				t1 = touches[1];
			state.p0.clientX = t0.clientX;
			state.p0.clientY = t0.clientY;
			state.p1.clientX = t1.clientX;
			state.p1.clientY = t1.clientY;
			state.batch.enqueue(state.lastArr);
		}
		function moveMagnifier(e) {
			if (!state.magnifierTouch) return;
			if (e.touches.length === 1) this_._magnifierHoverHandler.handleEvent(e);
			else this_._magnifierHoverHandler.hide(e);
		}
		function end(e) {
			if (magnifier) {
				if (state.magnifierTouch) this_._magnifierHoverHandler.hide(e);
				return;
			}
			/*手指离开前把最后一帧坐标补上，避免松手时停在上一帧；非活动态由 apply 统一拦截*/
			try {
				state.batch.flush();
			} finally {
				/*touchcancel 必须无条件结束缩放；touchend 还有多指残留时继续当前手势*/
				if (state.active && (e.type === "touchcancel" || e.touches.length <= 1)) {
					deactivatePinch(this_, state);
					unlockPageGesture();
					/*DomUp 内部已经触发过 UpFun, 这里只补没有拖动时的结束回调, 避免重复触发*/
					const drag = this_.DomMoveEve;
					if (drag) finishDrag(this_);
					if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) finishDrag(this_.MoveDiv);
					if (!drag && this_.arg && isFunction(this_.arg.UpFun)) this_.arg.UpFun();
				}
			}
		}
		/*触摸开始必须捕获且非被动, touchmove 必须 passive:false, 否则 iOS 会忽略 preventDefault*/
		const touchEvents = {
			touchstart: [start, { capture: true, passive: false }],
			touchmove: [magnifier ? moveMagnifier : move, { passive: false }],
			touchend: end,
			touchcancel: end
		};
		/*放大镜模式不绑定双指捏合手势事件，仅保留单指放大镜触摸*/
		if (!magnifier) {
			/*未载图时也要拦截，否则双指捏合会把整个页面缩放、布局错乱*/
			touchEvents.gesturestart = [preventDefaultEvent, { passive: false }];
			touchEvents.gesturechange = [preventDefaultEvent, { passive: false }];
		}
		this_.addEvent(scope, touchEvents);
	}
	addEvent(obj, evetype, fun, options) {
		on(obj, evetype, fun, options, this._domEvents, skipTouchEvents(this.arg));
	}
	delEvent(obj, evetype, fun, options) {
		off(obj, evetype, fun, options, this._domEvents);
	}
	DomUp() {
		return new DragEndHandler(this, afterCropDragEnd);
	}
	DomMove(this_, disX, disY, cfg, maxW, maxH) {
		/*拉伸开始时的位置和尺寸作为锚点，整段拉伸都按它计算，避免逐帧取整累积*/
		const arg = this_.arg;
		const state = {
			this_: this_,
			point: this_.eveMold[3],
			html5: this_.HTML5,
			disX: disX,
			disY: disY,
			pnw: cfg.pnw,
			pnh: cfg.pnh,
			formParent: this_.formParent,
			maxW: maxW,
			maxH: maxH,
			strLL: cfg.ll,
			strTT: cfg.tt,
			ratio: arg.proportional[0],
			axis: cfg.axis,
			free: cfg.free,
			startLeft: this_.formLeft,
			startTop: this_.formTop,
			startW: this_.formAllW,
			startH: this_.formAllH,
			width: 0,
			height: 0
		};
		return startDragMove(this_, applyCropResizeDrag, state);
	}
	defaultShear() {
		this.cancelPinch();
		/*换图/重载前关闭单图遮罩，避免选图界面沿用编辑态样式*/
		setCropMaskActive(this, false);
		/*换图/重载前清掉上一轮特效忙状态，避免特效栏一直处于不可点击*/
		setEffectBusy(this, false);
		setStyleIfChanged(this.arg.Shearbar, "display", "none");
		releaseCropDrag(this);
		this.arg = this.formW = this.formH = this.formAllW = this.formAllH = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.cropBorder = this.Mdouble = this.ImgScales = this.min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = false;
		this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0;
		resetPreviewCaches(this._preview);
	}
	/*统一上报载入 / 保存错误；未配置 fail 钩子时不构造错误对象；钩子异常不会影响插件自身流程*/
	emitError(type, code, message, detail) {
		const hasOption = !!(this.arg && isFunction(this.arg.fail));
		if (!hasOption && !hasHookListener(this, "fail")) return null;
		const info = {
			type: type,
			code: code,
			message: message,
			detail: detail === undefined ? null : detail
		};
		const lifecycleToken = this._loadToken;
		if (hasOption) invokeHook(this.arg.fail, this, info, this);
		/*option 回调内重选/换图/重置/销毁后，旧错误不再继续派发事件监听器*/
		if (lifecycleAborted(this, lifecycleToken)) return info;
		/*无 option 时进入这里已确认存在事件监听器；有 option 时 option 内可能刚注册监听器，仍需复查*/
		if (!hasOption || hasHookListener(this, "fail")) this.emit("fail", info, this);
		return info;
	}
	SendUserMsg(msg, n, p, b, c, i, k, f) {
		if (!this.arg) return;
		this.pointhandle(n, 5, msg, p, b, c, f);
		/*未导入图片时不要显示底部工具条，避免在选图界面露出空白工具条*/
		if (k) {
			setStyleIfChanged(this.arg.Shearbar, "display", "none");
		} else if (this.artworkW && this.artworkH) {
			setStyleIfChanged(this.arg.Shearbar, "display", "");
		}
	}

	/*取消正在进行的保存请求，导入新图/重选/销毁时调用*/
	cancelSave() {
		this._saveToken = this._saveToken + 1;
		cancelFrameRef(this, "_saveRaf");
		this.endSaving();
		if (this.MyAjax && isFunction(this.MyAjax.abort)) {
			this.MyAjax.abort();
		}
	}
	/*保存开始：先结束进行中的手势，只锁插件内操作，不拦截页面滚动*/
	beginSaving() {
		this._saving = true;
		this.cancelPinch();
		finishDrag(this);
		if (this.MoveDiv) finishDrag(this.MoveDiv);
		if (this._zoomState) {
			finishDrag(this._zoomState.zoom);
			zoomStopTrackDrag(this._zoomState);
		}
		const widget = widgetOf(this),
			active = document.activeElement;
		if (widget) {
			addClass(widget, "shearphoto-saving");
			/*把焦点移出插件，避免键盘 Enter 继续触发已禁用的按钮*/
			if (active && widget.contains && widget.contains(active) && isFunction(active.blur)) active.blur();
		}
		syncBusyLocks(this);
	}
	/*保存结束：恢复交互；工具栏是否隐藏由成功分支单独处理*/
	endSaving() {
		this._saving = false;
		const widget = widgetOf(this);
		if (widget) removeClass(widget, "shearphoto-saving");
		syncBusyLocks(this);
	}
	/*保存中禁用工具栏控件；结束后恢复原有 tabindex*/
	setToolbarDisabled(disabled) {
		const dom = this.dom,
			arg = this.arg;
		if (!dom) return;
		const nodes = [arg && arg.ZoomDist || dom.ZoomDist, arg && arg.ZoomBar || dom.ZoomBar, dom.ZoomOut, dom.ZoomIn, dom.LeftRotate, dom.RightRotate, dom.againIMG, dom.saveShear];
		let i;
		let node;
		let oldTab;
		for (i = 0; i < nodes.length; i++) {
			node = nodes[i];
			if (!node || !isFunction(node.setAttribute)) continue;
			if (disabled) {
				if (node.getAttribute("aria-disabled") === "true") continue;
				oldTab = node.getAttribute("tabindex");
				node.setAttribute("data-shearphoto-tab", oldTab === null ? "" : oldTab);
				node.setAttribute("tabindex", "-1");
				node.setAttribute("aria-disabled", "true");
			} else if (node.getAttribute("aria-disabled") === "true") {
				node.removeAttribute("aria-disabled");
				oldTab = node.getAttribute("data-shearphoto-tab");
				if (!oldTab) node.removeAttribute("tabindex");
				else node.setAttribute("tabindex", oldTab);
				node.removeAttribute("data-shearphoto-tab");
			}
		}
	}
	/*导入相册：运行时覆盖或追加相册数据，供外部接口调用
	  album 支持 [{src, url}]、字符串数组, 或 { list, text, title, show };
	  options.mode: replace(默认, 覆盖导入)| append(全新导入, 追加到现有相册)
	  options.text / title / show: 本次导入的按钮文案、弹窗标题、入口显隐, 优先于 album 对象里的配置
	  返回是否导入成功*/
	ImportAlbum(album, options) {
		const arg = this.arg;
		const dom = this.dom;
		const append = !!options && options.mode === "append";
		let config;
		let list;
		let hasList;
		const items = [];
		if (!dom || !dom.albumList || this._destroyed) return false;
		if (!isArray(album) && !isObject(album)) return false;
		/*对象配置未提供有效 list 时只更新文案/标题/显隐，保留当前相册数据；传空数组才清空*/
		hasList = isArray(album) || isArray(album.list);
		/*文案、标题、显隐的默认值就是当前值，导入数据时不会覆盖现有配置*/
		config = normalizeAlbumConfig(album, arg.albumText, arg.albumTitle, arg.albumShow);
		/*对象里带了新文案说明是自定义文案，之后切换语言不再覆盖它*/
		if (config.text !== arg.albumText) arg._albumTextIsDefault = false;
		if (config.title !== arg.albumTitle) arg._albumTitleIsDefault = false;
		/*options 里的文案 / 标题 / 显隐优先，方便直接 ImportAlbum(list, { text, title, show }) 调用*/
		if (options) {
			if (isString(options.text)) {
				config.text = options.text;
				arg._albumTextIsDefault = false;
			}
			if (isString(options.title)) {
				config.title = options.title;
				arg._albumTitleIsDefault = false;
			}
			if (options.show !== undefined) config.show = options.show !== false;
		}
		const hadSourceEntry = !!arg._hasSourceEntry;
		list = !hasList ? arg.album : (append ? arg.album.concat(config.list) : config.list);
		dom.albumList.innerHTML = buildAlbumMarkup(list, items);
		/*过滤无效项后以实际渲染的列表为准，追加导入直接基于它*/
		arg.album = items;
		arg.albumShow = config.show;
		arg.albumText = config.text;
		arg.albumTitle = config.title;
		bindAlbumItems(this);
		/*默认文案按当前实例语言重刷，自定义文案保持原文；不能写回初始化时的中文默认值*/
		applyAlbumLangText(arg, dom, this._lang);
		/*覆盖导入回到列表顶部；追加导入保留当前滚动位置*/
		if (!append) dom.albumList.scrollTop = 0;
		syncAlbumEntry(this);
		/*初始化时没有可用入口，运行中导入后出现了入口且仍停留在选图界面，补弹初始选图提示*/
		if (!hadSourceEntry && arg._hasSourceEntry && arg.SelectBox.style.visibility !== "hidden" &&
			this.dom.root && this.dom.root.style.visibility !== "hidden") showSourceTip(this);
		if (items.length) refreshAlbumView(this);
		return true;
	}
	/*
	 * 统一内存清理入口：按阶段释放图像、预览、完成层、缓存与运行态引用；
	 * 流程只声明需要清理的阶段，新增字段统一补在这里，避免各处漏清。
	 * 阶段: save/complete/camera/preview/effectsReturn/effect/gif/blob/origin/local/editing/image/fields/fail/drag/worker
	 * fields: 清预览包/预览运行态/冻结残留; fail: 载图失败, 释放原图/特效缓存/Worker 并清图片与运行态引用
	 */
	releaseMemory(options) {
		const opt = isObject(options) ? options : {};
		const html5 = this.HTML5;
		if (!html5) return;
		if (opt.save) this.cancelSave();
		if (opt.camera) this.closeCamera();
		if (opt.complete) this.clearComplete();
		if (opt.preview || opt.fail) this._preview.close_();
		if (opt.effectsReturn || opt.effect || opt.fail) html5.EffectsReturn();
		if (opt.effect || opt.fail) {
			if (html5.BOLBIDBlob) releaseBlobUrl(html5);
			html5._effectName = "";
			GifEngine.clearCurrentEffect(this);
			releaseEffectCache(this);
			if (opt.fail) nextMainEffectToken(html5);
		}
		if (opt.gif || opt.fail) releaseGifSource(this);
		if (opt.blob || opt.fail) releaseBlobUrl(html5);
		if (opt.origin || opt.fail) releaseOrigin(html5);
		if (opt.local) releaseLocalResults(this);
		if (opt.editing) {
			releaseEffectCache(this);
			nextMainEffectToken(html5);
			if (this.arg && this.arg.ImgMain) replaceMainImageSource(this.arg, BLANK_IMAGE);
		}
		if (opt.editing || opt.fields || opt.fail) {
			html5.previewPackage = false;
			this._previewArg = false;
			this._previewImgUrl = false;
		}
		if (opt.fields || opt.fail) {
			this._previewQuiet = false;
			this._frozenGifUrl = false;
			this._freezeGifFirstFrame = false;
			resetCropHookState(this);
		}
		if (opt.image || opt.fail) replaceLoaderImage(html5, false);
		if (opt.fail) this.runImgUrl = false;
		/*图片、原图/GIF 或源地址释放后同步清空外部预览图片，容器与预览壳保留；未创建或已删除时跳过*/
		if (opt.fields || opt.fail || opt.image || opt.editing || opt.gif || opt.blob || opt.origin) {
			clearExternalPreviewImages(this);
		}
		if (opt.drag) {
			this.cancelPinch();
			releaseCropDrag(this);
		}
		if (opt.worker || opt.fail) shearphoto.effectWorker.releaseIfIdle();
	}
	/*移除截图完成界面，避免导入新图或重新选择时被旧遮罩挡住*/
	clearComplete() {
		removeNode(this._completeNode);
		this._completeNode = false;
		this._completed = false;
		/*图片列表、图片节点、卡片与排版缓存跟随完成层一起失效*/
		this._completeList = false;
		this._completeImgs = false;
		this._completeCard = false;
		this._completeSizes = false;
		this._completeCardW = 0;
		this._completeCardWidth = 0;
		this._completeCardLang = "";
		this._completeCardCompact = false;
		this._completeCardH = 0;
		this._completeKey = false;
		this._completeCompact = false;
	}
	again(tipMutedOverride) {
		if (!this.arg || this._destroyed) return;
		const tipMuted = resolveTipMuted(this, tipMutedOverride);
		/*已在初始界面时只做清理，不再重复弹出选图提示；载图中止时提示要恢复成选图提示*/
		const initialNoImage = !this.artworkW || !this.artworkH;
		const tipKey = pendingTipKey(this);
		const loadingTip = tipKey !== "tip.chooseSource" && !!PENDING_TIP_KEYS[tipKey];
		/*重置前先记下容器宽度: close_/reset 会按旧 scopeWidth 收窄节点,
		  自适应宽度的外部容器会跟着变窄，之后再取宽就回不到初始尺寸；
		  百分比/auto 宽度取稳定布局宽度，不受组件收窄影响*/
		const containerWidth = getScopeContainerWidth(this.arg, widgetOf(this), !!this.arg.mobileUI);
		/*重新选择: 统一走 reset 的完整清理链, 回到初始选图界面(相机、保存、完成层、预览、特效、GIF、原图与本地结果地址一并释放)*/
		this.reset();
		/*回到初始选图界面：恢复全宽，不再为特效栏/预览预留空间*/
		this.ResponsiveLayout(containerWidth);
		/*GIF/特效缓存已随 reset 清理释放; Worker 线程与已加载依赖保留, 同页下次选图点特效直接复用*/
		/*外部直接调用 again() 时同步回到选图提示；初始界面调用且未在载图中止时不重复提示*/
		if (!tipMuted && (!initialNoImage || loadingTip)) showSourceTip(this);
	}
	/*呼起插件原有的顶部提示（初始化提示所在位置），不修改用户容器*/
	showTip(text, options) {
		const arg = this.arg;
		let duration;
		const this_ = this;
		let type;
		let preset;
		let background;
		let color;
		let visible;
		let customBackground;
		let customColor;
		if (!arg || !arg.scope || this._destroyed) return false;
		text = toDisplayText(text);
		if (!trimText(text)) return false;
		if (isNumber(options)) options = { duration: options };
		options = isObject(options) ? options : {};
		duration = safeParseFloat(options.duration);
		if (!isFiniteNumber(duration) || duration < 0) duration = 0;
		type = normalizeLowerText(options.type);
		if (type === "warn" || type === "warning") type = "wait";
		visible = !!(this._tipNode && this._tipTextNode && !this._pointHiding && tipNodeInDom(this, this._tipNode));

		/*传了 type 就切换样式；只改文字或只改颜色时沿用当前样式*/
		if (type) {
			preset = getTipStyle(type);
		} else if (visible && this._tipStyle) {
			preset = this._tipStyle;
		} else {
			preset = getTipStyle("info");
		}
		customBackground = trimText(options.background);
		customColor = trimText(options.color);
		background = customBackground || preset.background;
		color = customColor || preset.color;
		const previousStyle = this._tipStyle,
			styleChanged = !previousStyle || previousStyle.position !== preset.position ||
				previousStyle.background !== background || previousStyle.color !== color;
		this._tipStyle = { position: preset.position, background: background, color: color };

		clearTipTimer(this);

		/*提示还在显示时只更新变化的内容，并用轻量切换动画衔接，避免文字直接跳变*/
		if (visible) {
			const textChanged = setTextIfChanged(this._tipTextNode, text);
			const contentChanged = textChanged || styleChanged;
			/*自定义提示不再跟随语言包，去掉等待提示留下的语言标记*/
			if (isFunction(this._tipTextNode.removeAttribute)) {
				this._tipTextNode.removeAttribute("data-shearphoto-lang");
				this._tipTextNode.removeAttribute("data-shearphoto-lang-effect");
			}
			if (styleChanged) setPointStyle(this._tipNode, preset.position, background, color);
			if (contentChanged && isFunction(this._pointSwitch)) this._pointSwitch();
			/*提示节点已由 showTip 接管，不再算作预设提示，避免预设提示误复用*/
			this._pointTipKey = false;
		} else {
			/*直接复用原有提示渲染，不额外改变遮罩层级或工具条显示状态*/
			this.pointhandle(0, 5, text, preset.position, background, color);
			this._tipNode = this._pointNode;
			this._tipTextNode = this._pointTextNode;
		}

		if (duration > 0) {
			this._tipTimer = setTimer(this._tipTimer, function() {
				this_._tipTimer = null;
				if (this_._destroyed || !this_.arg) return;
				if (this_._tipNode && tipNodeInDom(this_, this_._tipNode)) {
					this_.hideTip();
				}
			}, duration);
		}
		return tipNodeInDom(this, this._tipNode);
	}
	/*关闭由 showTip 呼起的顶部提示，沿用插件原来的上滑收起动画*/
	hideTip() {
		const arg = this.arg;
		let point;
		let hide;
		if (!arg || !arg.scope || this._destroyed) return false;
		clearTipTimer(this);
		if (!this._tipNode || !tipNodeInDom(this, this._tipNode)) {
			clearTipRefs(this);
			return false;
		}
		point = this._tipNode;
		const isPointTip = this._pointNode === point;
		hide = isPointTip ? this._pointHide : false;
		clearTipRefs(this);
		if (isPointTip) {
			clearPointRefs(this);
		}
		if (isFunction(hide)) {
			hide();
		} else {
			nextPointToken(this);
			removeNode(point);
		}
		return true;
	}
	/* keepCurrent=true: 仅重置编辑器 UI/尺寸, 保留当前显示状态(含原图/预览地址、特效与 GIF 状态、缓存与本地结果), 供 SetProportional 复跑;
	   keepCurrent 非真: 完整清理保存、相机、完成层、预览、特效、GIF、原图/预览地址、本地结果与编辑态字段, 回到初始选图界面。*/
	reset(keepCurrent) {
		if (!this.arg || this._destroyed) return;
		/*重置同样属于生命周期取消：先让本轮事件/加载/保存令牌失效，再统一清理相机、特效与保存请求*/
		nextLoadToken(this);
		/*重置/重新选择时走统一内存清理入口，避免外部直接调用 reset() 时漏掉预览/完成层/GIF/原图与结果地址*/
		this.releaseMemory({
			save: true,
			camera: true,
			complete: !keepCurrent,
			preview: !keepCurrent,
			effectsReturn: !keepCurrent,
			effect: !keepCurrent,
			gif: !keepCurrent,
			blob: !keepCurrent,
			origin: !keepCurrent,
			local: !keepCurrent,
			image: !keepCurrent,
			fields: !keepCurrent
		});
		releasePendingDelivery(this.HTML5);
		/*回到选图界面：关闭单图遮罩、移除残留提示并取消旧布局调度*/
		setCropMaskActive(this, false);
		/*选图后提示延迟回调尚未执行时先还原 input, 取消回调后仍可重新选择同一文件*/
		if (this.up && this.up._clickBlocked && isFunction(this.up.DelCreateUpfile)) this.up.DelCreateUpfile();
		clearPointOverlay(this);
		cancelPendingLayout(this);
		this.releaseMemory({ drag: true });
		resetCropRuntimeState(this);
		hideAlbum(this);
		setCropBoxVisible(this, false);
		this.arg.SelectBox.style.visibility = "visible";
		setInstanceRootVisible(this, true);
		setStyleIfChanged(this.arg.Shearbar, "display", "none");
		this.runImgUrl = false;
		this.HTML5.previewPackage = false;
		/*让仍在处理中的旧特效结果失效，避免回到选图状态后又被写回图片*/
		nextMainEffectToken(this.HTML5);
		setEffectBusy(this, false);
		/*回到选图界面，保留中的编辑态缓存不再需要*/
		this._keepEffectNames = [];
		/*回到选图状态, 清掉图片尺寸, resize 时不会再按旧图片重新排版*/
		this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = false;
		/*截图区 class 与尺寸都变了，实际渲染尺寸缓存一并失效*/
		invalidateScopeCache(this);
		/*重选/失败返回后清理主图，避免残留样式影响下次布局*/
		replaceMainImageSource(this.arg, BLANK_IMAGE);
	}
	/*销毁实例：供 Vue 等组件卸载时调用*/
	destroy() {
		if (this._destroyed) return;
		this._destroyed = true;
		LIVE_INSTANCES.delete(this);
		/*事件钩子第一时间断开，后续清理即使异常也不保留用户回调引用*/
		this._events = {};
		if (this._magnifierHoverHandler) {
			this._magnifierHoverHandler.dispose();
			this._magnifierHoverHandler = false;
		}
		/*统一解绑实例登记的 DOM 监听，避免组件卸载后文档/窗口监听继续持有实例与回调*/
		if (this._domEvents.length) {
			const domEvents = this._domEvents;
			this._domEvents = [];
			for (let i = 0; i < domEvents.length; i++) {
				const rec = domEvents[i];
				off(rec.obj, rec.type, rec.fun, rec.options);
			}
		}
		/*取消延后启用的裁剪遮罩计时器，避免销毁后回调仍持有实例与 DOM*/
		cancelCropMaskTimer(this);
		/*停止尚未结束的提示动画并移除遗留提示/裁剪层，避免销毁后定时器继续访问已释放的 DOM*/
		clearPointOverlay(this);
		this.cancelSave();
		nextLoadToken(this);
		/*语言请求版本递增，销毁后晚到的 init / setLang 语言包结果不得再刷新已释放实例*/
		nextLangToken(this);
		const root = this.dom && this.dom.root;
		let wrap;
		this.cancelPinch();
		this._preview.close_();
		destroyExternalPreview(this);
		this.releaseMemory({ camera: true });
		/*让未完成的特效任务失效，防止结果写回已销毁的实例*/
		nextMainEffectToken(this.HTML5);
		setEffectBusy(this, false);
		releaseEffectCache(this);
		this._keepEffectNames = [];
		this.HTML5.Aclick = false;
		this.HTML5.artwork = false;
		this.HTML5._effectName = "";
		/*释放窗口监听与 ResizeObserver, 避免组件卸载后实例被持续引用*/
		if (this._resizeObserver) {
			this._resizeObserver.disconnect();
			this._resizeObserver = false;
		}
		/*窗口监听已由上方 _domEvents 统一解绑*/
		this._responsiveBound = false;
		cancelPendingLayout(this);
		clearEveHandler(this, "MoveDivEve");
		clearEveHandler(this, "zoomEve");
		/*组件在拖动途中被卸载时，取消待执行帧并清理拖动状态；文档/窗口监听已由上方统一解绑*/
		if (this.eveMold) {
			const up = this.DomUpEve;
			cancelDragMove(this, true);
			this.DomMoveEve = false;
			this.DomUpEve = false;
			if (up && up._pageLocked) {
				up._pageLocked = false;
				unlockPageGesture();
			}
		}
		if (this.MoveDiv && this.MoveDiv.eveMold) unbindDrag(this.MoveDiv);
		this.eveMold = false;
		this.pinchState = false;
		this._zoomState = null;
		this.DivDownEVe = {};
		this.releaseMemory({
			complete: true, gif: true, blob: true, origin: true, local: true,
			image: true, fields: true, worker: true
		});
		if (root) {
			wrap = root.parentNode;
			if (wrap && hasClass(wrap, "shearphoto-widget")) removeNode(wrap);
		}
		resetPreviewState(this._preview);
		/*释放大图、选择器、拖拽组件和业务回调对 DOM 的引用*/
		this.runImgUrl = false;
		this._previewBase = false;
		this._cropHookActive = false;
		this._cropNotifying = false;
		this._cropNotifyPending = false;
		this._cropHookClearPending = false;
		resetCropRuntimeState(this, true);
		invalidateScopeCache(this);
		this._updateAlbumScroll = false;
		if (this.up && isFunction(this.up.destroy)) this.up.destroy();
		this.up = false;
		clearInstanceArgRefs(this.arg);
		this.MoveDiv = false;
		this.camInput = false;
		this.complete = false;
		this.MyAjax = false;
		this.dom = false;
		this.arg = false;
	}
	renderComplete(serverdata, tipMuted) {
		if (!this.arg || this._destroyed) return;
		if (!isArray(serverdata)) return;
		const arg = this.arg;
		const scope = arg.scope;
		if (!tipMuted) this.pointhandle(-1, 0, "");
		const complete = document.createElement("div");
		let length = 0;
		const list = [];
		let item;
		let completeA;
		let widget;
		const this_ = this;
		let i;
		for (i = 0; i < serverdata.length; i++) {
			item = serverdata[i];
			if (isObject(item)) list.push(item);
		}
		length = list.length;
		this.clearComplete();
		/*完成层会盖住截图区并把截图区切回初始尺寸：先关闭编辑态遮罩，视口变化时不再计算旧截框*/
		setCropMaskActive(this, false);
		syncPreviewRoundClass(complete, "shearphoto-complete", arg);
		this._completeNode = complete;
		this._completed = true;
		widget = widgetOf(this);
		/*桌面与移动端同一套：完成界面与初始选图界面同尺寸，挂载点统一在截图区*/
		const mobileLayout = !!arg.mobileUI;
		const containerWidth = getScopeContainerWidth(arg, widget, mobileLayout) || readLayoutViewportWidth();
		const initial = resolveResponsiveScopeSize(arg, mobileLayout, containerWidth);
		/*完成界面与初始选图界面同尺寸；同步恢复隐藏的选图框尺寸，避免回到选图界面时按钮按旧宽度居中*/
		applyScopeSize(this, initial.width, initial.height);
		/*截图区尺寸已换，缓存的实际渲染尺寸失效*/
		invalidateScopeCache(this);
		scope.insertBefore(complete, scope.childNodes[0]);
		syncCompleteHeight(this);
		/*图片放进独立列表：卡片区先预留，图片只在剩余区域里按统一比例排布*/
		const imageList = document.createElement("div");
		const imageSizes = [];
		const imageNodes = [];
		let imgNode;
		imageList.className = "shearphoto-complete-list";
		complete.appendChild(imageList);
		this._completeList = imageList;
		this._completeSizes = imageSizes;
		this._completeImgs = imageNodes;
		for (i = 0; i < length; i++) {
			imgNode = document.createElement("img");
			imageList.appendChild(imgNode);
			imageNodes.push(imgNode);
			imageSizes.push(completeImageSize(list[i]));
			/*后端没给 ImgWidth / ImgHeight 时，加载完按自然尺寸再排一次*/
			if (!hasValidSize(imageSizes[i].w, imageSizes[i].h)) {
				bindCompleteImageSize(this_, imgNode, imageSizes[i]);
			}
			imgNode.src = list[i]["ImgUrl"] || "";
		}
		/*截图完成, 统一释放当前特效、GIF、原图与预览字段*/
		this.releaseMemory({ effectsReturn: true, gif: true, blob: true, origin: true, fields: true });
		const card = document.createElement("DIV");
		card.className = "shearphoto-complete-txt";
		card.innerHTML = '<strong><i aria-hidden="true">' + TIP_ICONS.success + '</i><span data-shearphoto-lang="ui.completeTitle">' + instanceT(this_, "ui.completeTitle") +
			'</span></strong><p data-shearphoto-lang="ui.completeSizes" data-shearphoto-lang-count="' + length + '">' + instanceT(this_, "ui.completeSizes", { count: length }) + '</p><a href="javascript:;" data-shearphoto-lang="ui.done">' + instanceT(this_, "ui.done") + '</a>';
		complete.appendChild(card);
		this._completeCard = card;
		layoutCompleteImages(this);
		completeA = complete.getElementsByTagName("a")[0];
		this._preview.close_();
		on(completeA, "click", function() {
			/*完成层只做展示; 关闭后统一交给 again 走重选清理链路(complete:true 会清理完成层)*/
			callUiApi(this_, this_.again);
			this_.pointhandle(3e3, 10, instanceT(this_, "tip.complete"), 3, TIP_COLORS.success, "#fff");
		}, { once: true });
	}
	CoordinateData() {
		const sendArray = createCropSendState();
		readCropSend(this, sendArray);
		return sendArray;
	}
	/*组装最终提交内容: extraParams + upImg, 钩子里看到的就是这份数据*/
	ExtendSubmitData(postArgs, outputs) {
		const data = isPlainObject(postArgs) ? Object.assign({}, postArgs) : {};
		const blobs = outputBlobs(outputs);
		/*单张保持 upImg Blob; 多张为 upImg 数组, 顺序与 saveImgDimension 一致*/
		data.upImg = blobs.length === 1 ? blobs[0] : blobs;
		return data;
	}
	/*保存截图并提交到后端; uploadUrl 可选, 用于本次保存临时覆盖 init 里的接口地址*/
	SendServer(postArgs, uploadUrl) {
		if (this.arg && this.arg.mode === "magnifier") return;
		const tipMuted = isApiTipMuted(this);
		if (!this.canEdit("save", tipMuted)) return;
		/*uploadUrl 可选; localSave 不需要后端, 上传地址在截图生成并触发 beforeSubmit 后再校验*/
		const saveUrl = resolveSaveUrl(this.arg, uploadUrl);
		this._saveToken = this._saveToken + 1;
		const saveToken = this._saveToken;
		const this_ = this;
		this.beginSaving();
		/*beginSaving 会结束拖动并触发 UpFun 等外部回调：回调里取消保存/重置/销毁后不得再提示或排帧*/
		if (saveToken !== this._saveToken) return;
		/*保存中工具栏保持可见，只禁用插件内交互；成功后由 finishSaveSuccess 隐藏*/
		tipWithLang(this, "tip.processing", { duration: 0, position: 1, background: TIP_COLORS.wait, mark: true }, tipMuted);
		const startSave = function() {
			executeSave(this_, saveToken, postArgs, saveUrl, tipMuted);
		};
		/*保存流程不依赖提示动画回调：提示被其他消息替换时也必须继续执行*/
		if (requestFrame) {
			scheduleSaveStart(this, saveToken, startSave, SAVE_START_FRAME_COUNT);
		} else {
			startSave();
		}
	}
}
shearphoto.defaults = shearphotodefaults;
shearphoto.pluginUrl = shearphotodefaults.pluginUrl;
shearphoto.prototype.HTML5 = shearphotohtml5;
shearphoto.prototype.SetRote = shearphotosetrote;
shearphoto.prototype._preview = shearphotopreview;

/*设备判断静态方法: 统一由 UA 模块提供; 模块未就绪时触发按需加载并返回 false / null, 需要立即获取准确结果前先 await loadUA()*/
function uaEngine() {
	const ns = window.shearphotos;
	return ns && isObject(ns.uaEngine) ? ns.uaEngine : null;
}
function loadUAPlugin() {
	return loadPluginResource("ua", uaEngine);
}
function queryUA(method) {
	const engine = uaEngine();
	if (!engine) {
		loadUAPlugin().catch(noop);
		return null;
	}
	const fn = engine[method];
	return isFunction(fn) ? fn.call(engine) : null;
}
shearphoto.loadUA = function() {
	return loadUAPlugin().then(function() {
		return shearphoto;
	});
};
shearphoto.deviceInfo = function() {
	return queryUA("deviceInfo");
};
shearphoto.isTouch = function() {
	return !!queryUA("isTouch");
};
shearphoto.isMobile = function() {
	return !!queryUA("isMobile");
};
shearphoto.isIPad = function() {
	return !!queryUA("isIPad");
};

/*--------------------------语言运行时开始-------------------------------------------------------------------------------*/
/*语言代码只允许字母、数字、下划线和短横线，防止拼出越界路径*/
const LANG_CODE_RE = /^[A-Za-z0-9_-]+$/;
/*外挂语言包登记: lang 传入 URL/相对路径时解析成页面地址, 并记录 URL → 已注册语言代码的映射*/
const LANG_URL_CODES = Object.create(null);
/*语言包写入序号: addLang 每次收到有效字典都会更新, 外部模块加载完后据此识别它注册的语言包*/
let langWriteVersion = 0;
const langWriteSeq = Object.create(null);

/*只认自己注册的语言包: LANG 是无原型对象, 不会把原型属性当成语言*/
function hasLang(code) {
	return isString(code) && isPlainObject(LANG[code]);
}

/*注册语言包：同 key 覆盖；参数不合法直接忽略。原地合并，已缓存的包引用继续有效*/
shearphoto.addLang = function(code, dict) {
	if (!isString(code) || !LANG_CODE_RE.test(code) || !isPlainObject(dict)) return shearphoto;
	const keys = Object.keys(dict);
	let pack = LANG[code];
	let touched = false;
	for (let i = 0; i < keys.length; i++) {
		const value = dict[keys[i]];
		if (!isString(value)) continue;
		touched = true;
		if (!pack) {
			pack = LANG[code] = Object.create(null);
			/*外部直接篡改 shearphoto.lang 时兜底把新包挂回当前字典指针*/
			if (code === currentLang) currentPack = pack;
		}
		pack[keys[i]] = value;
	}
	if (touched) langWriteSeq[code] = ++langWriteVersion;
	return shearphoto;
};

/*记录单个实例语言并按新文案重排布局；未初始化或已销毁实例跳过*/
function applyInstanceLang(instance, code) {
	if (instance._destroyed || !instance.arg) return;
	nextLangToken(instance);
	instance._lang = code;
	/*同语言字典被 addLang 热更新后，卡片高度可能变化：清掉测量缓存让本次布局重新测量*/
	instance._completeCardLang = "";
	instance.ResponsiveLayout();
}

/*四类文案节点一次查完，减少大页面上的 DOM 遍历次数*/
const LANG_NODE_SELECTOR = "[data-shearphoto-lang],[data-shearphoto-lang-title],[data-shearphoto-lang-aria],.shearphoto-effects a";

/*按给定语言重刷一个范围内的文案节点: 值没变不写 DOM, 避免切语言时无谓的样式失效*/
function refreshLangNodes(root, lang) {
	const nodes = root.querySelectorAll(LANG_NODE_SELECTOR);
	for (let i = 0; i < nodes.length; i++) {
		const node = nodes[i];
		const textKey = node.getAttribute("data-shearphoto-lang");
		let value;
		if (textKey) {
			/*带特效名的等待提示：特效名也要按目标语言重取，避免模板换了、名字还是旧语言*/
			const effectSource = node.getAttribute("data-shearphoto-lang-effect");
			/*带数量的文案(完成页“N 种尺寸”): 数量记在节点上, 切语言后占位符才能还原*/
			const count = node.getAttribute("data-shearphoto-lang-count");
			if (effectSource) value = translate(lang, textKey, { effect: effectName(effectSource, lang) });
			else if (count !== null) value = translate(lang, textKey, { count: count });
			else value = translate(lang, textKey);
			setTextIfChanged(node, value);
		} else {
			/*特效链接只按 StrEvent 取词；与 data-shearphoto-lang 互斥，同一节点不会写两遍文本*/
			const effectId = node.getAttribute("StrEvent");
			if (effectId) {
				value = effectLabel(effectId, lang);
				setTextIfChanged(node, value);
			}
		}
		const titleKey = node.getAttribute("data-shearphoto-lang-title");
		if (titleKey) {
			value = translate(lang, titleKey);
			if (node.getAttribute("title") !== value) node.setAttribute("title", value);
		}
		const ariaKey = node.getAttribute("data-shearphoto-lang-aria");
		if (ariaKey) {
			value = translate(lang, ariaKey);
			if (node.getAttribute("aria-label") !== value) node.setAttribute("aria-label", value);
		}
	}
}

/*scope 可以是实例或 DOM; 实例取整个插件节点(root 的父节点, 含工具条 / 选图框 / 弹窗)*/
function langScopeRoot(scope) {
	if (isFunction(scope.querySelectorAll)) return scope;
	const dom = scope.dom;
	if (!dom || !dom.root) return null;
	const root = dom.root.parentNode || dom.root;
	return isFunction(root.querySelectorAll) ? root : null;
}

/*切换语言: 没有该包返回 false; 不带 scope 时全局切换(原有行为), 带 scope 时只刷新该范围、不改全局语言
  code 可以是已注册语言代码, 也可以是已加载过的外挂语言包 URL(同步解析到对应代码)*/
shearphoto.setLang = function(code, scope) {
	const resolved = resolveLangCodeSync(normalizeLangRef(code));
	if (!resolved) return false;
	if (!scope) {
		langGlobalRequest = langGlobalRequest + 1;
		currentLang = resolved;
		currentPack = LANG[resolved];
		currentLangSeq = langWriteSeq[resolved] || 0;
		refreshLangNodes(document, resolved);
		/*全局切换覆盖所有实例：清掉单实例语言并按新文案重排所有存活实例（单趟遍历）*/
		LIVE_INSTANCES.forEach(function(instance) {
			applyInstanceLang(instance, "");
		});
		return true;
	}
	const root = langScopeRoot(scope);
	if (!root) return false;
	refreshLangNodes(root, resolved);
	/*只重排这一个实例, 其它实例不受影响; 记下实例语言, 后续导入默认文案按它重刷。DOM scope 不进入实例代码*/
	if (!isFunction(scope.querySelectorAll)) applyInstanceLang(scope, resolved);
	return true;
};

/*已注册语言：至少含 zh*/
shearphoto.langs = function() {
	return Object.keys(LANG);
};

/*按需加载语言包: 内置语言代码沿用 pluginUrl 的 lang/<code>.mjs; 外挂 URL/相对路径以当前页面路径解析
  (./js/xx.mjs、js/xx.mjs、/js/xx.mjs、http://xxx.com/xx.mjs 均可), 加载失败由 init 回退中文。
  外挂模块沿用内置语言包格式：执行后通过 addLang / window.shearphotos.langPacks 注册字典，核心自动识别代码*/
shearphoto._langLoading = Object.create(null);
/*页面级语言包登记表：挂在 window.shearphotos 命名空间下，模块脚本执行一次后把字典写在这里*/
const LANG_PACK_STORE = "langPacks";
const LANG_URL_STORE = "langUrls";

/*当前页面地址：相对外挂语言包路径以页面 URL 为基准，不受 <base> 标签影响，也和核心脚本 / pluginUrl 所在目录无关*/
function langPageBase() {
	const loc = window.location;
	const href = loc && isString(loc.href) ? loc.href : "";
	if (href && href.indexOf("about:") !== 0) return href;
	const doc = window.document;
	const base = doc && isString(doc.baseURI) ? doc.baseURI : "";
	if (base && base.indexOf("about:") !== 0) return base;
	return href;
}
/*语言引用去首尾空白: 参数、loadLang / setLang 与 URL 解析共用同一规则*/
function normalizeLangRef(ref) {
	return trimText(ref);
}
/*把已去空白的外挂语言包地址解析成绝对 URL; 普通语言代码返回空串, 由内置按需加载处理*/
function resolveLangUrl(value) {
	if (!value || LANG_CODE_RE.test(value)) return "";
	let parsed;
	const base = langPageBase();
	try {
		parsed = base ? new URL(value, base) : new URL(value);
	} catch (error) {
		return "";
	}
	if (parsed.protocol === "javascript:" || parsed.protocol === "vbscript:" || parsed.protocol === "data:") return "";
	return parsed.href;
}
/*从外挂语言包 URL 文件名取默认语言代码：./js/xx.mjs → xx*/
function langCodeFromUrl(url) {
	try {
		const pathname = new URL(url).pathname;
		const name = pathname.slice(pathname.lastIndexOf("/") + 1);
		const code = name.replace(/\.(?:mjs|js)$/i, "");
		return LANG_CODE_RE.test(code) ? code : "";
	} catch (error) {
		return "";
	}
}
/*页面级语言登记表统一入口：读取缺省不建表，写入时才创建；页面无登记表返回 null*/
function langStore(name, create) {
	const ns = window.shearphotos;
	let store = ns && ns[name];
	if (isPlainObject(store)) return store;
	if (!create) return null;
	const target = ns || (window.shearphotos = {});
	store = target[name] = Object.create(null);
	return store;
}
function snapshotLangStore() {
	const snapshot = Object.create(null);
	const store = langStore(LANG_PACK_STORE);
	if (!store) return snapshot;
	const codes = Object.keys(store);
	for (let i = 0; i < codes.length; i++) snapshot[codes[i]] = store[codes[i]];
	return snapshot;
}
function storedLangUrlCode(url) {
	const urls = langStore(LANG_URL_STORE);
	if (!urls || !hasOwn.call(urls, url)) return "";
	const code = urls[url];
	return isString(code) && LANG_CODE_RE.test(code) ? code : "";
}
function rememberLangUrl(url, code) {
	LANG_URL_CODES[url] = code;
	langStore(LANG_URL_STORE, true)[url] = code;
	langStore(LANG_PACK_STORE, true)[code] = LANG[code];
}
function langCodeByUrl(url) {
	let code = LANG_URL_CODES[url] || storedLangUrlCode(url);
	if (!code) return "";
	if (!registerStoredLang(code)) return "";
	LANG_URL_CODES[url] = code;
	return code;
}
/*同步解析已去空白的语言引用: 已注册代码、页面登记表字典或已加载过的外挂 URL; 未加载的返回空串*/
function resolveLangCodeSync(value) {
	if (!value) return "";
	if (LANG_CODE_RE.test(value) && registerStoredLang(value)) return value;
	const url = resolveLangUrl(value);
	return url ? langCodeByUrl(url) : "";
}

function langCodesTouchedSince(version) {
	const codes = Object.keys(LANG);
	const result = [];
	for (let i = 0; i < codes.length; i++) {
		if ((langWriteSeq[codes[i]] || 0) > version) result.push(codes[i]);
	}
	return result;
}
function storeChangedLangCode(beforeStore, derived) {
	const store = langStore(LANG_PACK_STORE);
	if (!store) return "";
	const codes = Object.keys(store);
	let candidate = "";
	for (let i = 0; i < codes.length; i++) {
		const code = codes[i];
		if (!LANG_CODE_RE.test(code)) continue;
		const dict = store[code];
		if (beforeStore[code] === dict || !isPlainObject(dict) || Object.keys(dict).length === 0) continue;
		if (code === derived) return code;
		if (!candidate) candidate = code;
	}
	return candidate;
}
function pickExternalLangCode(url, beforeSeq, beforeStore, beforeCodes) {
	const derived = langCodeFromUrl(url);
	/*URL 文件名就是语言代码：优先取同名包；本次模块没调 addLang 时从登记表强制合并（兼容页面已预执行或覆盖已有代码）*/
	if (derived) {
		const derivedTouched = (langWriteSeq[derived] || 0) > beforeSeq;
		if (registerStoredLang(derived, !derivedTouched)) return derived;
	}
	const touched = langCodesTouchedSince(beforeSeq);
	if (touched.length === 1) return touched[0];
	if (touched.length > 1) {
		let fresh = "";
		for (let i = 0; i < touched.length; i++) {
			if (beforeCodes[touched[i]]) continue;
			if (fresh) return "";
			fresh = touched[i];
		}
		return fresh;
	}
	const stored = storeChangedLangCode(beforeStore, derived);
	if (stored && registerStoredLang(stored, true)) return stored;
	return "";
}

/*从全局登记表补注册当前核心：开发热更新或页面存在第二个核心时，模块可能已经执行过而不再执行；
  force=true 用于外挂模块只更新了 langPacks 字典（尤其覆盖已有语言代码）时强制合并新文案*/
function registerStoredLang(code, force) {
	const store = langStore(LANG_PACK_STORE);
	if (!store || !hasOwn.call(store, code) || !isPlainObject(store[code])) return hasLang(code);
	if (force || !hasLang(code)) shearphoto.addLang(code, store[code]);
	return hasLang(code);
}

/*动态 import 依赖超时兜底：语言包与插件加载共用同一时限及 setTimer/clearTimer 清退规则*/
function waitLoaderTask(task, createTimeoutError) {
	return new Promise(function(resolve, reject) {
		let timer = 0,
			settled = false;
		const finish = function(ok, value) {
			if (settled) return;
			settled = true;
			timer = clearTimer(timer);
			if (ok) resolve(value);
			else reject(value);
		};
		timer = setTimer(timer, function() {
			finish(false, createTimeoutError());
		}, SCRIPT_LOAD_TIMEOUT);
		Promise.resolve(task).then(function(value) {
			finish(true, value);
		}, function(error) {
			finish(false, error);
		});
	});
}

/*注入一个语言模块脚本并确认注册结果; loader 同步抛错或返回非 Promise 统一转成 Promise 结果*/
function loadLangScript(code) {
	const loader = shearphoto.pluginLoader;
	const fromLoader = !!(loader && isFunction(loader.lang));
	let task;
	try {
		task = fromLoader ?
			waitLoaderTask(loader.lang(code), function() {
				return langError("error.script.timeout", null, code);
			}) :
			shearphoto.loadScript(pluginUrlOf(PLUGIN_FILES.langDir + code + ".mjs"), {
				type: "module",
				key: `lang:${code}`,
				test: function() {
					return registerStoredLang(code);
				}
			});
	} catch (error) {
		return Promise.reject(error);
	}
	return task.then(function() {
		/*原生 script 路径已由 loadScript.test 校验过注册，这里只需补 loader 动态 import 的校验*/
		if (fromLoader && !registerStoredLang(code)) throw langError("error.script.notReady", null, code);
		return shearphoto;
	});
}

/*同一任务表内按 key 并发去重：成功/失败后清理，只清理自己写入的表项，失败允许重试*/
function trackPromiseTask(store, key, start) {
	if (store[key]) return store[key];
	let task;
	try {
		task = Promise.resolve(start());
	} catch (error) {
		return Promise.reject(error);
	}
	const tracked = task.then(function(value) {
		if (store[key] === tracked) delete store[key];
		return value;
	}, function(error) {
		if (store[key] === tracked) delete store[key];
		throw error;
	});
	store[key] = tracked;
	return tracked;
}

/*语言包并发登记：同一 key 只发起一次加载，成功或失败后都移除，失败可重试*/
function trackLangLoad(key, start) {
	return trackPromiseTask(shearphoto._langLoading, key, start);
}

/*加载外挂 URL 语言模块：注入 module 脚本后从本次 addLang / 页面登记表变化识别注册代码*/
function loadExternalLang(url) {
	return trackLangLoad("url:" + url, function() {
		const beforeSeq = langWriteVersion;
		const beforeStore = snapshotLangStore();
		const beforeCodes = Object.create(null);
		const existing = Object.keys(LANG);
		for (let i = 0; i < existing.length; i++) beforeCodes[existing[i]] = true;
		return shearphoto.loadScript(url, {
			type: "module",
			key: "lang-url:" + url
		}).then(function() {
			let code = langCodeByUrl(url);
			if (!code) code = pickExternalLangCode(url, beforeSeq, beforeStore, beforeCodes);
			if (!code) throw langError("error.script.notReady", null, url);
			rememberLangUrl(url, code);
			return code;
		});
	});
}

/*加载并解析已去空白的语言引用：内置代码返回自身，外挂 URL 返回模块注册的语言代码*/
function loadLangCode(value) {
	if (!value) return Promise.reject(new Error("语言代码无效"));
	if (LANG_CODE_RE.test(value)) {
		if (registerStoredLang(value)) return Promise.resolve(value);
		return trackLangLoad("code:" + value, function() {
			return loadLangScript(value).then(function() {
				return value;
			});
		});
	}
	const url = resolveLangUrl(value);
	if (!url) return Promise.reject(new Error("语言包地址无效：" + value));
	const cached = langCodeByUrl(url);
	if (cached) return Promise.resolve(cached);
	return loadExternalLang(url);
}

shearphoto.loadLang = function(code) {
	return loadLangCode(normalizeLangRef(code)).then(function() {
		return shearphoto;
	});
};
shearphoto.lang = LANG;

/*实例切换语言：语言包按需加载，加载完只刷新当前实例；始终返回 Promise
  同一实例并发切换只采用最后一次请求，晚到的旧包或销毁后的结果直接丢弃*/
shearphoto.prototype.setLang = function(code) {
	if (!this.arg || this._destroyed) return Promise.reject(new Error("shearphoto 实例未初始化，无法切换语言"));
	const instance = this;
	const ref = normalizeLangRef(code);
	const token = nextLangToken(instance);
	const resolved = resolveLangCodeSync(ref);
	if (resolved) return Promise.resolve(shearphoto.setLang(resolved, instance));
	return loadLangCode(ref).then(function(actualCode) {
		if (instance._destroyed || instance._langToken !== token) return false;
		return shearphoto.setLang(actualCode, instance);
	});
};
/*--------------------------语言运行时结束-------------------------------------------------------------------------------*/




shearphoto.MINGGE = function(a) {
	if (!isFunction(a)) return;
	if (document.readyState !== "loading") {
		a();
		return;
	}
	const c = function() {
		off(document, "DOMContentLoaded", c);
		a();
	};
	on(document, "DOMContentLoaded", c);
};
/*--------------------------拉伸, 截图.HTML5的压缩, 剪图的处理核心部份结束-----------------------------------------------------------------------------*/


/*--------------------------拖拽移动处理开始-----------------------------------------------------------------------------*/



/*移动组件按下处理器：原返回闭包改为 class 方法，实例级绑定状态按 D3 用 class 承载*/
class MoveDivDownHandler {
	constructor(this_) {
		this._this = this_;
	}
	handleEvent(event) {
		const this_ = this._this;
		const gesture = beginDragGesture(this_, event);
		if (!gesture) return false;
		const getLT = this_.HTML5.getLT(this_.arg.form);
		const disX = gesture.clientX - safeParseFloat(getLT[0]);
		const disY = gesture.clientY - safeParseFloat(getLT[1]);
		if (isFunction(this_.arg.DivDownFun)) this_.arg.DivDownFun(this_, this_.arg.DivDownFunCtx);
		attachDragMove(this_, this_.DomMove(this_, disX, disY));
		return false;
	}
}

class MoveDiv {
	constructor() {
		this.arg = new Array();
		this.ReckonWH = this.DivW = this.DivH = this.DivDownEVe = this.DomMoveEve = this.DomUpEve = this.eveMold = false;
		this.pinchActive = false;
	}
	_size_(obj) {
		const w = obj.offsetWidth;
		const h = obj.offsetHeight;
		this.ReckonWH = { W: w, H: h, CW: w, CH: h };
	}
	DomUp() {
		return new DragEndHandler(this);
	}
	DomMove(this_, disX, disY) {
		const arg = this_.arg;
		/*截框比可移动区域还大时最大位移取 0，避免整框被拖出图片*/
		const maxL = Math.max(0, arg.MoveWidth - this_.DivW);
		const maxT = Math.max(0, arg.MoveHeight - this_.DivH);
		const state = {
			this_: this_,
			point: this_.eveMold[3],
			html5: this_.HTML5,
			disX: disX,
			disY: disY,
			argform: arg.form,
			maxL: maxL,
			maxT: maxT,
			MoveFun: isFunction(arg.MoveFun) ? arg.MoveFun : noop,
			MoveCtx: arg.MoveCtx
		};
		return startDragMove(this_, applyMoveDivDrag, state);
	}
	et() {
		const to = this.arg.to;
		const cursor = this.arg.cursor === undefined ? "move" : this.arg.cursor;
		const reused = !!this.DivDownEVe;
		const handler = this.DivDownEVe || (this.DivDownEVe = new MoveDivDownHandler(this));
		for (let i = 0; i < to.length; i++) {
			const node = to[i];
			if (reused) this.delEvent(node, { mousedown: handler, touchstart: handler });
			this.addEvent(node, { mousedown: handler, touchstart: handler });
			applyCursorStyle(node.style, cursor);
		}
	}
	delDownEve() {
		const handler = this.DivDownEVe;
		if (!handler) return;
		const to = this.arg.to;
		for (let i = 0; i < to.length; i++) {
			this.delEvent(to[i], { mousedown: handler, touchstart: handler });
		}
	}
	setdiv(argform, CW, CH, arg) {
		if (isFunction(arg.centerFront)) {
			const CWCH = arg.centerFront();
			CW = CWCH[0];
			CH = CWCH[1];
		}
		const DivT = Math.max(0, Math.round((CH - this.DivH) * .5));
		const DivL = Math.max(0, Math.round((CW - this.DivW) * .5));
		this.HTML5.setLT(argform, DivL + "px", DivT + "px");
		if (isFunction(arg.centerfun)) arg.centerfun(DivL, DivT, this);
	}
	SetCenter(arg) {
		if (!arg.center) return;
		this.setdiv(arg.form, this.ReckonWH.CW, this.ReckonWH.CH, arg);
	}
	run(arg) {
		this.arg = arg;
		this.DivW = arg.form.offsetWidth;
		this.DivH = arg.form.offsetHeight;
		this.SetCenter(arg);
		isNumber(arg.zIndex) && (arg.form.style.zIndex = arg.zIndex);
		this.et();
	}
}
/*拖动组件沿用公共事件工具，并跟随所属实例的 isTouch 开关过滤触摸监听*/
MoveDiv.prototype.addEvent = function(obj, evetype, fun, options) {
	return on(obj, evetype, fun, options, null, skipTouchEvents(this.arg));
};
MoveDiv.prototype.delEvent = off;
shearphoto.MoveDiv = MoveDiv;


/*--------------------------拖拽移动处理结束--------------------------------------------------------------------------------------*/

/*--------------------------与服务器交互数据JS部份开始-------------------------------------------------------------------------------*/

shearphoto.JsonString = {
	StringToJson: function(arrtxt) {
		if (!isString(arrtxt)) return false;
		try {
			/*只接受标准 JSON; 禁止用 new Function 执行后端返回内容, 避免不可信数据被当成脚本执行*/
			const array = window.JSON.parse(arrtxt);
			if (!isPlainObject(array) && !isArray(array)) return false;
			return array;
		} catch (e) {
			return false;
		}
	}
};

class MyAjax {
	constructor() {
		this.serverdata = this.erromsg = this.timeout = this.stop = this.xmlhttp = false;
		this.transit = true;
		this._requestCleanup = null;
	}
	/*中止当前请求：解绑事件、清理定时器并断开连接；主动取消不触发任何回调*/
	abort() {
	const xmlhttp = this.xmlhttp;
	this.stop = true;
	this.transit = true;
	this.xmlhttp = false;
	clearTimerRef(this, "timeout", false);
	if (!xmlhttp) return;
	if (this._requestCleanup) {
		this._requestCleanup();
		this._requestCleanup = null;
	}
	try {
		xmlhttp.abort();
	} catch (error) {
		/*请求已结束或未发出时 abort 可能抛错，清理阶段忽略即可*/
	}
	}
	/*统一的 AJAX 入口：兼容字符串 / FormData、GET / POST、同步 / 异步、超时与上传进度。
  arg: { url, data, type, async, timeout, cache, lock, progress, complete, success, error }
  返回 false 表示锁未释放或环境不支持；请求已发起返回 true。
  success 只接收 2xx 响应并去掉首尾空白; error 接收状态码与原始响应文本:
  0 = 完全没收到响应(连不上/断网), 504 = 超时, 505 = 请求创建/发送失败*/
	carry(arg) {
	if (!arg || !arg.url || isUndefined(window.XMLHttpRequest)) return false;
	if (arg.lock && !this.transit) return false;
	const self = this;
	const isFormData = objectToString.call(arg.data) === "[object FormData]";
	let method = String(arg.type || "GET").toUpperCase();
	const async = arg.async !== false;
	let data = isFormData ? arg.data : trimText(arg.data);
	let url = arg.url;
	const xmlhttp = new XMLHttpRequest();
	let timer = false;
	let finished = false;
	let progressHandler = null;
	let readyHandler = null;

	/*解绑本次请求的监听，避免结束后的 XHR 继续持有闭包*/
	function cleanupRequest() {
		if (readyHandler) off(xmlhttp, "readystatechange", readyHandler);
		readyHandler = null;
		if (progressHandler && xmlhttp.upload) off(xmlhttp.upload, "progress", progressHandler);
		progressHandler = null;
		if (self._requestCleanup === cleanupRequest) self._requestCleanup = null;
	}

	/*统一结算：只执行一次，避免 readystatechange / 超时 / abort 重复回调*/
	function finish(code, text) {
		if (finished) return;
		finished = true;
		clearTimer(timer);
		timer = false;
		cleanupRequest();
		/*已被更晚的请求顶替：旧响应直接丢弃，不动当前请求状态*/
		if (self.xmlhttp !== xmlhttp) return;
		self.xmlhttp = false;
		self.timeout = false;
		self.transit = true;
		if (code >= 200 && code < 300) {
			self.erromsg = false;
			self.serverdata = trimText(toDisplayText(text));
			if (isFunction(arg.success)) arg.success(self.serverdata);
			return;
		}
		self.erromsg = code;
		/*错误回调带上原始响应文本：保存等场景据此区分「服务端没返回任何数据」和「后端明确报错」*/
		if (isFunction(arg.error)) arg.error(code, toDisplayText(text));
	}

	if (isFormData) method = "POST";
	if (method === "GET") {
		if (data) url += (url.indexOf("?") < 0 ? "?" : "&") + data;
		data = null;
	}
	self.transit = false;
	self.stop = false;
	self.erromsg = false;
	self.serverdata = false;
	self.xmlhttp = xmlhttp;
	self._requestCleanup = cleanupRequest;
	readyHandler = function() {
		if (finished) return;
		if (xmlhttp.readyState === 4) {
			finish(xmlhttp.status || 0, xmlhttp.responseText);
		} else if (xmlhttp.readyState === 0) {
			/*部分老内核连不上时只回到 0, 不会进入 4*/
			finish(0, "");
		}
	};
	on(xmlhttp, "readystatechange", readyHandler);
	if (isFunction(arg.progress) && xmlhttp.upload) {
		progressHandler = arg.progress;
		on(xmlhttp.upload, "progress", progressHandler);
	}
	try {
		xmlhttp.open(method, url, async);
		if (method !== "GET" && !isFormData) {
			xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		}
		if (method === "GET" && arg.cache !== true) {
			xmlhttp.setRequestHeader("If-Modified-Since", "0");
		}
		if (async && arg.timeout > 0) {
			timer = self.timeout = setTimer(0, function() {
				if (finished) return;
				finish(504, "");
				try {
					xmlhttp.abort();
				} catch (error) {
					/*超时后 abort 抛错不影响超时结算*/
				}
			}, arg.timeout);
		}
		isFunction(arg.complete) && arg.complete();
		/*complete 回调内可能取消保存或重发请求：当前请求已失效时清理旧监听/计时器，绝不能再 send 旧 XHR*/
		if (finished || self.xmlhttp !== xmlhttp) {
			clearTimer(timer);
			cleanupRequest();
			return true;
		}
		xmlhttp.send(data || null);
	} catch (error) {
		finish(505, "");
		return true;
	}
	/*同步请求: send 返回即结算; 部分浏览器也会同步触发 readystatechange, finish 保证只执行一次*/
	if (!async) finish(xmlhttp.status || 0, xmlhttp.responseText);
	return true;
	}
}
shearphoto.MyAjax = MyAjax;
/*--------------------------与服务器交互数据JS部份结束-------------------------------------------------------------------------------*/





/*--------------------------选择上传截图的JS部份开始-------------------------------------------------------------------------------*/
class frameUpImg {
	constructor(options = {}) {
		assertOptions(options, "frameUpImg");
		let inputs, i;
		this.FORM = options.FORM || null;
		this.upfile = options.upfile || (this.FORM && this.FORM.upImg) || null;
		if (!this.upfile && this.FORM && this.FORM.getElementsByTagName) {
			inputs = this.FORM.getElementsByTagName("input");
			for (i = 0; i < inputs.length; i++) {
				if (inputs[i].name === "upImg") {
					this.upfile = inputs[i];
					break;
				}
			}
		}
		this.options = options;
		this._changeHandler = this._onInputChange.bind(this);
		this._clickHandler = this._onInputClick.bind(this);
		this._boundInput = null;
		this._clickBlocked = false;
		!isFunction(options.erro) && (options.erro = noop);
		this.parentNodes = this.upfile && this.upfile.parentNode;
	}
	_onInputChange() {
		const input = this.upfile;
		if (input.value === "") return;
		this._clickBlocked = true;
		this.Upsubmit(input);
	}
	_onInputClick(event) {
		if (this._clickBlocked) {
			preventDefaultEvent(event);
			return;
		}
		if (isFunction(this.options.fileClick)) this.options.fileClick();
	}
	/*选图失败统一收口：恢复 input 选择态后再由外部统一提示，避免各分支漏清理*/
	_reportError(instance, langKey) {
		this.DelCreateUpfile();
		this.options.erro(instanceT(instance, langKey));
	}
	_unbindUpfile() {
		const input = this._boundInput;
		if (!input) return;
		off(input, { change: this._changeHandler, click: this._clickHandler });
		this._boundInput = null;
	}
	_bindUpfile() {
		const input = this.upfile;
		if (this._boundInput === input) return;
		on(input, { change: this._changeHandler, click: this._clickHandler });
		this._boundInput = input;
	}
	DelCreateUpfile() {
		if (!this.upfile || !this.parentNodes) return;
		const bound = !!this._boundInput;
		this._unbindUpfile();
		removeNode(this.upfile);
		const inputfile = document.createElement("input");
		inputfile.setAttribute("type", "file");
		inputfile.setAttribute("name", "upImg");
		inputfile.setAttribute("accept", this.options.accept || IMAGE_ACCEPT);
		this.parentNodes.appendChild(inputfile);
		this.upfile = inputfile;
		this._clickBlocked = false;
		if (bound) this._bindUpfile();
	}
	destroy() {
		this._unbindUpfile();
		this.upfile = null;
		this.FORM = false;
		this.parentNodes = false;
		this.options = false;
		this._clickBlocked = false;
		this._changeHandler = null;
		this._clickHandler = null;
	}
	/*选图与拍照降级 input 统一交给实例 loadFile: 类型白名单/排除、MIME 校验、大小限制、
	  强制输出格式与 GIF/HEIC 处理只保留一处入口，避免两套加载逻辑产生行为差异*/
	Upsubmit(upfile) {
		let file;
		const instance = this.options.instance;
		try {
			file = upfile && upfile.files && upfile.files[0];
			if (!file) {
				this._reportError(instance, "error.upload.unsupported2");
				return;
			}
			if (!instance || !isFunction(instance.loadFile)) {
				this._reportError(instance, "error.image.formatUnsupported");
				return;
			}
			this.DelCreateUpfile();
			callUiApi(instance, instance.loadFile, file);
		} catch (e) {
			this._reportError(instance, "error.image.notImage");
		}
	}
	run() {
		if (!this.upfile) return;
		this._clickBlocked = false;
		this._bindUpfile();
	}
}
shearphoto.frameUpImg = frameUpImg;
/*--------------------------选择上传截图的JS部份结束-------------------------------------------------------------------------------*/

/*--------------------------H5 拍照(getUserMedia)开始-------------------------------------------------------------------------------*/
/*停止媒体流的所有轨道; close 之后迟到的流也必须释放, 避免摄像头一直占用。
  单个轨道 stop 异常不能阻断其余轨道释放*/
function stopMediaStream(stream) {
	let tracks;
	let i;
	let track;
	if (!stream) return;
	try {
		tracks = isFunction(stream.getTracks) ? stream.getTracks() : (isFunction(stream.getVideoTracks) ? stream.getVideoTracks() : []);
	} catch (error) {
		return;
	}
	if (!tracks) return;
	for (i = 0; i < tracks.length; i++) {
		track = tracks[i];
		if (!track || !isFunction(track.stop)) continue;
		try {
			track.stop();
		} catch (stopError) {
			/*继续停止后面的轨道*/
		}
	}
}

/*视频首帧就绪的 readyState: HAVE_CURRENT_DATA, 此时 drawImage 才拿得到真实画面*/
const CAMERA_FRAME_READY = 2;
/*视频首帧可能由三种就绪事件任一触发，绑定时与 close 解绑必须使用同一清单*/
const CAMERA_FRAME_EVENTS = ["loadedmetadata", "loadeddata", "canplay"];
/*相机默认启动超时、拍照最长边上限与预览质量上限：避免弹窗一直等待及离屏画布/预览 Blob 过大*/
const CAMERA_OPEN_TIMEOUT = 15000;
const CAMERA_SNAP_MAX = 1600;
const CAMERA_PREVIEW_QUALITY = 0.85;
/*打开流程被关闭/切后台打断时的错误码：插件层据此静默收尾，不重复弹错误提示*/
const CAMERA_CANCEL_CODE = "cancelled";
/*播放摄像头画面：个别移动端浏览器在元数据就绪前调用 play 会被拒绝，后续事件触发时允许重试*/
function playVideoElement(video) {
	try {
		const result = video.play();
		if (result && isFunction(result["catch"])) result["catch"](noop);
	} catch (error) {
		/*同步异常交给后续帧事件重试*/
	}
}
/*发起 getUserMedia: 个别浏览器会在参数不合法时同步抛错, 统一包成 Promise 便于错误回调*/
function startUserMedia(constraints) {
	try {
		return Promise.resolve(navigator.mediaDevices.getUserMedia(constraints));
	} catch (error) {
		return Promise.reject(error);
	}
}
/*默认约束失败且属于约束不满足时退回纯视频约束：兼容不支持 facingMode / 理想分辨率的摄像头驱动*/
function requestCameraStream(options, facingMode) {
	return startUserMedia({
		video: {
			width: { ideal: options.width || 1280 },
			height: { ideal: options.height || 960 },
			facingMode: facingMode
		},
		audio: false
	})["catch"](function(error) {
		if (error && (error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError")) {
			return startUserMedia({ video: true, audio: false });
		}
		throw error;
	});
}

class Camera {
	constructor(container, options = {}) {
		assertOptions(options, "Camera");
		this.container = container;
		this.options = options;
		this.stream = null;
		this.video = null;
		this._videoObjectUrl = null;
		this.facingMode = this.options.facingMode || "user";
		/*首帧就绪才允许拍照：未就绪时快照只会得到一张黑图*/
		this.ready = false;
		this._streamToken = 0;
		this._videoHandler = null;
		this._openTimer = null;
		this._onVisibility = null;
		this._onPageHide = null;
		/*打开完成前保存回调：期间被 close / 页面隐藏取消时通知调用方，避免回调永远悬着*/
		this._openCallback = null;
	}
	/*打开失败统一收尾：先清回调再关闭，避免 close 把同次失败当成用户取消重复回调*/
	failOpen(callback, error) {
		this._openCallback = null;
		this.close();
		callback(error);
	}
	open(callback) {
		const this_ = this;
		let video;
		let token;
		callback = isFunction(callback) ? callback : noop;
		/*任何一次打开先释放旧的流，避免在环境校验失败时残留上一次摄像头占用*/
		this.close();
		/*getUserMedia 要求安全上下文: http 局域网 IP 下真机不可用, 明确提示便于自查*/
		if (window.isSecureContext === false) {
			callback(langError("error.cam.context"));
			return;
		}
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			callback(langError("error.cam.unsupported"));
			return;
		}
		if (!this.container) {
			callback(langError("error.cam.noContainer"));
			return;
		}
		token = this._streamToken = this._streamToken + 1;
		this._openCallback = callback;
		/*启动超时：不授权或首帧一直不到时自动关流并报错，避免弹窗无限等待*/
		const timeoutMs = isNumber(this.options.timeout) && this.options.timeout > 0 ? this.options.timeout : CAMERA_OPEN_TIMEOUT;
		this._openTimer = setTimer(this._openTimer, function() {
			this_._openTimer = null;
			if (token !== this_._streamToken || !this_._openCallback) return;
			this_.failOpen(callback, langError("error.cam.timeout"));
		}, timeoutMs);
		/*页面隐藏/卸载时自动释放摄像头，避免后台继续占用设备*/
		const hideCamera = function() {
			this_.close();
		};
		this_._onVisibility = function() {
			if (document.visibilityState === "hidden") hideCamera();
		};
		this_._onPageHide = hideCamera;
		on(document, "visibilitychange", this_._onVisibility);
		on(window, "pagehide", this_._onPageHide);
		video = document.createElement("video");
		video.autoplay = true;
		video.muted = true;
		video.defaultMuted = true;
		video.playsInline = true;
		video.setAttribute("autoplay", "");
		video.setAttribute("muted", "");
		video.setAttribute("playsinline", "");
		video.setAttribute("webkit-playsinline", "");
		this.container.appendChild(video);
		this.video = video;
		requestCameraStream(this.options, this.facingMode).then(function(stream) {
			/*close / switchCamera / destroy 之后迟到的流必须立即停止*/
			if (token !== this_._streamToken || this_.video !== video || !video.parentNode) {
				stopMediaStream(stream);
				return;
			}
			this_.stream = stream;
			if ("srcObject" in video) {
				video.srcObject = stream;
			} else {
				const URLFun = window.URL;
				const videoUrl = createBlobUrl(URLFun, stream);
				if (!videoUrl) {
					this_.failOpen(callback, langError("error.cam.openFailed"));
					return;
				}
				this_._videoObjectUrl = videoUrl;
				video.src = videoUrl;
			}
			/*首帧到达才算摄像头启动完成：预览比例同步为摄像头原始宽高比，快照也才有真实画面*/
			const onFrame = function() {
				if (this_.video !== video || !video.parentNode) return;
				/*部分移动端 / Safari 在元数据就绪前播放会被拒绝，事件触发后补一次播放请求*/
				if (video.paused) playVideoElement(video);
				if (!video.videoWidth || !video.videoHeight) return;
				if (this_.container.parentNode) {
					this_.container.parentNode.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
				}
				if (this_.ready || video.readyState < CAMERA_FRAME_READY) return;
				clearTimerRef(this_, "_openTimer", null);
				this_._openCallback = null;
				this_.ready = true;
				callback(null);
			};
			this_._videoHandler = onFrame;
			for (let i = 0; i < CAMERA_FRAME_EVENTS.length; i++) on(video, CAMERA_FRAME_EVENTS[i], onFrame);
			/*事件可能已经触发过，补判一次首帧状态；未开始播放时 onFrame 内会发起播放*/
			onFrame();
		})["catch"](function(err) {
			if (token !== this_._streamToken || !this_._openCallback) return;
			this_.failOpen(callback, err || langError("error.cam.openFailed"));
		});
	}
	/*按当前视频帧画到离屏画布，保证快照尺寸与镜像口径统一*/
	snapshotCanvas() {
		const video = this.video;
		let w;
		let h;
		let max;
		let scale;
		let cw;
		let ch;
		let canvas;
		let ctx;
		/*首帧未到就拍照只会得到一张黑图，直接拒绝出图*/
		if (!this.ready || !video) return false;
		/*就绪时 videoWidth / videoHeight 就是摄像头原始宽高，快照与预览完全一致*/
		w = video.videoWidth;
		h = video.videoHeight;
		if (!w || !h) return false;
		/*默认限制最长边，避免按摄像头最高分辨率创建大画布拉高峰值内存；显式 snapMax:0 才不限制*/
		max = this.options.snapMax === undefined ? CAMERA_SNAP_MAX : parseFiniteNumber(this.options.snapMax);
		if (max === false || max < 0) max = CAMERA_SNAP_MAX;
		scale = max > 0 ? Math.min(1, max / Math.max(w, h)) : 1;
		cw = Math.round(w * scale);
		ch = Math.round(h * scale);
		canvas = createCanvas(cw, ch);
		if (!canvas) return false;
		ctx = isFunction(canvas.getContext) ? canvas.getContext("2d") : null;
		if (!ctx) {
			releaseCanvas(canvas);
			return false;
		}
		try {
			if (this.options.mirror && this.facingMode === "user") {
				ctx.translate(cw, 0);
				ctx.scale(-1, 1);
			}
			ctx.drawImage(video, 0, 0, cw, ch);
		} catch (error) {
			releaseCanvas(canvas);
			return false;
		}
		return { canvas: canvas, width: cw, height: ch };
	}
	/*直接产出 JPEG/PNG Blob: 内部拍照入口走这里, 跳过 dataURL/base64 拷贝与二次 FormBlob*/
	snapBlob() {
		const frame = this.snapshotCanvas();
		if (!frame) return Promise.resolve(false);
		const canvas = frame.canvas, width = frame.width, height = frame.height,
			type = this.options.type || "image/jpeg", quality = normalizeUnitRange(this.options.quality, 0.9);
		return new Promise(function(resolve, reject) {
			canvasBlobCore(canvas, type, quality, true, function(blob) {
				releaseCanvas(canvas);
				resolve({ blob: blob, width: width, height: height });
			}, function(error) {
				releaseCanvas(canvas);
				reject(error);
			});
		});
	}
	switchCamera(callback) {
		this.facingMode = this.facingMode === "user" ? "environment" : "user";
		this.open(callback);
	}
	close() {
		const video = this.video;
		const stream = this.stream || (video && video.srcObject) || null;
		const pending = this._openCallback;
		this._openCallback = null;
		this._streamToken = this._streamToken + 1;
		this.stream = null;
		this.ready = false;
		clearTimerRef(this, "_openTimer", null);
		if (this._onVisibility) {
			off(document, "visibilitychange", this._onVisibility);
			this._onVisibility = null;
		}
		if (this._onPageHide) {
			off(window, "pagehide", this._onPageHide);
			this._onPageHide = null;
		}
		try {
			/*停止所有轨道；即使流挂在 video.srcObject 上也要释放，避免摄像头指示灯常亮*/
			stopMediaStream(stream);
			if (this._videoObjectUrl) {
				revokeBlobUrl(window.URL, this._videoObjectUrl);
				this._videoObjectUrl = null;
			}
			if (video) {
				if (this._videoHandler) {
					for (let i = 0; i < CAMERA_FRAME_EVENTS.length; i++) off(video, CAMERA_FRAME_EVENTS[i], this._videoHandler);
					this._videoHandler = null;
				}
				if (isFunction(video.pause)) video.pause();
				if ("srcObject" in video) video.srcObject = null;
				else if (video.src) video.src = "";
				removeNode(video);
			}
		} catch (error) {
			/*某项媒体资源清理异常时仍继续收尾，避免摄像头流占用或弹窗卡死*/
		} finally {
			this.video = null;
			if (this.container) this.container.innerHTML = "";
			/*打开尚未完成时被关闭（页面隐藏、重复打开、切换摄像头）：通知调用方已取消，避免等待悬空；
			  回调异常由安全调用隔离，不能阻断关闭收尾或向上冒泡打断实例清理链*/
			if (pending) {
				const cancelError = langError("error.cam.cancelled");
				cancelError.code = CAMERA_CANCEL_CODE;
				invokeHook(pending, null, cancelError);
			}
		}
	}
}
shearphoto.Camera = Camera;
/*--------------------------H5 拍照(getUserMedia)结束-------------------------------------------------------------------------------*/

/*--------------------------依赖脚本按需加载（语言包 / 特效 / GIF / HEIC / 相册共用）--------------------------*/
/*插件加载器: 由打包器接管时(动态 import)核心不再拼 URL; 不设置就保持 pluginUrl 的脚本加载方式。
  loader 形状: { script(name) -> Promise, lang(code) -> Promise, worker() -> URL };
  HEIC 复用 worker() 返回的共用 Worker 文件。*/
shearphoto.pluginLoader = null;
shearphoto.setPluginLoader = function(loader) {
	shearphoto.pluginLoader = loader && isFunction(loader.script) ? loader : null;
	return shearphoto;
};
/*同一 key 并发只注入一个标签; onload 必须通过 test 校验才算成功, 失败移除节点并清掉去重记录, 可再次重试。
  一个 key 只对应一套 test: 不同校验条件请用不同 key, 否则后到的调用会复用前一个的加载结果*/
shearphoto._scriptLoading = Object.create(null);
/*脚本加载失败错误: 显式 error 文案优先; errorKey 用资源自己的语言键; 否则用通用脚本错误键并按实例语言补 URL*/
function scriptError(options, key, url) {
	if (options.error) return new Error(options.error);
	if (options.errorKey) return langError(options.errorKey);
	return langError(key, null, url);
}
shearphoto.loadScript = function(url, options = {}) {
	if (!isString(url)) throw new TypeError("loadScript url 必须是字符串");
	assertOptions(options, "loadScript");
	const test = isFunction(options.test) ? options.test : null,
		key = options.key || url,
		/*默认使用统一脚本超时；显式传 0 表示不超时*/
		timeout = isNumber(options.timeout) && options.timeout >= 0 ? options.timeout : SCRIPT_LOAD_TIMEOUT;
	/*test 由调用方提供：异常按“未就绪”处理，避免 Promise 一直悬着*/
	const check = function() {
		try {
			return !!test();
		} catch (error) {
			return false;
		}
	};
	if (test && check()) return Promise.resolve(true);
	if (shearphoto._scriptLoading[key]) return shearphoto._scriptLoading[key];
	let done = false;
	const task = new Promise(function(resolve, reject) {
		let script = null;
		let timer = 0;
		function onLoad() {
			/*load 只代表脚本执行结束：内容无效时浏览器同样触发，必须由 test 确认依赖已注册*/
			if (test && !check()) {
				finish(false, scriptError(options, "error.script.notReady", url));
				return;
			}
			finish(true);
		}
		function onError() {
			finish(false, scriptError(options, "error.script.load", url));
		}
		const finish = function(ok, error) {
			if (done) return;
			done = true;
			timer = clearTimer(timer);
			off(script, { load: onLoad, error: onError });
			delete shearphoto._scriptLoading[key];
			if (!ok) removeNode(script);
			if (ok) resolve(true);
			else reject(error);
		};
		/*定时器先登记再挂载节点：即使挂载同步失败也能统一走 finish 清理*/
		if (timeout) {
			timer = setTimer(timer, function() {
				finish(false, scriptError(options, "error.script.timeout", url));
			}, timeout);
		}
		try {
			script = document.createElement("script");
			/*同 id 的旧节点先清掉，重试或版本切换时不会留下重复标签*/
			if (options.id) {
				const old = document.getElementById(options.id);
				removeNode(old);
			}
			script.async = true;
			if (options.type === "module") script.type = "module";
			if (options.id) script.id = options.id;
			on(script, { load: onLoad, error: onError });
			script.src = url;
			(document.head || document.body).appendChild(script);
		} catch (error) {
			finish(false, error);
		}
	});
	if (!done) shearphoto._scriptLoading[key] = task;
	return task;
};

/*运行时依赖按需加载：已就绪直接复用；同一依赖并发只加载一次，失败后清掉任务允许重试。
  loader 存在时交给打包器动态 import, 否则按 pluginUrl 加载脚本; ready 返回就绪对象或布尔值。
  loader 同步抛错或返回非 Promise 统一转成 Promise 结果, loadScript 的 timeout 默认值只在 loadScript 里兜底。*/
const pluginLoadTasks = Object.create(null);
function loadPluginResource(name, ready) {
	const current = ready();
	if (current) return Promise.resolve(current);
	return trackPromiseTask(pluginLoadTasks, name, function() {
		const resource = PLUGIN_RESOURCES[name],
			loader = shearphoto.pluginLoader,
			read = function() {
				const value = ready();
				if (!value) throw langError(resource.error);
				return value;
			};
		const task = loader ?
			waitLoaderTask(loader.script(name), function() {
				return langError(resource.error);
			}) :
			shearphoto.loadScript(pluginUrlOf(resource.file), {
				key: resource.key || name,
				id: resource.id,
				test: function() {
					return !!ready();
				},
				errorKey: resource.error
			});
		return Promise.resolve(task).then(read);
	});
}

/*--------------------------效果引擎按需加载(ES6 Promise)-------------------------------------------------------------------------------*/
shearphoto.loadEffects = function() {
	const SP = shearphoto;
	/*浏览器支持 Worker 时特效在 Worker 内执行，主线程无需下载特效模块脚本*/
	const worker = SP.effectWorker;
	if (worker.supported()) return Promise.resolve(SP);
	return loadEffectsFallback().then(function() {
		return SP;
	});
};

/*--------------------------效果 Worker: 把像素计算移出主线程-------------------------------------------------------------------------------*/
/*能力检测只算一次：环境不会在运行期变化，避免每次特效/GIF 调用重复做类型判断*/
let effectWorkerSupported = null;
/*解析特效 Worker 来源: loader 可返回地址或 Promise; 未注册 / 抛错返回 null */
function resolveEffectWorkerSource() {
	const loader = shearphoto.pluginLoader;
	if (!loader) return pluginUrlOf(PLUGIN_FILES.effectWorker);
	if (!isFunction(loader.worker)) return null;
	try {
		return loader.worker();
	} catch (error) {
		return null;
	}
}
/*Worker 地址动态加载慢网络兜底：Promise 超时清退、并发共享同一任务，失败/超时可重试*/
let workerSourceTask = null;
function waitWorkerSource(source) {
	if (!getThen(source)) return Promise.resolve(source);
	if (workerSourceTask) return workerSourceTask;
	const task = waitLoaderTask(source, function() {
		return langError("error.script.timeout", null, "worker");
	}).then(function(url) {
		if (workerSourceTask === task) workerSourceTask = null;
		return url;
	}, function(error) {
		if (workerSourceTask === task) workerSourceTask = null;
		throw error;
	});
	workerSourceTask = task;
	return task;
}
function getWorkerSource() {
	if (workerSourceTask) return workerSourceTask;
	return waitWorkerSource(resolveEffectWorkerSource());
}
/*运行时依赖真实地址: 打包器通过 loader.resource(name) 返回已发资源地址(文件可带 hash),
  原生用法或无 resource 时回退 pluginUrl 固定目录; Worker 内按需 importScripts 与主线程兜底共用同一地址规则*/
function pluginResourceUrl(name) {
	const loader = shearphoto.pluginLoader;
	if (loader && isFunction(loader.resource)) {
		const url = loader.resource(name);
		if (isString(url) && url) return url;
	}
	return pluginUrlOf(PLUGIN_FILES[name]);
}
/*effectWorker 参数错误统一构造: api 为对外方法名, field 为空表示 opts 整体*/
function workerTypeError(api, field, message) {
	return new TypeError("effectWorker." + api + (field ? " opts." + field : " opts") + " " + message);
}
function gifSourceId(opts, api) {
	const id = opts.sourceId;
	if ((isFiniteNumber(id) && id > 0) || (isString(id) && id !== "")) return id;
	throw workerTypeError(api, "sourceId", "必须是正数或非空字符串");
}
function gifBuffer(opts, api) {
	if (opts.cached !== undefined && !isBoolean(opts.cached))
		throw workerTypeError(api, "cached", "必须是布尔值");
	if (opts.cached === true && opts.buffer === undefined) return undefined;
	if (objectToString.call(opts.buffer) !== "[object ArrayBuffer]")
		throw workerTypeError(api, "buffer", "必须是 ArrayBuffer");
	return opts.buffer;
}
function gifFiniteNumber(value, field, api) {
	if (!isFiniteNumber(value))
		throw workerTypeError(api, field, "必须是有限数字");
	return value;
}
function gifPositiveNumber(value, field, api) {
	if (!isFiniteNumber(value) || value <= 0)
		throw workerTypeError(api, field, "必须是正数");
	return value;
}
function gifNumberOption(value, field, api) {
	if (value === undefined) return 0;
	if (!isFiniteNumber(value) || value < 0)
		throw workerTypeError(api, field, "必须是非负有限数字");
	return value;
}
function gifNameOption(value, api) {
	if (value === undefined) return "";
	if (!isString(value))
		throw workerTypeError(api, "name", "必须是字符串");
	return value;
}
function gifLimits(limits, api) {
	if (limits === undefined) return undefined;
	if (!isPlainObject(limits))
		throw workerTypeError(api, "limits", "必须是对象");
	gifNumberOption(limits.maxFrames, "limits.maxFrames", api);
	gifNumberOption(limits.maxPixels, "limits.maxPixels", api);
	return limits;
}
function gifBooleanOption(value, field, api, defaultValue) {
	if (value === undefined) return defaultValue;
	if (!isBoolean(value))
		throw workerTypeError(api, field, "必须是布尔值");
	return value;
}
function gifNonEmptyArrayOption(value, field, api) {
	if (!isArray(value) || !value.length)
		throw workerTypeError(api, field, "必须是非空数组");
	return value;
}
/*Worker 请求公共校验：保留调用方各自的错误文案前缀*/
function assertWorkerPayload(payload, transfer, api) {
	if (!isObject(payload)) throw new TypeError(api + " payload 必须是对象");
	if (!isArray(transfer)) throw new TypeError(api + " transfer 必须是数组");
}
function assertWorkerTimeout(timeout, label) {
	if (!isFiniteNumber(timeout) || timeout <= 0)
		throw new TypeError(label + " 必须是正数");
}

/*GIF 管线 API 公共参数校验与请求投递：对象/sourceId/buffer/limits 与分发字段只维护这一份*/
function gifApiRequest(manager, api, opts, build) {
	if (!isObject(opts)) throw workerTypeError(api, "", "必须是对象");
	const sourceId = gifSourceId(opts, api);
	const buffer = gifBuffer(opts, api);
	const payload = build(opts);
	payload.type = api;
	payload.sourceId = sourceId;
	payload.buffer = buffer;
	payload.limits = gifLimits(opts.limits, api);
	return manager.request(payload, buffer ? [buffer] : []);
}
shearphoto.effectWorker = {
	worker: false,
	workerHandlers: null,
	/*Worker 实例代次：每次重建递增，供 GIF 源缓存确认判断 Worker 是否已更换*/
	workerEpoch: 0,
	/*Worker 内部 GIF 缓存代次：主动清缓存成功时递增，让主线程下轮请求直接带源缓冲，不再先吃一次 cacheMiss*/
	cacheEpoch: 0,
	pending: Object.create(null),
	uid: 0,
	idleTimer: false,
	/*释放代次：异步获取 Worker 地址期间发生 release 时，旧任务结果返回后不得再创建 Worker*/
	releaseEpoch: 0,
	/*进行中的任务数：覆盖 acquire / createImageBitmap 到结果返回，避免释放逻辑在任务准备阶段终止 Worker*/
	activeTasks: 0,
	/*生命周期清理遇到进行中任务时登记：最后一个任务结束后立即终止，不再等待空闲计时*/
	releaseWhenIdle: false,
	/*Worker 空闲多久后清理内部 GIF 缓存(毫秒): 30 秒内连续切特效复用同一 Worker 与已加载依赖; 到期只清缓存不终止 Worker; 0 表示不清理*/
	idleMs: 3e4,
	supported: function() {
		if (effectWorkerSupported === null) {
			effectWorkerSupported = !!(workerCanvasSupported() && createBitmap);
		}
		return effectWorkerSupported;
	},
	/*清掉空闲清理计时器*/
	cancelIdle: function() {
		clearTimerRef(this, "idleTimer", false);
	},
	/*没有排队任务时启动空闲清理计时；已登记生命周期回收或新任务进来时先清掉计时器*/
	maybeIdle: function() {
		const self_ = this;
		if (this.activeTasks > 0 || hasPendingTask(this.pending)) return;
		this.cancelIdle();
		if (!this.worker) {
			this.releaseWhenIdle = false;
			return;
		}
		if (this.releaseWhenIdle) {
			this.release();
			return;
		}
		if (!this.idleMs) return;
		this.idleTimer = setTimer(0, function() {
			self_.idleTimer = false;
			if (self_.activeTasks > 0 || hasPendingTask(self_.pending)) return;
			/*空闲只清 GIF 帧/编码/画布缓存，保留 Worker 与已加载依赖，下次任务复用同一线程*/
			self_.clearGifCache();
		}, this.idleMs);
	},
	/*解绑 Worker 消息/错误监听，避免终止后的 Worker 继续持有回调与实例状态*/
	detachWorker: function(worker) {
		const meta = this.workerHandlers;
		if (!meta || meta.worker !== worker) return;
		this.workerHandlers = null;
		off(meta.worker, { message: meta.message, error: meta.error, messageerror: meta.error });
	},
	/*拒绝所有未完成任务：先跑任务自己的失败清理（如关闭位图），再失败 Promise*/
	rejectPending: function(error) {
		const pending = this.pending;
		const keys = Object.keys(pending);
		let task;
		this.pending = Object.create(null);
		for (let i = 0; i < keys.length; i++) {
			task = pending[keys[i]];
			if (task.onFail) {
				try {
					task.onFail();
				} catch (cleanupError) {
					task.reject(cleanupError);
					continue;
				}
			}
			task.reject(error);
		}
	},
	/*统一回收 Worker: 解绑监听、终止线程并让未完成任务失败, 避免销毁后 Promise 一直悬挂*/
	disposeWorker: function(worker, error) {
		this.cancelIdle();
		this.releaseWhenIdle = false;
		if (!worker) return false;
		if (this.worker === worker) {
			this.worker = false;
			this.detachWorker(worker);
		}
		worker.terminate();
		this.rejectPending(error);
		return true;
	},
	/*终止 Worker 并让未完成任务失败*/
	release: function() {
		this.releaseEpoch = this.releaseEpoch + 1;
		this.disposeWorker(this.worker, langError("tip.workerReleased"));
	},
	/*生命周期清理入口：空闲时立即回收；有任务时登记最后一个任务结束后立即回收（不等待空闲计时）*/
	releaseIfIdle: function() {
		if (this.activeTasks > 0 || hasPendingTask(this.pending)) {
			/*Worker 地址异步就绪时尚未创建 Worker, 同样先登记, 等创建后的最后一个任务结束再回收*/
			this.releaseWhenIdle = true;
			return false;
		}
		if (!this.worker) {
			this.releaseWhenIdle = false;
			return false;
		}
		this.release();
		return true;
	},
	/*清空 Worker 内的 GIF 解码帧/编码结果/离屏画布缓存：不终止 Worker、不重载特效与 GIF 模块，后续 GIF 按需重建；成功后递增 cacheEpoch 让主线程下轮请求直接带源缓冲*/
	clearGifCache: function() {
		const worker = this.worker;
		if (!worker) return false;
		try {
			worker.postMessage({ type: "gifCacheClear" });
			/*清理已送达时取消待执行的空闲清理计时，避免重复下发与重复递增缓存代次；投递失败保留原计时供后续重试*/
			this.cancelIdle();
			this.cacheEpoch = this.cacheEpoch + 1;
			return true;
		} catch (error) {
			return false;
		}
	},
	/*任务计数：新任务进来取消待回收标记；结果返回或失败后递减并重新安排空闲/回收*/
	trackTask: function(task) {
		const self_ = this;
		this.cancelIdle();
		this.releaseWhenIdle = false;
		this.activeTasks = this.activeTasks + 1;
		const done = function() {
			self_.activeTasks = Math.max(0, self_.activeTasks - 1);
			self_.maybeIdle();
		};
		return task.then(function(value) {
			done();
			return value;
		}, function(error) {
			done();
			throw error;
		});
	},
	/*创建 Worker 的公共逻辑: 地址为空或构造失败返回 false; 已有 Worker 直接复用, 避免重复创建后旧线程无人回收*/
	open: function(url) {
		if (this.worker) return this.worker;
		let created = null;
		try {
			/*先解析依赖地址: loader.resource 异常时不会留下已创建的 Worker*/
			const resources = {
				effects: pluginResourceUrl("effects"),
				gif: pluginResourceUrl("gif")
			};
			const worker = new Worker(url),
				self_ = this;
			created = worker;
			const handleMessage = function(event) {
				if (self_.worker !== worker) return;
				const data = event.data || {};
				/*Worker 内部空闲清理同样会让 GIF 缓存失效，推进代次让下一轮请求主动携带源缓冲*/
				if (data.type === "gifCacheCleared") {
					/*Worker 已自行清理 GIF 缓存：取消可能残留的主线程空闲计时，避免再次下发 gifCacheClear 重复递增代次*/
					self_.cancelIdle();
					self_.cacheEpoch = self_.cacheEpoch + 1;
					return;
				}
				const task = self_.pending[data.id];
				if (!task) return;
				delete self_.pending[data.id];
				if (data.error) {
					const err = new Error(data.error);
					err.limit = !!data.limit;
					if (data.cacheMiss) err.cacheMiss = true;
					copyErrorLang(err, data);
					task.reject(err);
				} else if (task.raw) {
					/*GIF 管线返回结构化结果(meta / 帧 / 编码缓冲), 不做 blob 包装*/
					task.resolve(data);
				} else {
					task.resolve(data.buffer ? { width: data.width, height: data.height, data: new Uint8ClampedArray(data.buffer) } : data.blob);
				}
			};
			const handleError = function(event) {
				if (self_.worker !== worker) return;
				self_.disposeWorker(worker, event.message ? new Error(event.message) : langError("error.worker.run"));
			};
			on(worker, { message: handleMessage, error: handleError, messageerror: handleError });
			this.workerHandlers = { worker: worker, message: handleMessage, error: handleError };
			this.worker = worker;
			this.workerEpoch = this.workerEpoch + 1;
			/*先登记依赖地址(仅字符串, 不触发下载), Worker 首次用到特效/GIF 能力时才按需 importScripts*/
			worker.postMessage({
				type: "pluginResources",
				resources: resources
			});
			return worker;
		} catch (error) {
			/*Worker 已创建但初始化失败时同样解绑并终止，避免留下无主线程*/
			this.disposeWorker(created, langError("error.worker.run"));
			return false;
		}
	},
	/*统一获取 Worker: loader.worker 可返回地址或 Promise; 源码未就绪时等待, 不再误判成不支持*/
	acquire: function() {
		if (this.worker) return Promise.resolve(this.worker);
		if (!this.supported()) return Promise.resolve(false);
		const self_ = this,
			epoch = this.releaseEpoch;
		const openUrl = function(url) {
			if (!url || epoch !== self_.releaseEpoch) return false;
			return self_.open(url);
		};
		if (workerSourceTask) return workerSourceTask.then(openUrl, function() { return false; });
		const source = resolveEffectWorkerSource();
		if (!source) return Promise.resolve(false);
		if (!getThen(source)) return Promise.resolve(this.open(source));
		return waitWorkerSource(source).then(openUrl, function() { return false; });
	},
	/*
	 * 一次性 Worker 请求：登记 pending → 投递 → 超时统一失败，返回 Promise。
	 * options.worker 复用已取到的 Worker(解码期间被释放时不重建);
	 * options.transfer 转移列表; options.timeout 超时毫秒;
	 * options.raw 原样返回 Worker 结构化结果；
	 * options.onFail 任一失败路径(Worker 已释放 / 投递失败 / 超时 / 异常退出)的清理回调;
	 * options.track=false 表示调用方已把整段异步链计入任务（如 apply 的位图解码阶段），不再重复计数。
	 */
	postWorkerRequest: function(payload, options = {}) {
		assertOptions(options, "postWorkerRequest");
		const self_ = this;
		const timeout = options.timeout === undefined ? 15000 : options.timeout;
		const raw = !!options.raw;
		const transfer = options.transfer === undefined ? [] : options.transfer;
		const onFail = options.onFail;
		assertWorkerPayload(payload, transfer, "postWorkerRequest");
		assertWorkerTimeout(timeout, "postWorkerRequest timeout");
		if (onFail != null && !isFunction(onFail))
			throw new TypeError("postWorkerRequest onFail 必须是函数");
		const send = function(worker) {
			self_.cancelIdle();
			const id = ++self_.uid;
			return new Promise(function(resolve, reject) {
				if (self_.worker !== worker) {
					onFail && onFail();
					reject(langError("error.worker.exited"));
					return;
				}
				const timer = setTimer(0, function() {
					if (!self_.pending[id]) return;
					const error = langError("error.worker.timeout");
					error.code = "EFFECT_TIMEOUT";
					/*终止卡住的 Worker, 避免后续请求全部排队超时*/
					if (self_.worker === worker) {
						self_.disposeWorker(worker, error);
						return;
					}
					self_.rejectPending(error);
				}, timeout);
				const entry = {
					raw: raw,
					onFail: onFail,
					resolve: function(value) {
						clearTimer(timer);
						resolve(value);
						self_.maybeIdle();
					},
					reject: function(error) {
						clearTimer(timer);
						reject(error);
						self_.maybeIdle();
					}
				};
				self_.pending[id] = entry;
				try {
					payload.id = id;
					worker.postMessage(payload, transfer);
				} catch (error) {
					delete self_.pending[id];
					onFail && onFail();
					entry.reject(error);
				}
			});
		};
		if (options.worker) {
			const task = send(options.worker);
			return options.track === false ? task : this.trackTask(task);
		}
		return this.trackTask(this.acquire().then(function(worker) {
			if (!worker) {
				onFail && onFail();
				throw langError("error.worker.unavailable");
			}
			return send(worker);
		}));
	},
	apply: function(image, name, type, quality, raw, background) {
		const self_ = this;
		const ownsBitmap = isImageBitmap(image);
		const closeInput = function() {
			if (ownsBitmap) closeBitmap(image);
		};
		return this.trackTask(this.acquire().then(function(worker) {
			if (!worker) {
				closeInput();
				throw langError("error.worker.unavailable");
			}
			/*解码是异步的：先把空闲计时停掉，避免解码期间触发空闲清理*/
			self_.cancelIdle();
			const post = function(bitmap) {
				return self_.postWorkerRequest({
					name: name,
					type: type,
					quality: quality,
					raw: !!raw,
					background: background || "",
					bitmap: bitmap
				}, {
					worker: worker,
					track: false,
					transfer: [bitmap],
					onFail: function() {
						closeBitmap(bitmap);
					}
				});
			};
			/*调用方已经给了 ImageBitmap(保存路径): 直接 transfer 复用*/
			if (ownsBitmap) return post(image);
			return createBitmap(image).then(post);
		}, function(error) {
			closeInput();
			throw error;
		}));
	},
	/*通用 Worker 请求: 返回结构化结果(GIF 管线用), 超时比单帧特效更宽; onFail 透传给投递失败清理*/
	request: function(payload, transfer, timeoutMs = WORKER_REQUEST_TIMEOUT, onFail) {
		assertWorkerPayload(payload, transfer, "effectWorker.request");
		assertWorkerTimeout(timeoutMs, "effectWorker.request timeoutMs");
		return this.postWorkerRequest(payload, {
			transfer: transfer,
			timeout: timeoutMs,
			raw: true,
			onFail: onFail
		});
	},
	/*GIF 解码(Worker 内缓存, 切换特效不重复解码)*/
	gifDecode: function(opts) {
		return gifApiRequest(this, "gifDecode", opts, function(config) {
			return {
				metaOnly: gifBooleanOption(config.metaOnly, "metaOnly", "gifDecode", false)
			};
		});
	},
	/*GIF 管线：解码(缓存) + 可选缩放 + 批量帧特效 + 编码，一次往返*/
	gif: function(opts) {
		return gifApiRequest(this, "gif", opts, function(config) {
			return {
				wantFrames: gifBooleanOption(config.wantFrames, "wantFrames", "gif", false),
				name: gifNameOption(config.name, "gif"),
				maxColors: gifNumberOption(config.maxColors, "maxColors", "gif"),
				scaleMaxEdge: gifNumberOption(config.scaleMaxEdge, "scaleMaxEdge", "gif"),
				previewMaxEdge: gifNumberOption(config.previewMaxEdge, "previewMaxEdge", "gif"),
				previewMaxColors: gifNumberOption(config.previewMaxColors, "previewMaxColors", "gif")
			};
		});
	},
	/*保存整只 GIF: Worker 内裁剪 + 分档缩放 + 编码, 主线程零像素操作*/
	gifSave: function(opts) {
		return gifApiRequest(this, "gifSave", opts, function(config) {
			const crop = config.crop;
			if (!isPlainObject(crop))
				throw workerTypeError("gifSave", "crop", "必须是对象");
			gifFiniteNumber(crop.X, "crop.X", "gifSave");
			gifFiniteNumber(crop.Y, "crop.Y", "gifSave");
			gifPositiveNumber(crop.IW, "crop.IW", "gifSave");
			gifPositiveNumber(crop.IH, "crop.IH", "gifSave");
			const tiers = gifNonEmptyArrayOption(config.tiers, "tiers", "gifSave");
			for (let i = 0; i < tiers.length; i++) {
				const tier = tiers[i];
				if (!isPlainObject(tier))
					throw workerTypeError("gifSave", "tiers", "每项必须是对象");
				gifPositiveNumber(tier.width, "tiers[" + i + "].width", "gifSave");
				gifPositiveNumber(tier.height, "tiers[" + i + "].height", "gifSave");
			}
			return {
				crop: crop,
				rotation: config.rotation === undefined ? 0 : gifFiniteNumber(config.rotation, "rotation", "gifSave"),
				tiers: tiers,
				name: gifNameOption(config.name, "gifSave"),
				maxColors: gifNumberOption(config.maxColors, "maxColors", "gifSave")
			};
		});
	},
	/*保存路径: 基准帧位图转移给 Worker, 缩放 + 读回 + 编码全在 Worker, 主线程零 getImageData*/
	gifEncodeBitmaps: function(opts, transfer, onFail) {
		if (!isObject(opts)) throw workerTypeError("gifEncodeBitmaps", "", "必须是对象");
		if (!isArray(transfer)) throw new TypeError("effectWorker.gifEncodeBitmaps transfer 必须是数组");
		const width = gifPositiveNumber(opts.width, "width", "gifEncodeBitmaps");
		const height = gifPositiveNumber(opts.height, "height", "gifEncodeBitmaps");
		const baseWidth = gifPositiveNumber(opts.baseWidth, "baseWidth", "gifEncodeBitmaps");
		const baseHeight = gifPositiveNumber(opts.baseHeight, "baseHeight", "gifEncodeBitmaps");
		const looped = gifBooleanOption(opts.looped, "looped", "gifEncodeBitmaps", true);
		const loopCount = gifNumberOption(opts.loopCount, "loopCount", "gifEncodeBitmaps");
		const maxColors = gifNumberOption(opts.maxColors, "maxColors", "gifEncodeBitmaps");
		const frames = gifNonEmptyArrayOption(opts.frames, "frames", "gifEncodeBitmaps");
		for (let i = 0; i < frames.length; i++) {
			const frame = frames[i];
			if (!isPlainObject(frame) || !isObject(frame.bitmap))
				throw workerTypeError("gifEncodeBitmaps", "frames", "每项必须包含位图");
			if (frame.delay !== undefined)
				gifNumberOption(frame.delay, "frames[" + i + "].delay", "gifEncodeBitmaps");
		}
		return this.request({
			type: "gifEncodeBitmaps",
			width: width,
			height: height,
			baseWidth: baseWidth,
			baseHeight: baseHeight,
			looped: looped,
			loopCount: loopCount,
			maxColors: maxColors,
			frames: frames
		}, transfer, WORKER_REQUEST_TIMEOUT, onFail);
	}
};

	return shearphoto;
})(window);

/* ESM 导出：默认导出核心构造器；具名导出与原薄封装保持一致 */
const Core = __shearphotocore;
export default Core;
export const Camera = Core.Camera;
export const MoveDiv = Core.MoveDiv;
export const MyAjax = Core.MyAjax;
export const JsonString = Core.JsonString;
export const effectWorker = Core.effectWorker;
export const loadEffects = Core.loadEffects;
export const loadUA = Core.loadUA;
export const deviceInfo = Core.deviceInfo;
export const isTouch = Core.isTouch;
export const isMobile = Core.isMobile;
export const isIPad = Core.isIPad;
export function addLang(code, dict) {
	Core.addLang(code, dict);
	return dict;
}
export const loadLang = Core.loadLang;
export const langs = Core.langs;
