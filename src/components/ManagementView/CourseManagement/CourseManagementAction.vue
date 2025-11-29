<template>
  <div class="action-container">
    <!-- 操作按钮区域 -->
    <div class="action-buttons">
      <template v-if="selectedCourse">
        <button class="edit-btn" @click="handleEdit">编辑</button>
        <button class="delete-btn" @click="handleDelete">删除</button>
        <button class="add-chapter-btn" @click="handleAddChapter">新增章节</button>
      </template>
      <template v-else>
        <button class="add-btn" @click="handleAdd">新增课程</button>
      </template>
    </div>
    
    <!-- 课程表单区域（新增/编辑） -->
    <div class="form-container" v-if="isEditing || isAdding">
      <h3>{{ isAdding ? '新增课程' : '编辑课程' }}</h3>
      
      <form @submit.prevent="handleSubmit">
        <!-- 课程ID - 仅编辑时显示 -->
        <div class="form-group" v-if="isEditing">
          <label>课程ID</label>
          <p class="form-value">{{ formData.courseId }}</p>
        </div>
        
        <!-- 课程名称 -->
        <div class="form-group">
          <label for="courseName">课程名称 <span class="required">*</span></label>
          <input 
            type="text" 
            id="courseName" 
            v-model="formData.courseName" 
            class="form-input"
            :class="{ 'invalid': validationErrors.courseName }"
          >
          <span class="error-message" v-if="validationErrors.courseName">{{ validationErrors.courseName }}</span>
        </div>
        
        <!-- 课程描述 -->
        <div class="form-group">
          <label for="description">课程描述</label>
          <textarea 
            id="description" 
            v-model="formData.description" 
            class="form-input"
            rows="3"
          ></textarea>
        </div>
        
        <!-- 学科选择 -->
        <div class="form-group">
          <label for="subjectId">学科 <span class="required">*</span></label>
          <select 
            id="subjectId" 
            v-model="formData.subjectId"
            class="form-input"
            :class="{ 'invalid': validationErrors.subjectId }"
          >
            <option value="">请选择学科</option>
            <option 
              v-for="subject in subjects" 
              :key="subject.subjectId"
              :value="subject.subjectId"
            >
              {{ subject.subjectName }}
            </option>
          </select>
          <span class="error-message" v-if="validationErrors.subjectId">{{ validationErrors.subjectId }}</span>
        </div>
        
        <!-- 教师选择 -->
        <div class="form-group">
          <label for="teacherId">教师</label>
          <select 
            id="teacherId" 
            v-model="formData.teacherId"
            class="form-input"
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
        </div>
        
        <!-- 封面图URL -->
        <div class="form-group">
          <label for="thumbnailUrl">封面图URL</label>
          <input 
            type="text" 
            id="thumbnailUrl" 
            v-model="formData.thumbnailUrl" 
            class="form-input"
            placeholder="课程封面图片链接"
          >
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">提交</button>
          <button type="button" class="cancel-btn" @click="handleCancel">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 新增章节表单 -->
  <div class="form-container" v-if="showAddChapterForm">
    <h3>新增章节</h3>
    
    <form @submit.prevent="submitAddChapter">
      <!-- 章节标题 -->
      <div class="form-group">
        <label for="chapterTitle">章节标题 <span class="required">*</span></label>
        <input 
          type="text" 
          id="chapterTitle" 
          v-model="newChapter.chapterTitle" 
          class="form-input"
          :class="{ 'invalid': chapterValidationErrors.chapterTitle }"
        >
        <span class="error-message" v-if="chapterValidationErrors.chapterTitle">{{ chapterValidationErrors.chapterTitle }}</span>
      </div>
      
      <!-- 章节顺序 -->
      <div class="form-group">
        <label for="chapterOrder">章节顺序 <span class="required">*</span></label>
        <input 
          type="number" 
          id="chapterOrder" 
          v-model.number="newChapter.chapterOrder" 
          class="form-input"
          :class="{ 'invalid': chapterValidationErrors.chapterOrder }"
          min="1"
        >
        <span class="error-message" v-if="chapterValidationErrors.chapterOrder">{{ chapterValidationErrors.chapterOrder }}</span>
      </div>
      
      <div class="form-actions">
        <button type="submit" class="submit-btn">保存</button>
        <button type="button" class="cancel-btn" @click="cancelAddChapter">取消</button>
      </div>
    </form>
  </div>
    
    <!-- 操作结果提示 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingSubjects || loadingTeachers">
      <p>
        {{ loading ? '处理中...' : 
          (loadingSubjects ? '加载学科列表中...' : '加载教师列表中...') }}
      </p>
    </div>
    
    <!-- 初始状态提示 -->
    <div class="initial-state" v-if="!selectedCourse && !isEditing && !isAdding && !showAddChapterForm && !resultMessage && !loading && !loadingSubjects && !loadingTeachers">
      <p>请从左侧列表选择一个课程进行操作，或点击"新增课程"创建新课程。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'CourseManagementAction',
  props: {
    selectedCourse: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      // 课程相关状态
      isEditing: false,
      isAdding: false,
      resultMessage: '',
      resultType: '',
      loading: false,
      loadingSubjects: false,
      loadingTeachers: false,
      subjects: [],
      teachers: [],
      formData: {
        courseId: null,
        courseName: '',
        description: '',
        subjectId: '',
        teacherId: '',
        thumbnailUrl: ''
      },
      validationErrors: {
        courseName: '',
        subjectId: ''
      },
      
      // 章节相关状态
      showAddChapterForm: false,
      newChapter: {
        chapterTitle: '',  // 匹配后端的chapterTitle
        chapterOrder: 1    // 匹配后端的chapterOrder
      },
      chapterValidationErrors: {
        chapterTitle: '',  // 对应更新验证错误字段
        chapterOrder: ''   // 对应更新验证错误字段
      }
    };
  },
  watch: {
  selectedCourse(newVal, oldVal) {
      if (!newVal && oldVal) {
        this.isEditing = false;
        this.isAdding = false;
        this.showAddChapterForm = false;
      }
      
      if (newVal) {
         console.log('选中课程的完整数据:', newVal); // 重点看学科ID的字段名
        // 打印选中课程的学科ID及其类型
        console.log('选中课程的subjectId:', newVal.subjectId, '类型:', typeof newVal.subjectId);
        // 打印学科列表中第一个选项的ID及其类型（如果有数据）
        if (this.subjects.length > 0) {
          console.log('学科列表第一个选项的subjectId:', this.subjects[0].subjectId, '类型:', typeof this.subjects[0].subjectId);
        }

        this.formData = {
          courseId: newVal.courseId,
          courseName: newVal.courseName,
          description: newVal.description || '',
          // 修复：从选中课程中获取实际的学科ID和教师ID
          subjectId: newVal.subjectId || '',  // 关键修复
          teacherId: newVal.teacherId || '',  // 关键修复
          thumbnailUrl: newVal.thumbnailUrl || ''
        };
      }
    }
},
  mounted() {
    // 加载学科和教师数据
    this.fetchSubjects();
    this.fetchTeachers();
  },
  methods: {
    // 课程相关方法
    handleEdit() {
      this.isEditing = true;
      this.isAdding = false;
      this.showAddChapterForm = false;
      this.clearResultMessage();
      this.clearValidationErrors();
    },
    
    // handleDelete() {
    //   if (this.selectedCourse) {
    //     const confirmDelete = confirm(`确定要删除课程 ${this.selectedCourse.courseName} 吗？此操作不可恢复！`);
    //     if (confirmDelete) {
    //       this.clearResultMessage();
    //       this.loading = true;
          
    //       // 这里只是模拟删除操作，实际请求需要后端接口支持
    //       setTimeout(() => {
    //         this.resultMessage = `课程 ${this.selectedCourse.courseName} 已成功删除`;
    //         this.resultType = 'success';
    //         this.$emit('course-deleted', this.selectedCourse.courseId);
    //         this.isEditing = false;
    //         this.$emit('refresh-courses');
    //         this.loading = false;
    //       }, 500);
    //     }
    //   }
    // },
    
    handleAdd() {
      this.isAdding = true;
      this.isEditing = false;
      this.showAddChapterForm = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      this.formData = {
        courseId: null,
        courseName: '',
        description: '',
        subjectId: '',
        teacherId: '',
        thumbnailUrl: ''
      };
    },
    
    // 
    async handleSubmit() {
      this.clearResultMessage();
      this.clearValidationErrors();
      
      if (!this.validateForm()) {
        return;
      }
      
      this.loading = true;
      
      try {
        if (this.isAdding) {
          // 新增课程 - 按服务端要求构造请求体
          const insertData = {
            courseName: this.formData.courseName.trim(),
            description: this.formData.description.trim() || '',
            teacherId: this.formData.teacherId ? Number(this.formData.teacherId) : null,
            subjectId: Number(this.formData.subjectId), // 确保是数字类型
            thumbnailUrl: this.formData.thumbnailUrl.trim() || ''
          };

          const response = await axios.post(
            'http://localhost:8080/api/management/course/insert',
            insertData
          );
          
          if (response.data.code === 200) {
            this.resultMessage = `新增课程 ${insertData.courseName} 成功`;
            this.resultType = 'success';
            this.$emit('course-added', response.data.data);
            this.resetForm();
            this.isAdding = false;
          } else {
            this.resultMessage = `新增失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } else if (this.isEditing) {
          // 编辑课程 - 确保包含courseId，提交需要更新的字段
          const updateData = {
            courseId: this.formData.courseId, // 必须包含课程ID
            courseName: this.formData.courseName.trim(),
            description: this.formData.description.trim() || '',
            teacherId: this.formData.teacherId ? Number(this.formData.teacherId) : null,
            subjectId: Number(this.formData.subjectId),
            thumbnailUrl: this.formData.thumbnailUrl.trim() || ''
          };

          const response = await axios.put(
            'http://localhost:8080/api/management/course/update',
            updateData
          );
          
          if (response.data.code === 200) {
            this.resultMessage = `课程 ${updateData.courseName} 更新成功`;
            this.resultType = 'success';
            this.$emit('course-updated', updateData);
            this.isEditing = false;
          } else {
            this.resultMessage = `更新失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        }
        this.$emit('refresh-courses');
      } catch (error) {
        console.error('提交课程数据出错:', error);
        this.resultMessage = '网络错误，无法提交课程数据';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },

  async handleDelete() {
      if (this.selectedCourse) {
        const confirmDelete = confirm(`确定要删除课程 ${this.selectedCourse.courseName} 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/course/delete/${this.selectedCourse.courseId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `课程 ${this.selectedCourse.courseName} 已成功删除`;
              this.resultType = 'success';
              this.$emit('course-deleted', this.selectedCourse.courseId);
              this.isEditing = false;
              this.$emit('refresh-courses');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除课程出错:', error);
            this.resultMessage = '网络错误，无法删除课程';
            this.resultType = 'error';
          } finally {
            this.loading = false;
          }
        }
      }
    },
    
    // 获取学科列表
    async fetchSubjects() {
      this.loadingSubjects = true;
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/subject');
        
        if (response.data.code === 200) {
          this.subjects = response.data.data.items || [];
        } else {
          console.error('获取学科列表失败:', response.data.msg);
        }
      } catch (error) {
        console.error('获取学科列表出错:', error);
      } finally {
        this.loadingSubjects = false;
      }
    },
    
    // 获取教师列表
    async fetchTeachers() {
      this.loadingTeachers = true;
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/users/teacher');
        
        if (response.data.code === 200) {
          // 过滤出角色为教师的用户
          this.teachers = response.data.data.items.filter(
            user => user.role === 'teacher'
          );
        } else {
          console.error('获取教师列表失败:', response.data.msg);
        }
      } catch (error) {
        console.error('获取教师列表出错:', error);
      } finally {
        this.loadingTeachers = false;
      }
    },
    
    // 章节相关方法
    // 章节相关方法
    handleAddChapter() {
      this.showAddChapterForm = true;
      this.isEditing = false;
      this.isAdding = false;
      this.clearResultMessage();
      this.clearChapterValidationErrors();
      // 初始化章节数据
      this.newChapter = {
        chapterTitle: '',
        chapterOrder: 1
      };
    },
    
    submitAddChapter() {
      this.clearResultMessage();
      this.clearChapterValidationErrors();
      
      if (!this.validateChapterForm()) {
        return;
      }
      
      if (!this.selectedCourse || !this.selectedCourse.courseId) {
        this.resultMessage = '未选择课程';
        this.resultType = 'error';
        return;
      }
      
      this.loading = true;
      
      // 这里只是模拟添加章节操作，实际请求需要后端接口支持
      setTimeout(() => {
        this.resultMessage = '章节添加成功';
        this.resultType = 'success';
        this.showAddChapterForm = false;
        this.loading = false;
      }, 500);
    },
    
    cancelAddChapter() {
      this.showAddChapterForm = false;
      this.clearChapterValidationErrors();
    },
    
    // 验证方法
    validateForm() {
      let isValid = true;
      const errors = {
        courseName: '',
        subjectId: ''
      };
      
      if (!this.formData.courseName.trim()) {
        errors.courseName = '课程名称不能为空';
        isValid = false;
      }
      
      if (!this.formData.subjectId) {
        errors.subjectId = '请选择学科';
        isValid = false;
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
     async submitAddChapter() {
      this.clearResultMessage();
      this.clearChapterValidationErrors();
      
      if (!this.validateChapterForm()) {
        return;
      }
      
      if (!this.selectedCourse || !this.selectedCourse.courseId) {
        this.resultMessage = '未选择课程';
        this.resultType = 'error';
        return;
      }
      
      this.loading = true;
      
      try {
        // 构造符合后端要求的数据结构
        const chapterData = {
          courseId: this.selectedCourse.courseId,  // 所属课程ID
          chapterTitle: this.newChapter.chapterTitle.trim(),
          chapterOrder: this.newChapter.chapterOrder
        };
        
        // 调用后端新增章节接口
        const response = await axios.post(
          'http://localhost:8080/api/management/course/insertChapter',
          chapterData
        );
        
        if (response.data.code === 200) {
          this.resultMessage = '章节添加成功';
          this.resultType = 'success';
          this.showAddChapterForm = false;
          // 通知父组件章节已添加，可能需要刷新章节列表
          this.$emit('chapter-added', response.data.data);
        } else {
          this.resultMessage = `添加失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('添加章节出错:', error);
        this.resultMessage = '网络错误，无法添加章节';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    // 更新章节表单验证
    validateChapterForm() {
      let isValid = true;
      const errors = {
        chapterTitle: '',
        chapterOrder: ''
      };
      
      if (!this.newChapter.chapterTitle.trim()) {
        errors.chapterTitle = '章节标题不能为空';
        isValid = false;
      }
      
      if (!this.newChapter.chapterOrder || this.newChapter.chapterOrder < 1) {
        errors.chapterOrder = '章节顺序必须是大于0的整数';
        isValid = false;
      }
      
      this.chapterValidationErrors = errors;
      return isValid;
    },
    
    // 工具方法
    handleCancel() {
      this.isEditing = false;
      this.isAdding = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      if (this.selectedCourse) {
        this.formData = {
          courseId: this.selectedCourse.courseId,
          courseName: this.selectedCourse.courseName,
          description: this.selectedCourse.description || '',
          // 修复：取消编辑时同样需要回显学科和教师ID
          subjectId: this.selectedCourse.subjectId || '',  // 关键修复
          teacherId: this.selectedCourse.teacherId || '',  // 关键修复
          thumbnailUrl: this.selectedCourse.thumbnailUrl || ''
        };
      }
    },
    
    resetForm() {
      this.formData = {
        courseId: null,
        courseName: '',
        description: '',
        subjectId: '',
        teacherId: '',
        thumbnailUrl: ''
      };
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        courseName: '',
        subjectId: ''
      };
    },
    
    clearChapterValidationErrors() {
      this.chapterValidationErrors = {
        chapterName: '',
        orderNum: ''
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

.add-btn, .edit-btn, .delete-btn, .add-chapter-btn {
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

.add-chapter-btn {
  background-color: #2196F3;
  color: white;
}

.add-btn:hover, .edit-btn:hover, .delete-btn:hover, .add-chapter-btn:hover {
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

.form-value {
  background-color: #4C4C47;
  color: white;
  padding: 10px;
  border-radius: 6px;
  margin: 0;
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
  
  .add-btn, .edit-btn, .delete-btn, .add-chapter-btn {
    width: 100%;
  }
}
</style>