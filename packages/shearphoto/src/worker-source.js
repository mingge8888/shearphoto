/*Worker 源码入口：特效引擎与 GIF 编解码库按 ?raw 读入，由 Vite 单独打包成 dist chunk。
  顺序不能换：effects 先执行（注册 shearphoto:gif 监听），gif 后执行（派发事件）。*/
import effects from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-effects.js?raw";
import gif from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js?raw";

/*分号隔开：两段都是自执行代码，避免 ASI 把边界粘成一行表达式*/
export default effects + ";\n" + gif + ";\n";
