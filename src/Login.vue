<template>
  <!-- 模板部分保持不变 -->
  <div class="login-page">
    <div class="login-card">
      <h2 class="login-title">欢迎登录学习中心</h2>
      
      <!-- 登录表单 -->
      <form class="login-form" @submit.prevent="handleLogin">
        <!-- 邮箱输入 -->
        <div class="form-group">
          <label for="email" class="form-label">邮箱</label>
          <input 
            type="email" 
            id="email" 
            class="form-input" 
            placeholder="请输入邮箱"
            v-model.trim="email"
            :disabled="loginLoading"
            required
          >
        </div>
        
        <!-- 密码输入 -->
        <div class="form-group">
          <label for="password" class="form-label">密码</label>
          <input 
            type="password" 
            id="password" 
            class="form-input" 
            placeholder="请输入密码"
            v-model.trim="password"
            :disabled="loginLoading"
            required
          >
        </div>
        
        <!-- 验证码输入及图片 -->
        <div class="form-group captcha-group">
          <label for="captcha" class="form-label">验证码</label>
          <div class="captcha-container">
            <input 
              type="text" 
              id="captcha" 
              class="form-input captcha-input" 
              placeholder="请输入验证码"
              v-model.trim="verifyCode"
              :disabled="loginLoading || captchaLoading"
              required
              maxlength="5"
            >
            <!-- 验证码图片（130x48） -->
            <div 
              class="captcha-image" 
              :style="{ width: '130px', height: '48px' }"
              @click="getVerifyCode"
              :class="{ 'captcha-loading': captchaLoading }"
              title="点击刷新验证码"
            >
              <img 
                v-if="captchaImage" 
                :src="captchaImage" 
                alt="图形验证码"
                style="width:100%;height:100%;object-fit:cover;border-radius:8px;"
              >
              <div v-else class="captcha-placeholder">
                <span v-if="captchaLoading">加载中...</span>
                <span v-else>点击加载</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 错误提示 -->
        <div v-if="errorMsg" class="error-message">{{ errorMsg }}</div>
        
        <!-- 注册提示 -->
        <div class="register-prompt">
          没有账号？<a href="#" class="register-link" @click.prevent="handleGoRegister">点击注册</a>
        </div>
        
        <!-- 按钮组 -->
        <div class="button-group">
          <button 
            type="submit" 
            class="btn login-btn"
            :disabled="loginLoading"
          >
            <span v-if="loginLoading">登录中...</span>
            <span v-else>登录</span>
          </button>
          <button 
            type="button" 
            class="btn cancel-btn" 
            @click="handleCancel"
            :disabled="loginLoading || captchaLoading"
          >
            退出
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
const router = useRouter();
import { rsaEncrypt, getPublicKey } from '@/utils/rsaEncrypt';
import { getUserRoleFromToken } from '@/utils/JwtUtils';
// 响应式数据
const email = ref('');
const password = ref('');
const verifyCode = ref('');
const verifyCodeKey = ref('');
const captchaImage = ref('');
const captchaLoading = ref(false);
const loginLoading = ref(false);
const errorMsg = ref('');
const userRole = ref('');

// 页面加载时获取验证码
onMounted(() => {
  getVerifyCode();
});

/**
 * 获取图形验证码
 * GET /api/login/verify-code
 */
const getVerifyCode = async () => {
  try {
    captchaLoading.value = true;
    errorMsg.value = '';
    
    const response = await axios.get('http://localhost:8080/api/login/verify-code', {
      timeout: 5000,
      withCredentials: true // 新增：携带Cookie保持Session一致
    });
    
    if (response.data && response.data.code === 200) {
      verifyCodeKey.value = response.data.data.key;
      captchaImage.value = response.data.data.image;
      verifyCode.value = '';
    } else {
      errorMsg.value = response.data?.msg || '获取验证码失败，请重试';
    }
  } catch (error) {
    console.error('验证码请求失败:', error);
    errorMsg.value = error.message?.includes('timeout') 
      ? '请求超时，请检查网络' 
      : '获取验证码失败，请稍后重试';
  } finally {
    captchaLoading.value = false;
  }
};

/**
 * 处理登录请求
 * POST /api/login/login
 */
const handleLogin = async () => {
  try {
    // 客户端表单验证
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
      errorMsg.value = '请输入有效的邮箱地址';
      return;
    }
    
    if (password.value.length < 6) {
      errorMsg.value = '密码长度不能少于6位';
      return;
    }
    
    if (!verifyCode.value ) {
      errorMsg.value = '请输入验证码';
      return;
    }
    
    if (!verifyCodeKey.value) {
      errorMsg.value = '验证码已过期，请刷新';
      getVerifyCode();
      return;
    }
    
    loginLoading.value = true;
    errorMsg.value = '';

    await getPublicKey(); // 确保获取公钥
    const encryptedPassword = rsaEncrypt(password.value); // 使用RSA加密密码
    console.log('加密后的密码:', encryptedPassword);

    const loginData = {
      email: email.value,
      password: encryptedPassword, // 发送加密后的密码
      verifyCodeKey: verifyCodeKey.value,
      verifyCode: verifyCode.value
    };
    
    const response = await axios.post('http://localhost:8080/api/login/login', loginData, {
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json'
      },
      withCredentials: true // 新增：携带Cookie保持Session一致
    });
    
    if (response.data && response.data.code === 200) {
      console.log('登录成功:', response.data);
      // 保存JWT令牌和用户信息
      const { token, userId, username, realName } = response.data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('userInfo', JSON.stringify({
        userId,
        username,
        realName
      }));
      
      // 设置axios默认请求头
      axios.defaults.headers.common['Satoken'] = `Bearer ${token}`;
      
      userRole.value = getUserRoleFromToken(token);
      console.log('用户角色:', userRole.value);
      // 根据用户角色跳转不同页面
      if (userRole.value === 'admin') {
        router.push('/admin');
      } else {
        router.push('/main');
      }

    } else {
      errorMsg.value = response.data?.msg || '登录失败，请检查输入信息';
      getVerifyCode();
    }
  } catch (error) {
    console.error('登录请求失败:', error);
    
    if (error.response) {
      errorMsg.value = error.response.data?.msg || `登录失败 (${error.response.status})`;
    } else if (error.message?.includes('timeout')) {
      errorMsg.value = '登录请求超时，请稍后重试';
    } else {
      errorMsg.value = '网络异常，无法连接到服务器';
    }
    
    getVerifyCode();
  } finally {
    loginLoading.value = false;
  }
};

/**
 * 处理退出按钮点击
 */
const handleCancel = () => {
  if (confirm('确定要退出登录页面吗？')) {
    // 原生方式返回上一页
    window.history.back();
  }
};

/**
 * 处理注册链接点击
 */
const handleGoRegister = () => {
   router.push('/register');
};
</script>

<style scoped>
/* 样式部分保持不变 */
.login-page {
  width: 100%;
  height: 100vh;
  background-color: #FCF9F2;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  box-sizing: border-box;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background-color: #FFFFFF;
  border-radius: 16px;
  padding: 30px;
  box-shadow: 4px 4px 16px rgba(0, 0, 0, 0.1);
  border: 1px solid #E0D2B5;
}

.login-title {
  color: #5D4037;
  text-align: center;
  margin-bottom: 25px;
  font-size: 22px;
  font-weight: 600;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  color: #6D4C41;
  font-size: 14px;
  font-weight: 500;
}

.form-input {
  padding: 12px 15px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #F8F1E0;
  color: #5D4037;
  font-size: 16px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: #D4B987;
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.08);
  background-color: #FFFFFF;
}

.form-input:disabled {
  background-color: #F0E8D8;
  color: #A1887F;
  cursor: not-allowed;
}

.captcha-group {
  gap: 10px;
}

.captcha-container {
  display: flex;
  gap: 10px;
}

.captcha-input {
  flex-grow: 1;
}

.captcha-image {
  background-color: #F5E8C7;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #6D4C41;
  font-size: 14px;
  user-select: none;
  box-shadow: 2px 2px 6px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.3s ease;
}

.captcha-image:hover {
  background-color: #E6D2A9;
  box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.1);
}

.captcha-loading {
  background-color: #F0E8D8;
  cursor: not-allowed;
}

.captcha-placeholder {
  text-align: center;
  line-height: 1;
  padding: 0 5px;
}

.error-message {
  color: #D32F2F;
  font-size: 13px;
  text-align: center;
  padding: 5px 0;
  min-height: 20px;
}

.register-prompt {
  text-align: center;
  color: #8D6E63;
  font-size: 14px;
  margin-top: 5px;
}

.register-link {
  color: #C89A6A;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s ease;
}

.register-link:hover {
  color: #B38557;
  text-decoration: underline;
}

.button-group {
  display: flex;
  gap: 15px;
  margin-top: 10px;
}

.btn {
  flex: 1;
  padding: 12px;
  border-radius: 8px;
  border: none;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.08);
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none !important;
  box-shadow: none !important;
}

.login-btn {
  background-color: #D4B987;
  color: #5D4037;
}

.login-btn:hover:not(:disabled) {
  background-color: #C8A776;
  box-shadow: 3px 3px 10px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.cancel-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

.cancel-btn:hover:not(:disabled) {
  background-color: #E6D2A9;
  box-shadow: 3px 3px 10px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}
</style>
    