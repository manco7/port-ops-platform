<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()
const loading = ref(false)

const form = reactive({
  username: 'admin',
  password: '123456',
})

function handleLogin() {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  setTimeout(() => {
    sessionStorage.setItem('token', 'demo_token')
    sessionStorage.setItem('user', form.username)
    loading.value = false
    router.push('/')
  }, 800)
}
</script>

<template>
  <div class="login-page">
    <div class="login-bg">
      <div class="wave wave1" />
      <div class="wave wave2" />
      <div class="wave wave3" />
    </div>

    <div class="login-container">
      <div class="login-header">
        <div class="logo">⚓</div>
        <h1>港区智能运营协同平台</h1>
        <p>Port Intelligent Operations Collaboration Platform</p>
      </div>

      <el-form class="login-form" @submit.prevent="handleLogin">
        <el-form-item>
          <el-input
            v-model="form.username"
            placeholder="用户名"
            size="large"
            prefix-icon="User"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="form.password"
            placeholder="密码"
            size="large"
            type="password"
            prefix-icon="Lock"
            show-password
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            style="width: 100%"
            :loading="loading"
            @click="handleLogin"
          >
            登 录
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-hints">
        <span>演示账号：admin / 123456</span>
      </div>
    </div>

    <div class="login-footer">© 2026 港区智能运营协同平台 · 私有化部署版</div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #0ea5e9 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
}

.login-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.wave {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  border-radius: 50% 50% 0 0 / 20px 20px 0 0;
  opacity: 0.18;
}

.wave1 {
  height: 180px;
  background: #0ea5e9;
  animation: wave 6s linear infinite;
}

.wave2 {
  height: 140px;
  background: #3b82f6;
  animation: wave 8s linear infinite reverse;
}

.wave3 {
  height: 100px;
  background: #6366f1;
  animation: wave 10s linear infinite;
}

@keyframes wave {
  0% { transform: translateX(0) scaleY(1); }
  50% { transform: translateX(-3%) scaleY(0.9); }
  100% { transform: translateX(0) scaleY(1); }
}

.login-container {
  position: relative;
  z-index: 10;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 16px;
  padding: 48px 40px 36px;
  width: 420px;
  box-shadow: 0 8px 40px rgba(3, 105, 161, 0.25);
}

.login-header {
  text-align: center;
  margin-bottom: 36px;
}

.logo {
  font-size: 52px;
  line-height: 1;
  margin-bottom: 16px;
  filter: drop-shadow(0 0 20px rgba(14, 165, 233, 0.6));
}

.login-header h1 {
  font-size: 22px;
  font-weight: 700;
  color: #e0f2fe;
  margin-bottom: 6px;
  letter-spacing: 1px;
}

.login-header p {
  font-size: 12px;
  color: rgba(240, 249, 255, 0.75);
  letter-spacing: 0.5px;
}

.login-form :deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: none;
}

.login-form :deep(.el-input__inner) {
  color: #e0f2fe;
}

.login-form :deep(.el-input__inner::placeholder) {
  color: rgba(224, 242, 254, 0.4);
}

.login-form :deep(.el-input__prefix-icon) {
  color: rgba(224, 242, 254, 0.5);
}

.login-form :deep(.el-button--primary) {
  background: linear-gradient(135deg, #0284c7, #0ea5e9);
  border: none;
  font-size: 15px;
  letter-spacing: 4px;
  height: 48px;
  border-radius: 8px;
  font-weight: 600;
}

.login-hints {
  text-align: center;
  font-size: 12px;
  color: rgba(240, 249, 255, 0.55);
  margin-top: 4px;
}

.login-footer {
  position: absolute;
  bottom: 20px;
  font-size: 12px;
  color: rgba(240, 249, 255, 0.45);
  z-index: 10;
}
</style>
