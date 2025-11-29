<template>
  <div class="action-container">
    <!-- 操作按钮区域 -->
    <div class="action-buttons">
      <template v-if="selectedSubject">
        <button class="edit-btn" @click="handleEdit">编辑</button>
        <button class="delete-btn" @click="handleDelete">删除</button>
        <!-- 新增课程按钮 -->
        <button class="add-course-btn" @click="showAddCourseForm = true">新增课程</button>
      </template>
      <template v-else>
        <button class="add-btn" @click="handleAdd">新增学科</button>
      </template>
    </div>
    
    <!-- 学科表单区域（新增/编辑） -->
    <div class="form-container" v-if="isEditing || isAdding">
      <h3>{{ isAdding ? '新增学科' : '编辑学科' }}</h3>
      
      <form @submit.prevent="handleSubmit">
        <!-- 学科ID - 仅新增时显示 -->
        <div class="form-group" v-if="isAdding">
          <label for="subjectId">学科ID <span class="required">*</span></label>
          <input 
            type="number" 
            id="subjectId" 
            v-model="formData.subjectId" 
            class="form-input"
            :class="{ 'invalid': validationErrors.subjectId }"
          >
          <span class="error-message" v-if="validationErrors.subjectId">{{ validationErrors.subjectId }}</span>
        </div>
        
        <!-- 学科名称 -->
        <div class="form-group">
          <label for="subjectName">学科名称 <span class="required">*</span></label>
          <input 
            type="text" 
            id="subjectName" 
            v-model="formData.subjectName" 
            class="form-input"
            :class="{ 'invalid': validationErrors.subjectName }"
          >
          <span class="error-message" v-if="validationErrors.subjectName">{{ validationErrors.subjectName }}</span>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">提交</button>
          <button type="button" class="cancel-btn" @click="handleCancel">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 新增课程表单 -->
    <div class="form-container" v-if="showAddCourseForm">
      <h3>新增课程</h3>
      
      <form @submit.prevent="submitAddCourse">
        <!-- 课程名称 -->
        <div class="form-group">
          <label for="courseName">课程名称 <span class="required">*</span></label>
          <input 
            type="text" 
            id="courseName" 
            v-model="newCourse.courseName" 
            class="form-input"
            :class="{ 'invalid': courseValidationErrors.courseName }"
          >
          <span class="error-message" v-if="courseValidationErrors.courseName">{{ courseValidationErrors.courseName }}</span>
        </div>
        
        <!-- 课程描述 -->
        <div class="form-group">
          <label for="description">课程描述</label>
          <textarea 
            id="description" 
            v-model="newCourse.description" 
            class="form-input"
            rows="3"
          ></textarea>
        </div>
        
        <!-- 教师选择 -->
        <!-- 1. 移除教师选择框的必填标记和相关验证 -->
        <div class="form-group">
          <label for="teacherId">教师</label>
          <select 
            id="teacherId" 
            v-model="newCourse.teacherId"
            class="form-input"
            @change="handleTeacherSelect"
          >
            <option value="">请选择教师</option>
            <option 
              v-for="teacher in teachers" 
              :key="teacher.userId"
              :value="teacher.userId"
            >
              {{ teacher.realName }}
            </option>
          </select>
          <span class="error-message" v-if="teacherError">{{ teacherError }}</span>
        </div>
        
        <!-- 课程链接 -->
        <div class="form-group">
          <label for="thumbnailUrl">课程链接</label>
          <input 
            type="text" 
            id="thumbnailUrl" 
            v-model="newCourse.thumbnailUrl" 
            class="form-input"
            placeholder="课程封面或相关链接"
          >
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">保存</button>
          <button type="button" class="cancel-btn" @click="cancelAddCourse">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 操作结果提示 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingTeachers">
      <p>{{ loading ? '处理中...' : '加载教师列表中...' }}</p>
    </div>
    
    <!-- 初始状态提示 -->
    <div class="initial-state" v-if="!selectedSubject && !isEditing && !isAdding && !showAddCourseForm && !resultMessage && !loading && !loadingTeachers">
      <p>请从左侧列表选择一个学科进行操作，或点击"新增学科"创建新学科。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'SubjectManagementAction',
  props: {
    selectedSubject: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      // 学科相关状态
      isEditing: false,
      isAdding: false,
      resultMessage: '',
      resultType: '',
      loading: false,
      formData: {
        subjectId: null,
        subjectName: ''
      },
      validationErrors: {
        subjectId: '',
        subjectName: ''
      },
      
      // 课程相关状态
      showAddCourseForm: false,
      newCourse: {
        courseName: '',
        description: '',
        teacherId: null,
        thumbnailUrl: ''
      },
      teachers: [],
      loadingTeachers: false,
      teacherError: '',
      courseValidationErrors: {
        courseName: '',
        teacherId: ''
      }
    };
  },
  watch: {
    selectedSubject(newVal, oldVal) {
      if (!newVal && oldVal) {
        this.isEditing = false;
        this.isAdding = false;
        this.showAddCourseForm = false;
      }
      
      if (newVal) {
        this.formData = {
          subjectId: newVal.subjectId,
          subjectName: newVal.subjectName
        };
      }
    },
    showAddCourseForm(newVal) {
      // 当显示新增课程表单时，加载教师列表
      if (newVal) {
        this.fetchTeachers();
      }
    }
  },
  methods: {
    // 学科相关方法
    handleEdit() {
      this.isEditing = true;
      this.isAdding = false;
      this.showAddCourseForm = false;
      this.clearResultMessage();
      this.clearValidationErrors();
    },
    
    async handleDelete() {
      if (this.selectedSubject) {
        const confirmDelete = confirm(`确定要删除学科 ${this.selectedSubject.subjectName} 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/subject/delete/${this.selectedSubject.subjectId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `学科 ${this.selectedSubject.subjectName} 已成功删除`;
              this.resultType = 'success';
              this.$emit('subject-deleted', this.selectedSubject.subjectId);
              this.isEditing = false;
              this.$emit('refresh-subjects');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除学科出错:', error);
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
      this.showAddCourseForm = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      this.formData = {
        subjectId: null,
        subjectName: ''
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
          const response = await axios.post('http://localhost:8080/api/management/subject/insert', {
            subjectId: this.formData.subjectId,
            subjectName: this.formData.subjectName
          });
          
          if (response.data.code === 200) {
            this.resultMessage = `新增学科 ${this.formData.subjectName} 成功`;
            this.resultType = 'success';
            this.$emit('subject-added', response.data.data);
            this.resetForm();
            this.isAdding = false;
            this.$emit('refresh-subjects');
          } else {
            this.resultMessage = `新增失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } else if (this.isEditing) {
          const response = await axios.put('http://localhost:8080/api/management/subject/update', {
            subjectId: this.formData.subjectId,
            subjectName: this.formData.subjectName
          });
          
          if (response.data.code === 200) {
            this.resultMessage = `学科 ${this.formData.subjectName} 更新成功`;
            this.resultType = 'success';
            this.$emit('subject-updated', { ...this.formData });
            this.isEditing = false;
            this.$emit('refresh-subjects');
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
        subjectId: '',
        subjectName: ''
      };
      
      if (this.isAdding) {
        if (!this.formData.subjectId) {
          errors.subjectId = '学科ID不能为空';
          isValid = false;
        } else if (!Number.isInteger(this.formData.subjectId) || this.formData.subjectId <= 0) {
          errors.subjectId = '学科ID必须是正整数';
          isValid = false;
        }
      }
      
      if (!this.formData.subjectName.trim()) {
        errors.subjectName = '学科名称不能为空';
        isValid = false;
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
    handleCancel() {
      this.isEditing = false;
      this.isAdding = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      if (this.selectedSubject) {
        this.formData = {
          subjectId: this.selectedSubject.subjectId,
          subjectName: this.selectedSubject.subjectName
        };
      }
    },
    
    resetForm() {
      this.formData = {
        subjectId: null,
        subjectName: ''
      };
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        subjectId: '',
        subjectName: ''
      };
    },
    
    // 课程相关方法
    async fetchTeachers() {
      this.loadingTeachers = true;
      this.teacherError = '';
      this.teachers = [];
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/users/teacher');
        
        if (response.data.code === 200) {
          // 过滤出角色为教师的用户
          this.teachers = response.data.data.items.filter(
            user => user.role === 'teacher'
          );
        } else {
          this.teacherError = '获取教师列表失败';
          console.error('获取教师列表失败:', response.data.msg);
        }
      } catch (error) {
        this.teacherError = '网络错误，无法获取教师列表';
        console.error('获取教师列表出错:', error);
      } finally {
        this.loadingTeachers = false;
      }
    },
    
    handleTeacherSelect() {
      // 清除教师选择的验证错误
      this.courseValidationErrors.teacherId = '';
    },
    
    cancelAddCourse() {
      this.showAddCourseForm = false;
      this.resetCourseForm();
      this.clearCourseValidationErrors();
      this.teacherError = '';
    },
    
    // 3. 修改submitAddCourse方法，处理教师ID为空的情况
    async submitAddCourse() {
      this.clearResultMessage();
      this.clearCourseValidationErrors();
      
      if (!this.validateCourseForm()) {
        return;
      }
      
      if (!this.selectedSubject || !this.selectedSubject.subjectId) {
        this.resultMessage = '未选择学科';
        this.resultType = 'error';
        return;
      }
      
      this.loading = true;
      
      try {
        const subjectId = this.selectedSubject.subjectId;
        const teacherId = this.newCourse.teacherId || 0; // 为空时设置默认值0
        
        const response = await axios.post(
          `http://localhost:8080/api/management/subject/insertCourse/${subjectId}/${teacherId}`,
          this.newCourse
        );
        
        if (response.data.code === 200) {
          this.resultMessage = '课程添加成功';
          this.resultType = 'success';
          this.showAddCourseForm = false;
          this.resetCourseForm();
          // 通知父组件刷新相关列表
          this.$emit('course-added');
        } else {
          this.resultMessage = `添加失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('添加课程出错:', error);
        this.resultMessage = '网络错误，添加课程失败';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    // 2. 修改validateCourseForm方法，移除教师ID的非空验证
    validateCourseForm() {
      let isValid = true;
      const errors = {
        courseName: '',
        teacherId: ''
      };
      
      if (!this.newCourse.courseName.trim()) {
        errors.courseName = '课程名称不能为空';
        isValid = false;
      }
      
      this.courseValidationErrors = errors;
      return isValid;
    },
    
    resetCourseForm() {
      this.newCourse = {
        courseName: '',
        description: '',
        teacherId: null,
        thumbnailUrl: ''
      };
    },
    
    clearCourseValidationErrors() {
      this.courseValidationErrors = {
        courseName: '',
        teacherId: ''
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
  width: 100%;
}


.action-buttons {
  display: flex;
  gap: 10px;
}

.add-btn, .edit-btn, .delete-btn, .add-course-btn {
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

.add-course-btn {
  background-color: #2196F3;
  color: white;
}

.add-btn:hover, .edit-btn:hover, .delete-btn:hover, .add-course-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.form-container {
  background-color: rgba(0, 0, 0, 0.1);
  padding: 20px;
  border-radius: 8px;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 250px;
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

.form-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px;
  border-radius: 6px;
  font-size: 14px;
}

.form-input.invalid {
  border-color: #C14953;
  background-color: rgba(193, 73, 83, 0.1);
}

.error-message {
  color: #C14953;
  font-size: 12px;
  min-height: 16px;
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
  
  .add-btn, .edit-btn, .delete-btn, .add-course-btn {
    width: 100%;
  }
}
</style>