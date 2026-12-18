/*HEIC 解码源码入口：约 1.3MB，只在首次导入 HEIC 时按需加载，不做预热。
  Worker 与主线程兜底共用这一份源码，避免重复打包。*/
import source from "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic.js?raw";

export default source;
