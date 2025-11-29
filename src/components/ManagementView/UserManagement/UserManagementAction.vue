<template>
  <div class="action-container">
    <!-- 模板内容保持不变 -->
    <div class="action-buttons">
      <template v-if="selectedUser">
        <button class="edit-btn" @click="handleEdit">编辑</button>
        <button class="delete-btn" @click="handleDelete">删除</button>
      </template>
      <template v-else>
        <button class="add-btn" @click="handleAdd">新增用户</button>
      </template>
    </div>
    
    <!-- 表单区域 -->
    <div class="form-container" v-if="isEditing || isAdding">
      <!-- 表单内容保持不变 -->
      <h3>{{ isAdding ? '新增用户' : '编辑用户' }}</h3>
      
      <form @submit.prevent="handleSubmit">
        <!-- 用户名 -->
        <div class="form-group">
          <label for="username">用户名 <span class="required">*</span></label>
          <input 
            type="text" 
            id="username" 
            v-model="formData.username" 
            class="form-input"
            :class="{ 'invalid': validationErrors.username }"
          >
          <span class="error-message" v-if="validationErrors.username">{{ validationErrors.username }}</span>
        </div>
        
        <!-- 姓名 -->
        <div class="form-group">
          <label for="realName">姓名 <span class="required">*</span></label>
          <input 
            type="text" 
            id="realName" 
            v-model="formData.realName" 
            class="form-input"
            :class="{ 'invalid': validationErrors.realName }"
          >
          <span class="error-message" v-if="validationErrors.realName">{{ validationErrors.realName }}</span>
        </div>
        
        <!-- 邮箱 -->
        <div class="form-group">
          <label for="email">邮箱 <span class="required">*</span></label>
          <input 
            type="email" 
            id="email" 
            v-model="formData.email" 
            class="form-input"
            :class="{ 'invalid': validationErrors.email }"
          >
          <span class="error-message" v-if="validationErrors.email">{{ validationErrors.email }}</span>
        </div>
        
        <!-- 角色 -->
        <div class="form-group">
          <label for="role">角色 <span class="required">*</span></label>
          <select 
            id="role" 
            v-model="formData.role" 
            class="form-select"
            :class="{ 'invalid': validationErrors.role }"
          >
            <option value="">请选择角色</option>
            <option value="admin">管理员</option>
            <option value="teacher">教师</option>
            <option value="student">学生</option>
          </select>
          <span class="error-message" v-if="validationErrors.role">{{ validationErrors.role }}</span>
        </div>
        
        <!-- 密码 -->
        <div class="form-group" v-if="isAdding || showPassword">
          <label for="password">密码 
            <span class="required" v-if="isAdding">*</span>
            <span v-if="!isAdding" class="optional">(可选)</span>
          </label>
          <input 
            type="password" 
            id="password" 
            v-model="formData.passwordHash" 
            class="form-input"
            :class="{ 'invalid': validationErrors.passwordHash }"
            placeholder="请输入密码"
          >
          <span class="error-message" v-if="validationErrors.passwordHash">{{ validationErrors.passwordHash }}</span>
          <button 
            type="button" 
            class="toggle-password" 
            v-if="!isAdding"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? '隐藏' : '修改密码' }}
          </button>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">提交</button>
          <button type="button" class="cancel-btn" @click="handleCancel">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 操作结果提示、加载状态和初始状态保持不变 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <div class="loading" v-if="loading">
      <p>处理中...</p>
    </div>
    
    <div class="initial-state" v-if="!selectedUser && !isEditing && !isAdding && !resultMessage && !loading">
      <p>请从左侧列表选择一个用户进行操作，或点击"新增用户"创建新用户。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'UserManagementAction',
  props: {
    selectedUser: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      isEditing: false,
      isAdding: false,
      showPassword: false,
      resultMessage: '',
      resultType: '',
      loading: false,
      formData: {
        userId: null,
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      },
      validationErrors: {
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      }
    };
  },
  watch: {
    selectedUser(newVal, oldVal) {
      if (!newVal && oldVal) {
        this.isEditing = false;
        this.isAdding = false;
      }
      
      if (newVal) {
        this.formData = {
          userId: newVal.userId,
          username: newVal.username,
          passwordHash: '',
          realName: newVal.realName,
          email: newVal.email,
          role: newVal.role
        };
      }
    }
  },
  methods: {
    handleEdit() {
      this.isEditing = true;
      this.isAdding = false;
      this.showPassword = false;
      this.clearResultMessage();
      this.clearValidationErrors();
    },
    
    async handleDelete() {
      if (this.selectedUser) {
        const confirmDelete = confirm(`确定要删除用户 ${this.selectedUser.realName} 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/users/delete/${this.selectedUser.userId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `用户 ${this.selectedUser.realName} 已成功删除`;
              this.resultType = 'success';
              this.$emit('user-deleted', this.selectedUser.userId);
              this.isEditing = false;
              // 删除成功后触发列表刷新
              this.$emit('refresh-users');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除用户出错:', error);
            this.resultMessage = `删除失败: 网络错误或服务器异常`;
            this.resultType = 'error';
          } finally {
            this.loading = false;
          }
        }
      }
    },
    
    handleAdd() {
      this.isAdding = true;
      this.isEditing = false;
      this.showPassword = true;
      this.clearResultMessage();
      this.clearValidationErrors();
      this.formData = {
        userId: null,
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      };
    },
    
    async handleSubmit() {
      this.clearResultMessage();
      this.clearValidationErrors();
      
      if (!this.validateForm()) {
        return;
      }
      
      this.loading = true;
      
      try {
        if (this.isAdding) {
          const response = await axios.post('http://localhost:8080/api/management/users/insert', {
            username: this.formData.username,
            passwordHash: this.formData.passwordHash,
            realName: this.formData.realName,
            email: this.formData.email,
            role: this.formData.role
          });
          
          if (response.data.code === 200) {
            this.resultMessage = `新增用户 ${this.formData.realName} 成功`;
            this.resultType = 'success';
            this.$emit('user-added', response.data.data);
            this.resetForm();
            this.isAdding = false;
            // 新增成功后触发列表刷新
            this.$emit('refresh-users');
          } else {
            this.resultMessage = `新增失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } else if (this.isEditing) {
          const updateData = {
            userId: this.formData.userId,
            username: this.formData.username,
            realName: this.formData.realName,
            email: this.formData.email,
            role: this.formData.role
          };
          
          if (this.showPassword && this.formData.passwordHash) {
            updateData.passwordHash = this.formData.passwordHash;
          }
          
          const response = await axios.put('http://localhost:8080/api/management/users/update', updateData);
          
          if (response.data.code === 200) {
            this.resultMessage = `用户 ${this.formData.realName} 更新成功`;
            this.resultType = 'success';
            this.$emit('user-updated', { ...this.formData });
            this.isEditing = false;
            // 编辑成功后触发列表刷新
            this.$emit('refresh-users');
          } else {
            this.resultMessage = `更新失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        }
      } catch (error) {
        console.error('操作失败:', error);
        this.resultMessage = `网络错误: 无法完成操作`;
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    // 其他方法保持不变
    validateForm() {
      let isValid = true;
      const errors = {
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      };
      
      if (!this.formData.username.trim()) {
        errors.username = '用户名不能为空';
        isValid = false;
      }
      
      if (!this.formData.realName.trim()) {
        errors.realName = '姓名不能为空';
        isValid = false;
      }
      
      if (!this.formData.email.trim()) {
        errors.email = '邮箱不能为空';
        isValid = false;
      } else if (!this.isValidEmail(this.formData.email)) {
        errors.email = '请输入有效的邮箱地址';
        isValid = false;
      }
      
      if (!this.formData.role) {
        errors.role = '请选择角色';
        isValid = false;
      }
      
      if (this.isAdding || (this.showPassword && this.formData.passwordHash.trim() !== '')) {
        if (!this.formData.passwordHash.trim()) {
          errors.passwordHash = '密码不能为空';
          isValid = false;
        } else if (this.formData.passwordHash.length < 6) {
          errors.passwordHash = '密码长度不能少于6位';
          isValid = false;
        }
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
    isValidEmail(email) {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return re.test(email);
    },
    
    handleCancel() {
      this.isEditing = false;
      this.isAdding = false;
      this.showPassword = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      if (this.selectedUser) {
        this.formData = {
          userId: this.selectedUser.userId,
          username: this.selectedUser.username,
          passwordHash: '',
          realName: this.selectedUser.realName,
          email: this.selectedUser.email,
          role: this.selectedUser.role
        };
      }
    },
    
    resetForm() {
      this.formData = {
        userId: null,
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      };
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        username: '',
        passwordHash: '',
        realName: '',
        email: '',
        role: ''
      };
    }
  }
};
</script>

<style scoped>
.action-container {
  height: 100%; /* 填充父元素（action-section）的100%高度 */
  display: flex;
  flex-direction: column;
  padding: 15px;
  box-sizing: border-box; /* 确保padding不影响整体尺寸 */
  gap: 20px;
  overflow: hidden; /* 避免外部滚动 */
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.add-btn, .edit-btn, .delete-btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.add-btn {
  background-color: #848FA5; /* Cool gray */
  color: white;
}

.edit-btn {
  background-color: #4CAF50; /* 绿色表示编辑 */
  color: white;
}

.delete-btn {
  background-color: #C14953; /* Bittersweet shimmer 表示删除 */
  color: white;
}

.add-btn:hover, .edit-btn:hover, .delete-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

/* 表单区域使用flex:1填充剩余空间，内部滚动 */
.form-container {
  background-color: rgba(0, 0, 0, 0.1);
  padding: 20px;
  border-radius: 8px;
  flex: 1; /* 填充剩余空间 */
  overflow-y: auto; /* 内容过多时内部滚动 */
}

.form-container h3 {
  margin-top: 0;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
}

.form-group {
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.form-group label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

/* 新增必填项标记样式 */
.required {
  color: #C14953;
}

.optional {
  color: #848FA5;
  font-size: 12px;
}

.form-input, .form-select {
  background-color: #4C4C47; /* Davy's gray */
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px;
  border-radius: 6px;
  font-size: 14px;
}

/* 新增无效输入样式 */
.form-input.invalid, .form-select.invalid {
  border-color: #C14953;
  background-color: rgba(193, 73, 83, 0.1);
}

/* 新增错误提示样式 */
.error-message {
  color: #C14953;
  font-size: 12px;
  min-height: 16px;
}

.form-select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  padding-right: 30px;
}

.toggle-password {
  background: none;
  border: none;
  color: #848FA5;
  cursor: pointer;
  font-size: 12px;
  text-align: left;
  padding: 0;
  margin-top: 5px;
}

.form-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.submit-btn, .cancel-btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  flex: 1;
  transition: all 0.2s ease;
}

.submit-btn {
  background-color: #848FA5; /* Cool gray */
  color: white;
}

.cancel-btn {
  background-color: #4C4C47; /* Davy's gray */
  color: white;
}

.result-message {
  padding: 10px;
  border-radius: 6px;
  margin-top: auto;
}

.result-message p {
  margin: 0;
  padding: 8px;
  border-radius: 4px;
}

.result-message .success {
  background-color: rgba(76, 175, 80, 0.2);
  color: #4CAF50;
}

.result-message .error {
  background-color: rgba(193, 73, 83, 0.2);
  color: #C14953;
}

.loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
}

.initial-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
  padding: 20px;
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 8px;
}

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
  }
  
  .add-btn, .edit-btn, .delete-btn {
    width: 100%;
  }
}
</style>
    