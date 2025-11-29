<template>
  <div class="action-container">
    <div class="action-buttons">
      <template v-if="selectedAssignment">
        <button class="edit-btn" @click="handleEdit">编辑</button>
        <button class="delete-btn" @click="handleDelete">删除</button>
      </template>
      <template v-else>
        <button class="add-btn" @click="handleAdd">新增作业</button>
      </template>
    </div>
    
    <!-- 表单区域 -->
    <div class="form-container" v-if="isEditing || isAdding">
      <h3>{{ isAdding ? '新增作业' : '编辑作业' }}</h3>
      
      <form @submit.prevent="handleSubmit">
        <!-- 所属课程 -->
        <div class="form-group">
          <label for="courseId">所属课程 <span class="required">*</span></label>
          <select 
            id="courseId" 
            v-model="formData.courseId" 
            class="form-select"
            :class="{ 'invalid': validationErrors.courseId }"
          >
            <option value="">请选择课程</option>
            <option 
              v-for="course in courses" 
              :key="course.courseId"
              :value="course.courseId"
            >
              {{ course.courseName }}
            </option>
          </select>
          <span class="error-message" v-if="validationErrors.courseId">{{ validationErrors.courseId }}</span>
        </div>
        
        <!-- 标题 -->
        <div class="form-group">
          <label for="title">标题 <span class="required">*</span></label>
          <input 
            type="text" 
            id="title" 
            v-model="formData.title" 
            class="form-input"
            :class="{ 'invalid': validationErrors.title }"
          >
          <span class="error-message" v-if="validationErrors.title">{{ validationErrors.title }}</span>
        </div>
        
        <!-- 描述 -->
        <div class="form-group">
          <label for="description">描述</label>
          <textarea 
            id="description" 
            v-model="formData.description" 
            class="form-textarea"
            :class="{ 'invalid': validationErrors.description }"
            rows="4"
          ></textarea>
          <span class="error-message" v-if="validationErrors.description">{{ validationErrors.description }}</span>
        </div>
        
        <!-- 截止时间 -->
        <div class="form-group">
          <label for="deadline">截止时间 <span class="required">*</span></label>
          <input 
            type="datetime-local" 
            id="deadline" 
            v-model="formData.deadline" 
            class="form-input"
            :class="{ 'invalid': validationErrors.deadline }"
          >
          <span class="error-message" v-if="validationErrors.deadline">{{ validationErrors.deadline }}</span>
        </div>
        
        <!-- 附件 -->
        <div class="form-group">
          <label for="attachmentUrl">附件URL</label>
          <input 
            type="text" 
            id="attachmentUrl" 
            v-model="formData.attachmentUrl" 
            class="form-input"
            :class="{ 'invalid': validationErrors.attachmentUrl }"
            placeholder="请输入附件URL"
          >
          <span class="error-message" v-if="validationErrors.attachmentUrl">{{ validationErrors.attachmentUrl }}</span>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">提交</button>
          <button type="button" class="cancel-btn" @click="handleCancel">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 操作结果提示 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <div class="loading" v-if="loading">
      <p>处理中...</p>
    </div>
    
    <div class="initial-state" v-if="!selectedAssignment && !isEditing && !isAdding && !resultMessage && !loading">
      <p>请从左侧列表选择一个作业进行操作，或点击"新增作业"创建新作业。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'AssignmentManagementAction',
  props: {
    selectedAssignment: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      isEditing: false,
      isAdding: false,
      resultMessage: '',
      resultType: '',
      loading: false,
      courses: [],
      formData: {
        assignmentId: null,
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
      },
      validationErrors: {
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
      }
    };
  },
  mounted() {
    this.fetchCourses();
  },
  watch: {
    selectedAssignment(newVal, oldVal) {
      if (!newVal && oldVal) {
        this.isEditing = false;
        this.isAdding = false;
      }
      
      if (newVal) {
        // 格式化截止时间为datetime-local所需格式
        const deadline = new Date(newVal.deadline);
        const formattedDeadline = deadline.toISOString().slice(0, 16);
        
        this.formData = {
          assignmentId: newVal.assignmentId,
          courseId: newVal.courseId || '',
          title: newVal.title,
          description: newVal.description || '',
          deadline: formattedDeadline,
          attachmentUrl: newVal.attachmentUrl || ''
        };
      }
    }
  },
  methods: {
    async fetchCourses() {
      try {
        const response = await axios.get('http://localhost:8080/api/management/course/findAll');
        if (response.data.code === 200) {
          this.courses = response.data.data || [];
        } else {
          console.error('获取课程列表失败:', response.data.msg);
        }
      } catch (error) {
        console.error('获取课程列表出错:', error);
      }
    },
    
    handleEdit() {
      this.isEditing = true;
      this.isAdding = false;
      this.clearResultMessage();
      this.clearValidationErrors();
    },
    
    async handleDelete() {
      if (this.selectedAssignment) {
        const confirmDelete = confirm(`确定要删除作业 ${this.selectedAssignment.title} 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/assignment/delete/${this.selectedAssignment.assignmentId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `作业 ${this.selectedAssignment.title} 已成功删除`;
              this.resultType = 'success';
              this.$emit('assignment-deleted', this.selectedAssignment.assignmentId);
              this.isEditing = false;
              this.$emit('refresh-assignments');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除作业出错:', error);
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
      this.clearResultMessage();
      this.clearValidationErrors();
      this.formData = {
        assignmentId: null,
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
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
          const response = await axios.post('http://localhost:8080/api/management/assignment/insert', {
            courseId: this.formData.courseId,
            title: this.formData.title,
            description: this.formData.description,
            deadline: this.formData.deadline,
            attachmentUrl: this.formData.attachmentUrl
          });
          
          if (response.data.code === 200) {
            this.resultMessage = `新增作业 ${this.formData.title} 成功`;
            this.resultType = 'success';
            this.$emit('assignment-added', response.data.data);
            this.resetForm();
            this.isAdding = false;
            this.$emit('refresh-assignments');
          } else {
            this.resultMessage = `新增失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } else if (this.isEditing) {
          const updateData = {
            assignmentId: this.formData.assignmentId,
            courseId: this.formData.courseId,
            title: this.formData.title,
            description: this.formData.description,
            deadline: this.formData.deadline,
            attachmentUrl: this.formData.attachmentUrl
          };
          
          const response = await axios.put('http://localhost:8080/api/management/assignment/update', updateData);
          
          if (response.data.code === 200) {
            this.resultMessage = `作业 ${this.formData.title} 更新成功`;
            this.resultType = 'success';
            this.$emit('assignment-updated', { ...this.formData });
            this.isEditing = false;
            this.$emit('refresh-assignments');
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
    
    validateForm() {
      let isValid = true;
      const errors = {
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
      };
      
      if (!this.formData.courseId) {
        errors.courseId = '请选择所属课程';
        isValid = false;
      }
      
      if (!this.formData.title.trim()) {
        errors.title = '标题不能为空';
        isValid = false;
      }
      
      if (!this.formData.deadline) {
        errors.deadline = '截止时间不能为空';
        isValid = false;
      } else {
        // 检查截止时间是否在当前时间之后
        const deadline = new Date(this.formData.deadline);
        const now = new Date();
        // 只比较日期部分，忽略时间
        if (deadline < now && this.isAdding) {
          errors.deadline = '截止时间不能早于当前时间';
          isValid = false;
        }
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
    handleCancel() {
      this.isEditing = false;
      this.isAdding = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      if (this.selectedAssignment) {
        const deadline = new Date(this.selectedAssignment.deadline);
        const formattedDeadline = deadline.toISOString().slice(0, 16);
        
        this.formData = {
          assignmentId: this.selectedAssignment.assignmentId,
          courseId: this.selectedAssignment.courseId || '',
          title: this.selectedAssignment.title,
          description: this.selectedAssignment.description || '',
          deadline: formattedDeadline,
          attachmentUrl: this.selectedAssignment.attachmentUrl || ''
        };
      }
    },
    
    resetForm() {
      this.formData = {
        assignmentId: null,
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
      };
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        courseId: '',
        title: '',
        description: '',
        deadline: '',
        attachmentUrl: ''
      };
    }
  }
};
</script>

<style scoped>
.action-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 15px;
  box-sizing: border-box;
  gap: 20px;
  overflow: hidden;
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
  background-color: #848FA5;
  color: white;
}

.edit-btn {
  background-color: #4CAF50;
  color: white;
}

.delete-btn {
  background-color: #C14953;
  color: white;
}

.add-btn:hover, .edit-btn:hover, .delete-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.form-container {
  background-color: rgba(0, 0, 0, 0.1);
  padding: 20px;
  border-radius: 8px;
  flex: 1;
  overflow-y: auto;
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

.required {
  color: #C14953;
}

.optional {
  color: #848FA5;
  font-size: 12px;
}

.form-input, .form-select, .form-textarea {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px;
  border-radius: 6px;
  font-size: 14px;
}

.form-textarea {
  resize: vertical;
}

.form-input.invalid, .form-select.invalid, .form-textarea.invalid {
  border-color: #C14953;
  background-color: rgba(193, 73, 83, 0.1);
}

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
  background-color: #848FA5;
  color: white;
}

.cancel-btn {
  background-color: #4C4C47;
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