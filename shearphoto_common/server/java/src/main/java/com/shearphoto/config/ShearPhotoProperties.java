package com.shearphoto.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * application.yml 中 shearphoto.* 的绑定类。
 * 正常部署只改 src/main/resources/application.yml；
 * 这里的默认值只是缺省兜底，不是配置入口。
 */
@ConfigurationProperties(prefix = "shearphoto")
public class ShearPhotoProperties {

	private String saveDir = "./uploads/";
	private String saveUrl = "/uploads/";
	private String proportional = "1,0.75";
	private String proportionalTolerance = "auto";
	private String imageTypes = "jpg,png,gif";
	private String upMaxWh = "250";
	private int upMaxCount = 3;
	private int uploadMaxSize = 5;
	private String cors = "";

	public String getSaveDir() {
		return saveDir;
	}

	public void setSaveDir(String saveDir) {
		this.saveDir = saveDir;
	}

	public String getSaveUrl() {
		return saveUrl;
	}

	public void setSaveUrl(String saveUrl) {
		this.saveUrl = saveUrl;
	}

	public String getProportional() {
		return proportional;
	}

	public void setProportional(String proportional) {
		this.proportional = proportional;
	}

	public String getProportionalTolerance() {
		return proportionalTolerance;
	}

	public void setProportionalTolerance(String proportionalTolerance) {
		this.proportionalTolerance = proportionalTolerance;
	}

	public String getImageTypes() {
		return imageTypes;
	}

	public void setImageTypes(String imageTypes) {
		this.imageTypes = imageTypes;
	}

	public String getUpMaxWh() {
		return upMaxWh;
	}

	public void setUpMaxWh(String upMaxWh) {
		this.upMaxWh = upMaxWh;
	}

	public int getUpMaxCount() {
		return upMaxCount;
	}

	public void setUpMaxCount(int upMaxCount) {
		this.upMaxCount = upMaxCount;
	}

	public int getUploadMaxSize() {
		return uploadMaxSize;
	}

	public void setUploadMaxSize(int uploadMaxSize) {
		this.uploadMaxSize = uploadMaxSize;
	}

	public String getCors() {
		return cors;
	}

	public void setCors(String cors) {
		this.cors = cors;
	}
}
