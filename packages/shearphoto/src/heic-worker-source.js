/*HEIC 解码源码入口：约 1.3MB，只在首次导入 HEIC 时按需加载，不做预热。
  包含 heic2any/libheif 解码库与 Worker 消息入口；主线程兜底也复用这份源码。*/
import source from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic-worker.js?raw";

export default source;
