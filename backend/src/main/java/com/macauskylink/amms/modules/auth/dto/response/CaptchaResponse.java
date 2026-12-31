package com.macauskylink.amms.modules.auth.dto.response;

/**
 * 滑块验证码：背景图与拼图块均为 data URL；y 为缺口在背景图中的纵向偏移（像素）。
 */
public record CaptchaResponse(String captchaId, String bg, String slider, int y) {
}
