package com.shearphoto.model;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * 保存成功后的单张返回结构，字段名与前端约定一致。
 */
public record SavedImage(
		@JsonProperty("ImgUrl") String imgUrl,
		@JsonProperty("ImgName") String imgName,
		@JsonProperty("ImgWidth") int imgWidth,
		@JsonProperty("ImgHeight") int imgHeight) {
}
