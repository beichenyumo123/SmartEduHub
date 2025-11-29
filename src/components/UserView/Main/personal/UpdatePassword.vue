<template>
  <div class="update-password-card">
    <h3 class="card-title">重置密码</h3>
    
    <div class="form-group">
      <label for="newPassword" class="form-label">新密码</label>
      <input 
        type="password" 
        id="newPassword" 
        class="form-input" 
        v-model="newPassword"
        placeholder="请输入新密码"
        :disabled="isProcessing"
      >
    </div>
    
    <div class="form-group">
      <label for="confirmPassword" class="form-label">确认密码</label>
      <input 
        type="password" 
        id="confirmPassword" 
        class="form-input" 
        v-model="confirmPassword"
        placeholder="请再次输入新密码"
        :disabled="isProcessing"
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
          v-model="verifyCode"
          placeholder="请输入验证码"
          :disabled="isProcessing || captchaLoading"
          maxlength="5"
        >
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
    
    <div class="button-group">
      <button 
        class="btn save-btn" 
        @click="handleSavePassword"
        :disabled="isProcessing"
      >
        <span v-if="!isProcessing">保存</span>
        <span v-if="isProcessing">处理中...</span>
      </button>
      <button 
        class="btn cancel-btn" 
        @click="$emit('switch-to-information')"
        :disabled="isProcessing"
      >
        取消
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';
import { rsaEncrypt, getPublicKey } from '@/utils/rsaEncrypt';

const userData = getUserInfo();
const userId = userData.userId;

// 状态管理
const newPassword = ref('');
const confirmPassword = ref('');
const verifyCode = ref('');
const verifyCodeKey = ref('');
const captchaImage = ref('');
const captchaLoading = ref(false);
const isProcessing = ref(false);
const errorMsg = ref('');

// 获取图形验证码
const getVerifyCode = async () => {
  try {
    captchaLoading.value = true;
    errorMsg.value = '';
    
    const response = await axios.get('http://localhost:8080/api/login/verify-code', {
      timeout: 5000,
      withCredentials: true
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

// 保存新密码
const handleSavePassword = async () => {
  try {
    // 表单验证
    if (newPassword.value.length < 6) {
      errorMsg.value = '密码长度不能少于6位';
      return;
    }
    
    if (newPassword.value !== confirmPassword.value) {
      errorMsg.value = '两次输入的密码不一致';
      return;
    }
    
    if (!verifyCode.value) {
      errorMsg.value = '请输入验证码';
      return;
    }
    
    if (!verifyCodeKey.value) {
      errorMsg.value = '验证码已过期，请刷新';
      getVerifyCode();
      return;
    }
    
    isProcessing.value = true;
    errorMsg.value = '';
    
    // 获取公钥并加密密码
    await getPublicKey();
    const encryptedPassword = rsaEncrypt(newPassword.value);
    
    const token = localStorage.getItem('token');
    const response = await axios.put('http://localhost:8080/api/personal-center/updatePassword', {
      userId: userId,
      password: encryptedPassword,
      verifyCodeKey: verifyCodeKey.value,
      verifyCode: verifyCode.value
    }, {
      headers: { 
        'Satoken': `Bearer ${token}`,   
        'Content-Type': 'application/json'
      },
      withCredentials: true
    });
    
    if (response.data.code === 200) {
      alert('密码修改成功，请重新登录');
      // 清除本地存储并跳转到登录页
      localStorage.removeItem('token');
      localStorage.removeItem('userInfo');
      window.location.href = '/login';
    } else {
      errorMsg.value = response.data?.msg || '密码修改失败';
      getVerifyCode();
    }
  } catch (error) {
    console.error('修改密码失败:', error);
    errorMsg.value = '修改密码失败，请稍后重试';
    getVerifyCode();
  } finally {
    isProcessing.value = false;
  }
};

// 页面加载时获取验证码
onMounted(() => {
  getVerifyCode();
});
</script>

<style scoped>
.update-password-card {
  max-width: 500px;
  margin: 0 auto;
  padding: 24px;
  background-color: #FFFFFF;
  border-radius: 16px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

.card-title {
  margin: 0 0 20px 0;
  font-size: 18px;
  color: #5D4037;
  text-align: center;
}

.form-group {
  margin-bottom: 20px;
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
  margin-bottom: 10px;
}

.button-group {
  display: flex;
  gap: 15px;
  margin-top: 15px;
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
  transform: none;
  box-shadow: none;
}

.btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 3px 3px 10px rgba(0, 0, 0, 0.12);
}

.save-btn {
  background-color: #D4B987;
  color: #5D4037;
}

.cancel-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}
</style>