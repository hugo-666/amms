<template>
  <div
    class="login-page"
    :class="`is-${prefs.loginLayout}`"
    :style="{
      '--amms-primary': loginPrimary,
      '--amms-primary-hover': loginPrimaryHover,
      '--el-color-primary': loginPrimary,
      '--el-color-primary-light-3': loginPrimaryHover,
      '--el-color-primary-dark-2': loginPrimaryHover,
    }"
  >
    <!-- Brand logo (left / centered layouts) -->
    <div v-if="prefs.loginLayout !== 'right'" class="login-floating-logo">
      <img class="brand-icon" :src="brandLogo" alt="" />
      <span class="brand-text">{{ t('app.name') }}</span>
    </div>

    <!-- Brand / illustration panel -->
    <div class="login-brand">
      <div v-if="prefs.loginLayout === 'right'" class="login-brand-logo">
        <img class="brand-icon" :src="brandLogo" alt="" />
        <span class="brand-text">{{ t('app.name') }}</span>
      </div>

      <div class="login-brand-content">
        <!-- Aircraft maintenance illustration -->
        <div class="illustration">
          <img
            class="illustration-img"
            :src="loginIllustration"
            :alt="t('login.brandTitle')"
          />
        </div>

        <h1 class="login-brand-title">{{ t('login.brandTitle') }}</h1>
        <p class="login-brand-subtitle">{{ t('login.brandSubtitle') }}</p>
      </div>
    </div>

    <!-- Form panel -->
    <div class="login-form-panel">
      <!-- Floating toolbar: colour theme, form alignment, language, dark mode -->
      <div class="login-toolbar">
        <div class="palette-group" @mouseenter="openPalette" @mouseleave="scheduleClosePalette">
          <Transition name="palette">
            <div v-if="paletteOpen" class="login-palette">
              <button
                v-for="swatch in LOGIN_SWATCHES"
                :key="swatch"
                type="button"
                class="palette-swatch"
                :class="{ active: isSameColor(prefs.loginPrimary, swatch) }"
                :style="{ background: swatch, '--swatch-color': swatch }"
                :aria-label="swatch"
                @click="setPrimary(swatch)"
              >
                <Check v-if="isSameColor(prefs.loginPrimary, swatch)" />
              </button>
              <el-tooltip :content="t('login.customColor')" placement="bottom">
                <label class="palette-custom" :style="{ color: prefs.loginPrimary }">
                  <Palette />
                  <input
                    type="color"
                    class="palette-color-input"
                    :value="prefs.loginPrimary"
                    :aria-label="t('login.customColor')"
                    @input="setPrimary(($event.target as HTMLInputElement).value)"
                  />
                </label>
              </el-tooltip>
            </div>
          </Transition>

          <el-tooltip :content="t('login.colorTheme')" placement="bottom">
            <button
              type="button"
              class="tool-btn"
              :class="{ active: paletteOpen }"
              :aria-label="t('login.colorTheme')"
              @click="openPalette"
            >
              <Palette />
            </button>
          </el-tooltip>
        </div>

        <el-dropdown trigger="click" popper-class="login-dropdown-popper" @command="setLayout">
          <button type="button" class="tool-btn" :aria-label="t('login.formPosition')">
            <PanelLeft v-if="prefs.loginLayout === 'left'" />
            <SquareDashed v-else-if="prefs.loginLayout === 'center'" />
            <PanelRight v-else />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="option in LAYOUT_OPTIONS"
                :key="option.value"
                :command="option.value"
                :class="{ 'is-active-item': prefs.loginLayout === option.value }"
              >
                <span class="dropdown-item">
                  <PanelLeft v-if="option.value === 'left'" />
                  <SquareDashed v-else-if="option.value === 'center'" />
                  <PanelRight v-else />
                  {{ t(option.label) }}
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-dropdown trigger="click" popper-class="amms-locale-popper" @command="selectLocale">
          <button type="button" class="tool-btn" :aria-label="t('login.switchLocale')">
            <Globe />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="locale in SUPPORTED_LOCALES"
                :key="locale.value"
                :command="locale.value"
                :class="{ 'is-active-item': prefs.locale === locale.value }"
              >
                <span class="dropdown-item">
                  <span class="locale-dot" :class="{ active: prefs.locale === locale.value }">
                    <Check v-if="prefs.locale === locale.value" />
                  </span>
                  {{ locale.nativeLabel }}
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-tooltip
          :content="prefsStore.isDark ? t('app.themeToLight') : t('app.themeToDark')"
          placement="bottom"
        >
          <button
            type="button"
            class="tool-btn"
            :aria-label="prefsStore.isDark ? t('app.themeToLight') : t('app.themeToDark')"
            @click="toggleTheme"
          >
            <Sun v-if="prefsStore.isDark" />
            <Moon v-else />
          </button>
        </el-tooltip>
      </div>

      <div class="login-form-wrapper">
        <h2 class="login-title">{{ t('login.welcome') }} <span class="wave">👋</span></h2>
        <p class="login-subtitle">{{ t('login.welcomeSubtitle') }}</p>

        <el-form class="login-form" :model="form" @keyup.enter="handleLogin">
          <el-form-item>
            <el-select
              v-model="form.tenant"
              class="login-select"
              popper-class="login-select-popper"
              :suffix-icon="ChevronDown"
            >
              <el-option
                v-for="tenant in LOGIN_TENANTS"
                :key="tenant.value"
                :label="t(tenant.name)"
                :value="tenant.value"
              />
            </el-select>
          </el-form-item>

          <el-form-item>
            <el-input v-model="form.username" :placeholder="t('login.username')" size="large" class="login-input" />
          </el-form-item>

          <el-form-item>
            <el-input
              v-model="form.password"
              :type="showPwd ? 'text' : 'password'"
              :placeholder="t('login.password')"
              size="large"
              class="login-input"
            >
              <template #suffix>
                <el-icon class="pwd-eye" @click="showPwd = !showPwd">
                  <Eye v-if="showPwd" />
                  <EyeOff v-else />
                </el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- Puzzle captcha: GET /auth/captcha -->
          <div class="slider-captcha">
            <div class="captcha-stage" :class="{ 'is-empty': !captcha }" :style="stageStyle">
              <template v-if="captcha">
                <img class="captcha-bg" :src="captcha.bg" alt="" draggable="false" @load="onBgLoad" />
                <img
                  class="captcha-piece"
                  :src="captcha.slider"
                  alt=""
                  draggable="false"
                  :style="pieceStyle"
                  @load="onPieceLoad"
                />
              </template>
              <button
                v-else
                type="button"
                class="captcha-retry"
                :disabled="captchaLoading"
                @click="loadCaptcha"
              >
                <el-icon v-if="captchaLoading" class="captcha-spin"><LoaderCircle /></el-icon>
                <span v-else>{{ t('login.captchaFailed') }}</span>
              </button>
            </div>

            <div ref="trackRef" class="slider-track" :class="{ success: sliderReady, disabled: !captcha }">
              <div class="slider-fill" :style="{ width: `${sliderX}px` }" />
              <div class="slider-tip">
                <span v-if="!sliderReady" class="slider-text">{{ t('login.slideHint') }}</span>
                <span v-else class="slider-text-success">{{ t('login.slideReady') }}</span>
              </div>
              <div
                class="slider-thumb"
                :class="{ success: sliderReady, dragging }"
                :style="{ left: `${sliderX}px` }"
                @mousedown="startDrag"
                @touchstart.prevent="startDrag"
              >
                <el-icon v-if="!sliderReady"><ChevronsRight /></el-icon>
                <el-icon v-else><Check /></el-icon>
              </div>
            </div>
          </div>

          <div class="login-options">
            <el-checkbox v-model="form.remember">{{ t('login.remember') }}</el-checkbox>
            <a class="forgot-link" @click="showPlaceholder('login.forgot')">{{ t('login.forgot') }}</a>
          </div>

          <el-button
            type="primary"
            size="large"
            class="login-btn"
            :loading="loading"
            @click="handleLogin"
          >
            {{ t('login.submit') }}
          </el-button>

          <div class="register-row">
            <span>{{ t('login.noAccount') }}</span>
            <a @click="showPlaceholder('login.createAccount')">{{ t('login.createAccount') }}</a>
          </div>
        </el-form>
      </div>

      <div class="login-footer">{{ t('login.copyright') }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  Check,
  ChevronDown,
  ChevronsRight,
  Eye,
  EyeOff,
  Globe,
  LoaderCircle,
  Moon,
  Palette,
  PanelLeft,
  PanelRight,
  SquareDashed,
  Sun,
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/user'
import { usePreferencesStore } from '@/stores/preferences'
import { SUPPORTED_LOCALES, type LocaleKey } from '@/locales'
import { authService } from '@/services/auth'
import { isSafeRedirect } from '@/utils/redirect'
import type { CaptchaResponse } from '@/types/auth'
import { shadeHex, type LoginLayout } from '@/config/preferences'
import loginIllustration from '@/assets/login-illustration.webp'
import brandLogo from '@/assets/ac-logo.png'

const LOGIN_SWATCHES = ['#3b82f6', '#7c3aed', '#ec4899', '#f59e0b', '#6366f1', '#10b981', '#374151']
const LOGIN_TENANTS = [
  { value: 'macau-skylink', name: 'login.tenants.macauSkylink' },
]
const LAYOUT_OPTIONS: { value: LoginLayout; label: string }[] = [
  { value: 'left', label: 'login.layoutLeft' },
  { value: 'center', label: 'login.layoutCenter' },
  { value: 'right', label: 'login.layoutRight' },
]
const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const userStore = useUserStore()
const prefsStore = usePreferencesStore()
const prefs = prefsStore.prefs
const paletteOpen = ref(false)

const loginPrimary = computed(() => prefs.loginPrimary)
const loginPrimaryHover = computed(() =>
  shadeHex(prefs.loginPrimary, prefsStore.isDark ? 0.22 : -0.12)
)

const isSameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

// Palette expands on hover and collapses after a colour is chosen
let paletteCloseTimer: ReturnType<typeof setTimeout> | null = null
const clearPaletteTimer = () => {
  if (paletteCloseTimer) {
    clearTimeout(paletteCloseTimer)
    paletteCloseTimer = null
  }
}
const openPalette = () => {
  clearPaletteTimer()
  paletteOpen.value = true
}
const scheduleClosePalette = () => {
  clearPaletteTimer()
  paletteCloseTimer = setTimeout(() => {
    paletteOpen.value = false
    paletteCloseTimer = null
  }, 120)
}
const setPrimary = (color: string) => {
  prefsStore.setLoginPrimary(color)
  clearPaletteTimer()
  paletteOpen.value = false
}
const setLayout = (layout: LoginLayout) => prefsStore.setLoginLayout(layout)
const selectLocale = (locale: LocaleKey) => prefsStore.setLocale(locale)
const toggleTheme = () => prefsStore.toggleTheme()
const showPlaceholder = (key: string) => {
  ElMessage.info(t('app.placeholderAction', { action: t(key) }))
}

const form = reactive({
  tenant: LOGIN_TENANTS[0].value,
  username: '',
  password: '',
  remember: true,
})

const loading = ref(false)
const showPwd = ref(false)

// Puzzle captcha: GET /auth/captcha returns a background with a cut-out and the piece image.
// The hole position stays server-side; the drag trace is sent with the login payload.
type TracePoint = { x: number; t: number }

const DEFAULT_BG = { width: 345, height: 212 }
const DEFAULT_PIECE = 56
const MIN_DRAG = 4

const captcha = ref<CaptchaResponse | null>(null)
const captchaLoading = ref(false)
const sliderReady = ref(false)
const sliderX = ref(0)
const dragging = ref(false)
const trackWidth = ref(0)
const startX = ref(0)
const trackRef = ref<HTMLElement | null>(null)
const bgSize = ref({ width: 0, height: 0 })
const pieceSize = ref({ width: 0, height: 0 })
const trace = ref<TracePoint[]>([])
let dragStartAt = 0
let dragMoved = false

const bgScale = computed(() =>
  bgSize.value.width ? trackWidth.value / bgSize.value.width : 1
)
const stageHeight = computed(() =>
  Math.round((bgSize.value.height || DEFAULT_BG.height) * bgScale.value)
)
const pieceWidth = computed(() =>
  Math.round((pieceSize.value.width || DEFAULT_PIECE) * bgScale.value)
)
const pieceHeight = computed(() =>
  Math.round((pieceSize.value.height || DEFAULT_PIECE) * bgScale.value)
)
const maxDrag = computed(() => Math.max(0, trackWidth.value - pieceWidth.value))

const stageStyle = computed(() => (captcha.value ? { height: `${stageHeight.value}px` } : undefined))
const pieceStyle = computed(() => {
  const top = Math.round((captcha.value?.y ?? 0) * bgScale.value)
  const clampedTop = Math.min(Math.max(0, top), Math.max(0, stageHeight.value - pieceHeight.value))
  return {
    left: `${sliderX.value}px`,
    top: `${clampedTop}px`,
    width: `${pieceWidth.value}px`,
    height: `${pieceHeight.value}px`,
  }
})

const getClientX = (e: MouseEvent | TouchEvent): number =>
  'touches' in e ? (e.touches[0]?.clientX ?? 0) : e.clientX

const removeDragListeners = () => {
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDrag)
}

const resetSlider = () => {
  removeDragListeners()
  dragging.value = false
  sliderReady.value = false
  sliderX.value = 0
  trace.value = []
  dragMoved = false
}

const onBgLoad = (e: Event) => {
  const img = e.target as HTMLImageElement
  bgSize.value = {
    width: img.naturalWidth || DEFAULT_BG.width,
    height: img.naturalHeight || DEFAULT_BG.height,
  }
}

const onPieceLoad = (e: Event) => {
  const img = e.target as HTMLImageElement
  pieceSize.value = {
    width: img.naturalWidth || DEFAULT_PIECE,
    height: img.naturalHeight || DEFAULT_PIECE,
  }
}

const loadCaptcha = async () => {
  captchaLoading.value = true
  resetSlider()
  bgSize.value = { width: 0, height: 0 }
  pieceSize.value = { width: 0, height: 0 }
  try {
    captcha.value = await authService.captcha()
  } catch {
    captcha.value = null
  } finally {
    captchaLoading.value = false
  }
}

const startDrag = (e: MouseEvent | TouchEvent) => {
  if (!captcha.value || sliderReady.value) return
  dragging.value = true
  startX.value = getClientX(e) - sliderX.value
  dragStartAt = Date.now()
  dragMoved = false
  trace.value = [{ x: Math.round(sliderX.value), t: 0 }]
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', onDrag, { passive: false })
  document.addEventListener('touchend', stopDrag)
}

const onDrag = (e: MouseEvent | TouchEvent) => {
  if (!dragging.value) return
  if ('touches' in e) e.preventDefault()
  let nx = getClientX(e) - startX.value
  if (nx < 0) nx = 0
  if (nx > maxDrag.value) nx = maxDrag.value
  if (nx === sliderX.value) return
  dragMoved = true
  sliderX.value = nx
  trace.value.push({ x: Math.round(nx), t: Date.now() - dragStartAt })
}

const stopDrag = () => {
  if (!dragging.value) return
  dragging.value = false
  removeDragListeners()
  if (dragMoved && sliderX.value > MIN_DRAG) {
    sliderReady.value = true
  } else {
    sliderX.value = 0
    trace.value = []
  }
}

const updateTrackWidth = () => {
  trackWidth.value = trackRef.value?.offsetWidth || 345
  if (sliderX.value > maxDrag.value) sliderX.value = maxDrag.value
}

onMounted(() => {
  updateTrackWidth()
  window.addEventListener('resize', updateTrackWidth)
  void loadCaptcha()
})

onUnmounted(() => {
  clearPaletteTimer()
  removeDragListeners()
  window.removeEventListener('resize', updateTrackWidth)
})

const handleLogin = async () => {
  const username = form.username.trim()
  if (!username || !form.password) {
    ElMessage.warning(t('login.needCredentials'))
    return
  }
  if (!captcha.value || !sliderReady.value) {
    ElMessage.warning(t('login.slideRequired'))
    return
  }
  loading.value = true
  try {
    await userStore.login({
      tenant: form.tenant,
      username,
      password: form.password,
      captchaId: captcha.value.captchaId,
      captchaToken: JSON.stringify({ track: trace.value, trackWidth: trackWidth.value }),
    })
    ElMessage.success(t('login.success'))
    const target = route.query.redirect
    await router.replace(isSafeRedirect(target) ? target : '/')
  } catch (error) {
    ElMessage.error(error instanceof Error && error.message ? error.message : t('login.failed'))
    await loadCaptcha()
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
$brand-gradient: linear-gradient(135deg, #f8fafc 0%, #eef2ff 48%, #ede9fe 100%);
$dark-brand-gradient: linear-gradient(135deg, #14161a 0%, #1b1d26 55%, #201c2b 100%);

.login-page {
  position: relative;
  display: flex;
  width: 100vw;
  height: 100vh;
  min-height: 600px;
  overflow: hidden;
  background: $brand-gradient;
}

.login-brand {
  position: relative;
  flex: 0 0 60%;
  width: 60%;
  display: flex;
  flex-direction: column;
  background: $brand-gradient;
  overflow: hidden;
}

.login-brand-logo,
.login-floating-logo {
  position: absolute;
  top: 24px;
  left: 28px;
  display: flex;
  align-items: center;
  gap: 10px;
  z-index: 3;

  .brand-icon {
    width: 36px;
    height: 36px;
    object-fit: contain;
  }

  .brand-text {
    font-size: 18px;
    font-weight: 600;
    color: #1f2937;
    letter-spacing: 0.3px;
  }
}

.login-brand-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 60px;
}

.illustration {
  width: min(330px, 100%);
  margin-bottom: 20px;

  .illustration-img {
    display: block;
    width: 100%;
    height: auto;
    object-fit: contain;
    filter: drop-shadow(0 14px 26px rgba(37, 99, 235, 0.14));
  }
}

.login-brand-title {
  font-size: 22px;
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 10px;
  letter-spacing: 0.5px;
}

.login-brand-subtitle {
  font-size: 14px;
  color: #6b7280;
  letter-spacing: 0.5px;
}

.login-form-panel {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: var(--el-bg-color, #ffffff);
  padding: 72px 56px 64px;
}

.login-toolbar {
  position: fixed;
  top: 20px;
  right: 24px;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px 6px;
  border-radius: 999px;
  background: #f3f4f6;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);

  .tool-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    font-size: 16px;
    color: #4b5563;
    cursor: pointer;
    transition: color 0.18s, background 0.18s;

    svg {
      width: 16px;
      height: 16px;
    }

    &:hover,
    &.active {
      color: var(--amms-primary);
      background: rgba(148, 163, 184, 0.14);
    }
  }
}

.palette-group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.login-palette {
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: 260px;
  padding: 0 4px 0 2px;
  border-right: 1px solid rgba(148, 163, 184, 0.3);
  overflow: hidden;
  white-space: nowrap;

  .palette-swatch {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: #ffffff;
    cursor: pointer;
    font-size: 12px;
    transition: transform 0.15s;

    svg {
      width: 12px;
      height: 12px;
    }

    &:hover {
      transform: scale(1.12);
    }

    &.active {
      box-shadow: 0 0 0 2px #ffffff, 0 0 0 3.5px var(--swatch-color);
    }
  }

  .palette-custom {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    font-size: 16px;
    cursor: pointer;

    svg {
      width: 16px;
      height: 16px;
    }
  }

  .palette-color-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
}

.palette-enter-active,
.palette-leave-active {
  transition:
    max-width 0.45s cubic-bezier(0.22, 0.61, 0.36, 1),
    padding 0.45s ease,
    opacity 0.32s ease,
    transform 0.45s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.palette-enter-from,
.palette-leave-to {
  max-width: 0;
  padding-left: 0;
  padding-right: 0;
  border-right-width: 0;
  opacity: 0;
  transform: translateX(10px);
}

.dropdown-item {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;

  svg {
    width: 15px;
    height: 15px;
  }
}

.locale-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 12px;

  svg {
    width: 12px;
    height: 12px;
  }
}

.login-form-wrapper {
  width: 100%;
  max-width: 410px;
}

.login-title {
  font-size: 30px;
  font-weight: 700;
  color: #111827;
  margin-bottom: 10px;

  .wave {
    font-size: 26px;
    margin-left: 6px;
  }
}

.login-subtitle {
  font-size: 13px;
  color: #9ca3af;
  margin-bottom: 30px;
}

.login-form {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-input__wrapper) {
    border-radius: var(--amms-radius);
    box-shadow: 0 0 0 1px #e5e7eb inset;
  }

  :deep(.el-input__inner) {
    height: 44px;
    font-size: 14px;
  }
}

.login-select {
  width: 100%;

  :deep(.el-input__wrapper) {
    height: 44px;
  }

  :deep(.el-input__inner) {
    height: 44px;
  }
}

.pwd-eye {
  color: #9ca3af;
  cursor: pointer;

  &:hover {
    color: #6b7280;
  }
}

.slider-captcha {
  margin: 16px 0 18px;
  user-select: none;
}

.captcha-stage {
  position: relative;
  width: 100%;
  border-radius: var(--amms-radius);
  overflow: hidden;
  background: #f3f4f6;
  margin-bottom: 10px;

  &.is-empty {
    height: 84px;
  }
}

.captcha-bg {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
  user-select: none;
}

.captcha-piece {
  position: absolute;
  pointer-events: none;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35));
  will-change: left;
}

.captcha-retry {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 13px;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: var(--amms-primary);
  }

  &:disabled {
    cursor: default;
  }
}

.captcha-spin {
  animation: captcha-spin 0.9s linear infinite;
}

@keyframes captcha-spin {
  to {
    transform: rotate(360deg);
  }
}

.slider-track {
  position: relative;
  height: 42px;
  background: #f3f4f6;
  border-radius: var(--amms-radius);
  border: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  &.disabled {
    opacity: 0.6;

    .slider-thumb {
      cursor: not-allowed;
    }
  }
}

.slider-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: #42d392;
  transition: width 0.25s ease;

  .slider-captcha:has(.dragging) & {
    transition: none;
  }
}

.slider-tip {
  position: relative;
  z-index: 1;
  font-size: 13px;
  color: #9ca3af;

  .slider-text-success {
    color: #ffffff;
  }
}

.slider-thumb {
  position: absolute;
  z-index: 2;
  top: 0;
  bottom: 0;
  left: 0;
  width: 40px;
  background: #ffffff;
  border-radius: var(--amms-radius);
  box-shadow: -2px 0 6px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  cursor: grab;
  transition: left 0.3s cubic-bezier(0.22, 0.61, 0.36, 1);

  :deep(svg) {
    width: 18px;
    height: 18px;
  }

  &:hover {
    color: var(--amms-primary);
  }

  &.dragging {
    cursor: grabbing;
    transition: none;
  }

  &.success {
    border-radius: 0;
    color: #4b5563;
    cursor: default;
    animation: slider-thumb-pop 0.32s ease;
  }
}

@keyframes slider-thumb-pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.06);
  }
  100% {
    transform: scale(1);
  }
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  font-size: 13px;

  :deep(.el-checkbox__label) {
    font-size: 13px;
    color: #4b5563;
  }

  .forgot-link {
    color: var(--amms-primary);
    font-size: 13px;
  }
}

.login-btn {
  --el-button-bg-color: var(--amms-primary);
  --el-button-border-color: var(--amms-primary);
  --el-button-hover-bg-color: var(--amms-primary-hover);
  --el-button-hover-border-color: var(--amms-primary-hover);

  width: 100%;
  height: 44px;
  font-size: 15px;
  font-weight: 500;
  border-radius: var(--amms-radius);
}

.register-row {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: #6b7280;

  a {
    margin-left: 4px;
    color: var(--amms-primary);
  }
}

.login-footer {
  position: absolute;
  bottom: 20px;
  left: 0;
  right: 0;
  font-size: 12px;
  color: #9ca3af;
  text-align: center;
}

// Layout variants
.login-page.is-left {
  .login-form-panel {
    order: -1;
    flex: 0 0 40%;
    width: 40%;
  }

  .login-brand {
    flex: 0 0 60%;
    width: 60%;
  }
}

.login-page.is-right {
  .login-form-panel {
    flex: 0 0 40%;
    width: 40%;
  }
}

.login-page.is-center {
  justify-content: center;
  align-items: center;

  .login-brand {
    display: none;
  }

  .login-form-panel {
    flex: none;
    width: min(460px, calc(100vw - 40px));
    max-height: calc(100vh - 80px);
    overflow-y: auto;
    padding: 48px 40px 52px;
    border-radius: 16px;
    box-shadow: 0 18px 50px rgba(76, 29, 149, 0.08);
  }

  .login-form-wrapper {
    max-width: 100%;
  }

  .login-footer {
    position: static;
    margin-top: 22px;
  }
}

@media (max-width: 920px) {
  .login-page {
    justify-content: center;
    align-items: center;
  }

  .login-brand {
    display: none;
  }

  .login-form-panel,
  .login-page.is-left .login-form-panel,
  .login-page.is-right .login-form-panel {
    flex: none;
    width: min(430px, calc(100vw - 32px));
    max-height: calc(100vh - 64px);
    overflow-y: auto;
    padding: 48px 32px 56px;
    border-radius: 16px;
    box-shadow: 0 14px 40px rgba(76, 29, 149, 0.08);
  }

  .login-footer {
    position: static;
    margin-top: 20px;
  }
}

// Dark mode: align every surface with the Element Plus control palette
html.dark {
  .login-page,
  .login-brand {
    background: $dark-brand-gradient;
  }

  .login-brand-logo .brand-text,
  .login-floating-logo .brand-text,
  .login-brand-title {
    color: var(--el-text-color-primary);
  }

  .login-brand-subtitle {
    color: var(--el-text-color-secondary);
  }

  .illustration-img {
    filter: drop-shadow(0 14px 26px rgba(0, 0, 0, 0.35));
  }

  .login-form-panel {
    background: var(--el-bg-color, #141414);
  }

  .login-toolbar {
    background: #2e3033;

    .tool-btn {
      color: var(--el-text-color-regular);
    }

    .palette-swatch.active {
      box-shadow: 0 0 0 2px #2e3033, 0 0 0 3.5px var(--swatch-color);
    }

    .login-palette {
      border-right-color: #45484d;
    }
  }

  .login-title {
    color: var(--el-text-color-primary);
  }

  .login-subtitle {
    color: var(--el-text-color-placeholder);
  }

  .login-form {
    :deep(.el-input__wrapper) {
      box-shadow: 0 0 0 1px var(--el-border-color) inset;
    }
  }

  .pwd-eye {
    color: var(--el-text-color-placeholder);

    &:hover {
      color: var(--el-text-color-regular);
    }
  }

  .captcha-stage,
  .slider-track {
    background: var(--el-fill-color-light);
  }

  .slider-track {
    border-color: var(--el-border-color-light);
  }

  .slider-tip {
    color: var(--el-text-color-placeholder);

    .slider-text-success {
      color: #ffffff;
    }
  }

  .slider-thumb {
    background: #ffffff;
    color: #4b5563;
  }

  .login-options {
    :deep(.el-checkbox__label) {
      color: var(--el-text-color-regular);
    }
  }

  .register-row,
  .login-footer {
    color: var(--el-text-color-secondary);
  }
}
</style>

<style lang="scss">
// Dropdown menus are teleported to <body>, so active-item styling must stay global
.login-dropdown-popper .el-dropdown-menu__item.is-active-item {
  background: var(--el-fill-color-light);
  color: var(--login-primary, var(--amms-primary));
}
</style>
