<template>
  <div class="personal-info-card">
    <div class="form-group">
      <label class="form-label">用户名</label>
      <input 
        type="text" 
        class="form-input" 
        v-model="userInfo.username"
        :disabled="isProcessing"
      >
    </div>
    
    <div class="form-group">
      <label class="form-label">邮箱</label>
      <input 
        type="email" 
        class="form-input" 
        v-model="userInfo.email"
        :disabled="isProcessing"
      >
    </div>
    
    <div class="form-group">
      <label class="form-label">真实姓名</label>
      <input 
        type="text" 
        class="form-input" 
        v-model="userInfo.realName"
        :disabled="isProcessing"
      >
    </div>
    
    <div class="form-group">
      <label class="form-label">身份</label>
      <input 
        type="text" 
        class="form-input" 
        :value="userInfo.role === 'student' ? '学生' : '教师'"
        disabled
      >
    </div>
    
    <div class="link-group">
      <a 
        href="#" 
        class="action-link" 
        @click.prevent="handleApplyForTeacher"
        :class="{ disabled: isProcessing || userInfo.role === 'teacher' }"
      >
        申请成为老师
      </a>
      <a 
        href="#" 
        class="action-link" 
        @click.prevent="$emit('switch-to-password')"
        :class="{ disabled: isProcessing }"
      >
        重置密码
      </a>
    </div>
    
    <div class="button-group">
      <button 
        class="btn save-btn" 
        @click="handleSave"
        :disabled="isProcessing"
      >
        <span v-if="!isProcessing">保存</span>
        <span v-if="isProcessing">保存中...</span>
      </button>
      <button 
        class="btn cancel-btn" 
        @click="handleCancel"
        :disabled="isProcessing"
      >
        取消
      </button>
    </div>
    
    <div class="bottom-actions">
      <button 
        class="btn logout-btn" 
        @click="handleLogout"
        :disabled="isProcessing"
      >
        退出登录
      </button>
      <button 
        class="btn delete-btn" 
        @click="handleDeleteAccount"
        :disabled="isProcessing"
      >
        注销账户
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';
import { useRouter } from 'vue-router';

const router = useRouter();
const userData = getUserInfo();
const userId = userData.userId;

// 状态管理
const userInfo = reactive({
  userId: userId,
  username: '',
  realName: '',
  email: '',
  role: ''
});
const originalInfo = ref({});
const isProcessing = ref(false);
const errorMsg = ref('');

// 获取个人信息
const fetchPersonalInfo = async () => {
  try {
    isProcessing.value = true;
    const token = localStorage.getItem('token');
    const response = await axios.get(`http://localhost:8080/api/personal-center/${userId}`, {
      headers: { 'Satoken': `Bearer ${token}` }
    });
    
    if (response.data.code === 200 && response.data.data) {
      const data = response.data.data;
      userInfo.username = data.username || '';
      userInfo.realName = data.realName || '';
      userInfo.email = data.email || '';
      userInfo.role = data.role || 'student';
      
      // 保存原始信息用于取消操作
      originalInfo.value = { ...userInfo };
    } else {
      errorMsg.value = response.data.msg || '获取个人信息失败';
    }
  } catch (err) {
    console.error('获取个人信息出错:', err);
    errorMsg.value = '获取个人信息失败，请稍后重试';
  } finally {
    isProcessing.value = false;
  }
};

// 保存修改
const handleSave = async () => {
  try {
    if (!userInfo.username.trim()) {
      errorMsg.value = '用户名不能为空';
      return;
    }
    
    if (!userInfo.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userInfo.email)) {
      errorMsg.value = '请输入有效的邮箱地址';
      return;
    }
    
    isProcessing.value = true;
    const token = localStorage.getItem('token');
    const response = await axios.put('http://localhost:8080/api/personal-center/update', {
      userId: userInfo.userId,
      username: userInfo.username,
      realName: userInfo.realName,
      email: userInfo.email
    }, {
      headers: { 'Satoken': `Bearer ${token}` }
    });
    
    if (response.data.code === 200) {
      alert('信息更新成功');
      // 更新本地存储的用户信息
      const localUserInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
      localUserInfo.username = userInfo.username;
      localUserInfo.realName = userInfo.realName;
      localStorage.setItem('userInfo', JSON.stringify(localUserInfo));
      
      originalInfo.value = { ...userInfo };
    } else {
      errorMsg.value = response.data.msg || '更新信息失败';
    }
  } catch (err) {
    console.error('更新个人信息出错:', err);
    errorMsg.value = '更新信息失败，请稍后重试';
  } finally {
    isProcessing.value = false;
  }
};

// 取消修改
const handleCancel = () => {
  // 恢复原始信息
  userInfo.username = originalInfo.value.username || '';
  userInfo.realName = originalInfo.value.realName || '';
  userInfo.email = originalInfo.value.email || '';
};

// 申请成为老师
const handleApplyForTeacher = async () => {
  if (userInfo.role === 'teacher') {
    alert('您已经是教师身份');
    return;
  }
  
  if (!confirm('确定要申请成为老师吗？')) {
    return;
  }
  
  try {
    isProcessing.value = true;
    const token = localStorage.getItem('token');
    const response = await axios.put(`http://localhost:8080/api/personal-center/apply-for-teacher/${userId}`, {}, {
      headers: { 'Satoken': `Bearer ${token}` }
    });
    
    if (response.data.code === 200) {
      alert('申请已提交，请等待审核');
      userInfo.role = 'teacher'; // 临时显示，实际应等待审核后更新
    } else {
      alert(response.data.msg || '申请失败，请稍后重试');
    }
  } catch (err) {
    console.error('申请成为老师出错:', err);
    alert('申请失败，请稍后重试');
  } finally {
    isProcessing.value = false;
  }
};

// 退出登录
const handleLogout = async () => {
  if (!confirm('确定要退出登录吗？')) {
    return;
  }
  
  try {
    isProcessing.value = true;
    const token = localStorage.getItem('token');
    await axios.post('http://localhost:8080/api/personal-center/logout', {}, {
      headers: { 'Satoken': `Bearer ${token}` }
    });
  } catch (err) {
    console.error('退出登录出错:', err);
  } finally {
    // 清除本地存储
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
    // 跳转到登录页
    router.push('/login');
    isProcessing.value = false;
  }
};

// 注销账户（暂不实现具体功能）
// 注销账户
const handleDeleteAccount = async () => {
  if (!confirm('确定要注销账户吗？此操作不可撤销，所有数据将被永久删除！')) {
    return;
  }
  
  try {
    isProcessing.value = true;
    const token = localStorage.getItem('token');
    const response = await axios.delete(
      `http://localhost:8080/api/personal-center/deleteAccount/${userId}`,
      {
        headers: { 'Satoken': `Bearer ${token}` }
      }
    );
    
    if (response.data.code === 200) {
      alert('账户注销成功');
      // 清除本地存储
      localStorage.removeItem('token');
      localStorage.removeItem('userInfo');
      // 跳转到登录页
      router.push('/login');
    } else {
      alert(response.data.msg || '账户注销失败，请稍后重试');
    }
  } catch (err) {
    console.error('注销账户出错:', err);
    alert('账户注销失败，请稍后重试');
  } finally {
    isProcessing.value = false;
  }
};

// 页面加载时获取个人信息
onMounted(() => {
  fetchPersonalInfo();
});
</script>

<style scoped>
.personal-info-card {
  max-width: 600px;
  margin: 0 auto;
  padding: 24px;
  background-color: #FFFFFF;
  border-radius: 16px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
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

.link-group {
  display: flex;
  gap: 20px;
  margin: 20px 0;
}

.action-link {
  color: #C89A6A;
  text-decoration: none;
  font-size: 14px;
  transition: color 0.3s ease;
}

.action-link:hover:not(.disabled) {
  color: #B38557;
  text-decoration: underline;
  cursor: pointer;
}

.action-link.disabled {
  color: #A1887F;
  cursor: not-allowed;
}

.button-group {
  display: flex;
  gap: 15px;
  margin: 25px 0;
}

.bottom-actions {
  display: flex;
  gap: 15px;
  margin-top: 10px;
}

.btn {
  padding: 10px 20px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 6px rgba(0, 0, 0, 0.05);
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.1);
}

.save-btn {
  background-color: #4CAF50;
  color: white;
  flex: 1;
}

.cancel-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
  flex: 1;
}

.logout-btn {
  background-color: #D4B987;
  color: #5D4037;
  flex: 1;
}

.delete-btn {
  background-color: #F44336;
  color: white;
  flex: 1;
}
</style>