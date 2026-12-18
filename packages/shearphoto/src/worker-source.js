/*Worker 源码入口：特效 Worker 脚本 + psLib 引擎 + GIF 编解码库按 ?raw 读入，由 Vite 单独打包成 dist chunk。
  npm Blob Worker 无法 importScripts 同目录文件，所以合并成一份；用 self.__shearphotoWorkerInline 标记跳过脚本里的 importScripts。
  顺序不能换：worker 脚本先执行（shim + 注册 shearphoto:gif 监听 + 消息入口），effects 提供 psLib，gif 后执行（派发事件）。*/
import worker from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif-effects-worker.js?raw";
import effects from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-effects.js?raw";
import gif from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js?raw";

/*分号隔开：自执行代码边界避免 ASI 粘连*/
export default "self.__shearphotoWorkerInline = true;\n" + worker + ";\n" + effects + ";\n" + gif + ";\n";
