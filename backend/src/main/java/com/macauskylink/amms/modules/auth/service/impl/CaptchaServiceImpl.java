package com.macauskylink.amms.modules.auth.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.auth.dto.response.CaptchaResponse;
import com.macauskylink.amms.modules.auth.service.CaptchaChallenge;
import com.macauskylink.amms.modules.auth.service.CaptchaService;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import javax.imageio.ImageIO;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * 滑块拼图验证码：服务端生成 345x212 背景图与 56x56 拼图块（data URL），
 * 缺口坐标存入 Redis（TTL 2 分钟，校验时 get-and-delete 保证一次性）。
 */
@Service
public class CaptchaServiceImpl implements CaptchaService {

    private static final String KEY_PREFIX = "amms:auth:captcha:";
    private static final Duration TTL = Duration.ofMinutes(2);
    private static final int WIDTH = 345;
    private static final int HEIGHT = 212;
    private static final int PIECE_SIZE = 56;
    private static final int MIN_TARGET_X = 80;
    private static final int MARGIN_X = 16;
    private static final int MARGIN_Y = 20;
    /** 允许的落点误差（背景图像素） */
    private static final int TOLERANCE_PX = 7;
    /** 拖动总时长下限（毫秒），过滤瞬移式提交 */
    private static final long MIN_MOVE_MS = 120;
    private static final int MAX_TRACE_POINTS = 500;

    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;

    public CaptchaServiceImpl(StringRedisTemplate redis, ObjectMapper objectMapper) {
        this.redis = redis;
        this.objectMapper = objectMapper;
    }

    @Override
    public CaptchaChallenge issue() {
        ThreadLocalRandom random = ThreadLocalRandom.current();
        int targetX = random.nextInt(MIN_TARGET_X, WIDTH - PIECE_SIZE - MARGIN_X + 1);
        int targetY = random.nextInt(MARGIN_Y, HEIGHT - PIECE_SIZE - MARGIN_Y + 1);

        BufferedImage background = drawBackground(random);
        BufferedImage piece = cutPiece(background, targetX, targetY);
        drawHole(background, targetX, targetY);

        String captchaId = UUID.randomUUID().toString().replace("-", "");
        String answer = targetX + ":" + targetY + ":" + WIDTH + ":" + PIECE_SIZE;
        redis.opsForValue().set(KEY_PREFIX + captchaId, answer, TTL);

        String bg = toDataUrl(background);
        String slider = toDataUrl(piece);
        CaptchaResponse response = new CaptchaResponse(captchaId, bg, slider, targetY);
        return new CaptchaChallenge(response, targetX, WIDTH, PIECE_SIZE);
    }

    @Override
    public void verify(String captchaId, String captchaToken) {
        if (captchaId == null || captchaId.isBlank() || captchaId.length() > 64
                || captchaToken == null || captchaToken.isBlank()) {
            throw invalid();
        }
        // 先删除再校验：无论成功失败都只能用一次，防止重放与暴力尝试
        String stored = redis.opsForValue().getAndDelete(KEY_PREFIX + captchaId);
        if (stored == null) {
            throw invalid();
        }
        String[] parts = stored.split(":");
        if (parts.length != 4) {
            throw invalid();
        }
        int targetX;
        int width;
        try {
            targetX = Integer.parseInt(parts[0]);
            width = Integer.parseInt(parts[2]);
        } catch (NumberFormatException ex) {
            throw invalid();
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(captchaToken);
        } catch (JsonProcessingException ex) {
            throw invalid();
        }
        JsonNode track = root.path("track");
        if (!track.isArray() || track.size() < 2 || track.size() > MAX_TRACE_POINTS) {
            throw invalid();
        }
        int trackWidth = root.path("trackWidth").asInt(width);
        if (trackWidth <= 0) {
            trackWidth = width;
        }

        int firstX = -1;
        int lastX = -1;
        long lastT = -1;
        long previousT = -1;
        for (int i = 0; i < track.size(); i++) {
            JsonNode point = track.get(i);
            if (!point.path("x").isNumber() || !point.path("t").isNumber()) {
                throw invalid();
            }
            int x = point.get("x").asInt();
            long t = point.get("t").asLong();
            if (x < 0 || t < 0 || t < previousT) {
                throw invalid();
            }
            if (i == 0) {
                firstX = x;
            }
            previousT = t;
            lastX = x;
            lastT = t;
        }
        if (firstX > 5 || lastT < MIN_MOVE_MS) {
            throw invalid();
        }
        // 前端轨迹 x 以轨道像素计；换算回背景图坐标后与缺口比较
        double mappedX = lastX * (double) width / trackWidth;
        if (Math.abs(mappedX - targetX) > TOLERANCE_PX) {
            throw invalid();
        }
    }

    private BusinessException invalid() {
        return new BusinessException(AuthErrorCodes.CAPTCHA_INVALID, "Captcha verification failed");
    }

    private BufferedImage drawBackground(ThreadLocalRandom random) {
        BufferedImage image = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        Color top = Color.getHSBColor(random.nextFloat(), 0.55f, 0.78f);
        Color bottom = Color.getHSBColor(random.nextFloat(), 0.62f, 0.42f);
        g.setPaint(new GradientPaint(0, 0, top, WIDTH, HEIGHT, bottom));
        g.fillRect(0, 0, WIDTH, HEIGHT);

        for (int i = 0; i < 9; i++) {
            int diameter = random.nextInt(36, 120);
            int x = random.nextInt(-24, WIDTH);
            int y = random.nextInt(-24, HEIGHT);
            g.setColor(new Color(255, 255, 255, random.nextInt(16, 58)));
            g.fillOval(x, y, diameter, diameter);
        }
        for (int i = 0; i < 5; i++) {
            int bandWidth = random.nextInt(60, 180);
            int bandHeight = random.nextInt(8, 22);
            int x = random.nextInt(-30, WIDTH);
            int y = random.nextInt(0, HEIGHT);
            g.setColor(new Color(0, 0, 0, random.nextInt(14, 40)));
            g.fillRoundRect(x, y, bandWidth, bandHeight, bandHeight, bandHeight);
        }
        g.dispose();
        return image;
    }

    private BufferedImage cutPiece(BufferedImage background, int targetX, int targetY) {
        BufferedImage piece = new BufferedImage(PIECE_SIZE, PIECE_SIZE, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = piece.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        RoundRectangle2D shape = new RoundRectangle2D.Float(1, 1, PIECE_SIZE - 2, PIECE_SIZE - 2, 14, 14);
        g.setClip(shape);
        g.drawImage(
                background, 0, 0, PIECE_SIZE, PIECE_SIZE,
                targetX, targetY, targetX + PIECE_SIZE, targetY + PIECE_SIZE, null);
        g.setClip(null);
        g.setColor(new Color(255, 255, 255, 46));
        g.fill(shape);
        g.setColor(new Color(255, 255, 255, 235));
        g.setStroke(new BasicStroke(2f));
        g.draw(shape);
        g.dispose();
        return piece;
    }

    private void drawHole(BufferedImage background, int targetX, int targetY) {
        Graphics2D g = background.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        RoundRectangle2D hole = new RoundRectangle2D.Float(targetX, targetY, PIECE_SIZE, PIECE_SIZE, 14, 14);
        g.setColor(new Color(0, 0, 0, 115));
        g.fill(hole);
        g.setColor(new Color(255, 255, 255, 200));
        g.setStroke(new BasicStroke(2f));
        g.draw(hole);
        g.dispose();
    }

    private String toDataUrl(BufferedImage image) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(image, "png", out);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(out.toByteArray());
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to encode captcha image", ex);
        }
    }
}
