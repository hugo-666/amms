package com.macauskylink.amms.modules.auth.service;

import com.macauskylink.amms.modules.auth.dto.response.CaptchaResponse;

/**
 * 一次验证码签发结果：response 返回给前端，targetX 等为服务端答案（仅内部与测试使用，不序列化给前端）。
 */
public record CaptchaChallenge(CaptchaResponse response, int targetX, int width, int pieceSize) {
}
