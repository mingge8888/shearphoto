package com.shearphoto.model;

import org.springframework.web.multipart.MultipartFile;

/**
 * 上传文件 + 原始序号；序号用于匹配 upMaxWH 数组的第 N 项。
 */
public record IndexedFile(int index, MultipartFile file) {
}
