package com.shearphoto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * ShearPhoto 截图接口 Java 版。
 *
 * 上传校验与保存顺序：数量 -> 大小 -> 真实格式 -> 宽高 -> 比例 -> 原样保存。
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class ShearPhotoApplication {

	public static void main(String[] args) {
		SpringApplication.run(ShearPhotoApplication.class, args);
	}
}
