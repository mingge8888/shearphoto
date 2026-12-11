package com.shearphoto.exception;

/**
 * 业务校验失败；Controller 捕获后按约定格式返回 {"erro":"..."}，HTTP 200。
 */
public class ShearPhotoException extends RuntimeException {

	public ShearPhotoException(String message) {
		super(message);
	}
}
