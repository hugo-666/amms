package com.macauskylink.amms.modules.auth.service;

import com.macauskylink.amms.modules.auth.dto.response.CaptchaResponse;

public interface CaptchaService {

    /** 生成一张新验证码（写入 Redis，一次性消费） */
    CaptchaChallenge issue();

    default CaptchaResponse issueResponse() {
        return issue().response();
    }

    /**
     * 校验拖动轨迹并一次性消费验证码；失败抛 BusinessException(CAPTCHA_INVALID)。
     *
     * @param captchaId    GET /auth/captcha 返回的编号
     * @param captchaToken 轨迹 JSON：{"track":[{"x":0,"t":0},...],"trackWidth":345}
     */
    void verify(String captchaId, String captchaToken);
}
