<template>
  <div class="action-container">
    <!-- 操作按钮区域 -->
    <div class="action-buttons" v-if="selectedChapter">
      <button class="edit-btn" @click="handleEdit">编辑</button>
      <button class="delete-btn" @click="handleDelete">删除</button>
      <button class="add-material-btn" @click="handleAddMaterial">新增资料</button>
    </div>
    
    <!-- 章节编辑表单 -->
    <div class="form-container" v-if="isEditing">
      <h3>编辑章节</h3>
      
      <form @submit.prevent="handleSubmitEdit">
        <!-- 章节ID -->
        <div class="form-group">
          <label>章节ID</label>
          <p class="form-value">{{ formData.chapterId }}</p>
        </div>
        
        <!-- 所属课程 - 带搜索功能的下拉框 -->
        <div class="form-group">
          <label for="courseId">所属课程 <span class="required">*</span></label>
          <div class="searchable-select">
            <input 
              type="text" 
              v-model="searchCourseQuery"
              placeholder="搜索课程..." 
              class="searchable-select-input"
            >
            <select 
              id="courseId" 
              v-model="formData.courseId"
              class="form-input select-input"
              :class="{ 'invalid': validationErrors.courseId }"
              @change="validateCourseSelection"
            >
              <option value="">请选择课程</option>
              <option 
                v-for="course in filteredCourses" 
                :key="course.courseId"
                :value="course.courseId.toString()"
              >
                {{ course.courseName }}
              </option>
            </select>
          </div>
          <span class="error-message" v-if="validationErrors.courseId">{{ validationErrors.courseId }}</span>
        </div>
        
        <!-- 章节标题 -->
        <div class="form-group">
          <label for="chapterTitle">章节标题 <span class="required">*</span></label>
          <input 
            type="text" 
            id="chapterTitle" 
            v-model="formData.chapterTitle" 
            class="form-input"
            :class="{ 'invalid': validationErrors.chapterTitle }"
          >
          <span class="error-message" v-if="validationErrors.chapterTitle">{{ validationErrors.chapterTitle }}</span>
        </div>
        
        <!-- 章节顺序 -->
        <div class="form-group">
          <label for="chapterOrder">章节顺序 <span class="required">*</span></label>
          <input 
            type="number" 
            id="chapterOrder" 
            v-model.number="formData.chapterOrder" 
            class="form-input"
            :class="{ 'invalid': validationErrors.chapterOrder }"
            min="1"
          >
          <span class="error-message" v-if="validationErrors.chapterOrder">{{ validationErrors.chapterOrder }}</span>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">提交</button>
          <button type="button" class="cancel-btn" @click="handleCancelEdit">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 新增资料表单 -->
    <div class="form-container" v-if="showAddMaterialForm">
      <h3>新增资料</h3>
      
      <form @submit.prevent="submitAddMaterial">
        <!-- 所属章节 -->
        <div class="form-group">
          <label>所属章节</label>
          <p class="form-value">{{ selectedChapter.chapterTitle }}</p>
        </div>
        
        <!-- 资料类型 -->
        <div class="form-group">
          <label for="materialType">资料类型 <span class="required">*</span></label>
          <input 
            type="text" 
            id="materialType" 
            v-model="newMaterial.materialType" 
            class="form-input"
            :class="{ 'invalid': materialValidationErrors.materialType }"
            placeholder="例如: pdf, doc, video"
          >
          <span class="error-message" v-if="materialValidationErrors.materialType">{{ materialValidationErrors.materialType }}</span>
        </div>
        
        <!-- 资料标题 -->
        <div class="form-group">
          <label for="title">资料标题 <span class="required">*</span></label>
          <input 
            type="text" 
            id="title" 
            v-model="newMaterial.title" 
            class="form-input"
            :class="{ 'invalid': materialValidationErrors.title }"
          >
          <span class="error-message" v-if="materialValidationErrors.title">{{ materialValidationErrors.title }}</span>
        </div>
        
        <!-- 资料链接 -->
        <div class="form-group">
          <label for="url">资料链接 <span class="required">*</span></label>
          <input 
            type="text" 
            id="url" 
            v-model="newMaterial.url" 
            class="form-input"
            :class="{ 'invalid': materialValidationErrors.url }"
            placeholder="资料的URL地址"
          >
          <span class="error-message" v-if="materialValidationErrors.url">{{ materialValidationErrors.url }}</span>
        </div>
        
        <div class="form-actions">
          <button type="submit" class="submit-btn">保存</button>
          <button type="button" class="cancel-btn" @click="cancelAddMaterial">取消</button>
        </div>
      </form>
    </div>
    
    <!-- 操作结果提示 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>处理中...</p>
    </div>
    
    <!-- 初始状态提示 -->
    <div class="initial-state" v-if="!selectedChapter && !isEditing && !showAddMaterialForm && !resultMessage && !loading">
      <p>请从左侧列表选择一个章节进行操作。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'ChapterManagementAction',
  props: {
    selectedChapter: {
      type: Object,
      default: null
    },
    courses: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      // 章节编辑相关状态
      isEditing: false,
      loading: false,
      resultMessage: '',
      resultType: '',
      searchCourseQuery: '',
      formData: {
        chapterId: null,
        courseId: '',
        chapterTitle: '',
        chapterOrder: 1
      },
      validationErrors: {
        courseId: '',
        chapterTitle: '',
        chapterOrder: ''
      },
      
      // 资料相关状态
      showAddMaterialForm: false,
      newMaterial: {
        materialType: '',
        title: '',
        url: ''
      },
      materialValidationErrors: {
        materialType: '',
        title: '',
        url: ''
      }
    };
  },
  computed: {
    // 过滤课程列表，实现下拉框搜索功能
    filteredCourses() {
      if (!this.searchCourseQuery.trim()) {
        return this.courses;
      }
      const query = this.searchCourseQuery.toLowerCase();
      return this.courses.filter(course => 
        course.courseName.toLowerCase().includes(query)
      );
    }
  },
  watch: {
    selectedChapter(newVal) {
      if (newVal) {
        // 关键修复：确保courseId转换为字符串，与下拉框选项值类型匹配
        this.formData = {
          chapterId: newVal.chapterId,
          courseId: newVal.courseId ? newVal.courseId.toString() : '',
          chapterTitle: newVal.chapterTitle || '',
          chapterOrder: newVal.chapterOrder || 1
        };
      } else {
        this.isEditing = false;
        this.showAddMaterialForm = false;
      }
    }
  },
  methods: {
    // 章节编辑相关方法
    handleEdit() {
      this.isEditing = true;
      this.showAddMaterialForm = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      // 重置搜索框
      this.searchCourseQuery = '';
    },
    
    async handleDelete() {
      if (this.selectedChapter) {
        const confirmDelete = confirm(`确定要删除章节 ${this.selectedChapter.chapterTitle} 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/chapter/delete/${this.selectedChapter.chapterId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `章节 ${this.selectedChapter.chapterTitle} 已成功删除`;
              this.resultType = 'success';
              this.$emit('chapter-deleted', this.selectedChapter.chapterId);
              this.isEditing = false;
              this.$emit('refresh-chapters');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除章节出错:', error);
            this.resultMessage = '网络错误，无法删除章节';
            this.resultType = 'error';
          } finally {
            this.loading = false;
          }
        }
      }
    },
    
    async handleSubmitEdit() {
      this.clearResultMessage();
      this.clearValidationErrors();
      
      if (!this.validateEditForm()) {
        return;
      }
      
      this.loading = true;
      
      try {
        // 构造更新数据，确保courseId转换为数字类型
        const updateData = {
          chapterId: this.formData.chapterId,
          courseId: parseInt(this.formData.courseId, 10),
          chapterTitle: this.formData.chapterTitle.trim(),
          chapterOrder: this.formData.chapterOrder
        };

        const response = await axios.put(
          'http://localhost:8080/api/management/chapter/update',
          updateData
        );
        
        if (response.data.code === 200) {
          // 找到更新后的课程名称
          const updatedCourse = this.courses.find(c => c.courseId === updateData.courseId);
          
          this.resultMessage = `章节 ${updateData.chapterTitle} 更新成功`;
          this.resultType = 'success';
          this.$emit('chapter-updated', {
            ...updateData,
            courseName: updatedCourse ? updatedCourse.courseName : ''
          });
          this.isEditing = false;
          this.$emit('refresh-chapters');
        } else {
          this.resultMessage = `更新失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('更新章节出错:', error);
        this.resultMessage = '网络错误，无法更新章节';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    handleCancelEdit() {
      this.isEditing = false;
      this.clearValidationErrors();
      if (this.selectedChapter) {
        this.formData = {
          chapterId: this.selectedChapter.chapterId,
          courseId: this.selectedChapter.courseId ? this.selectedChapter.courseId.toString() : '',
          chapterTitle: this.selectedChapter.chapterTitle || '',
          chapterOrder: this.selectedChapter.chapterOrder || 1
        };
      }
    },
    
    // 资料相关方法
    handleAddMaterial() {
      this.showAddMaterialForm = true;
      this.isEditing = false;
      this.clearResultMessage();
      this.clearMaterialValidationErrors();
      this.newMaterial = {
        materialType: '',
        title: '',
        url: ''
      };
    },
    
    async submitAddMaterial() {
      this.clearResultMessage();
      this.clearMaterialValidationErrors();
      
      if (!this.validateMaterialForm()) {
        return;
      }
      
      if (!this.selectedChapter || !this.selectedChapter.chapterId) {
        this.resultMessage = '未选择章节';
        this.resultType = 'error';
        return;
      }
      
      this.loading = true;
      
      try {
        const chapterId = this.selectedChapter.chapterId;
        const response = await axios.post(
          `http://localhost:8080/api/management/chapter/insertMaterial/${chapterId}`,
          this.newMaterial
        );
        
        if (response.data.code === 200) {
          this.resultMessage = '资料添加成功';
          this.resultType = 'success';
          this.showAddMaterialForm = false;
          this.$emit('material-added');
        } else {
          this.resultMessage = `添加失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('添加资料出错:', error);
        this.resultMessage = '网络错误，无法添加资料';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    cancelAddMaterial() {
      this.showAddMaterialForm = false;
      this.clearMaterialValidationErrors();
    },
    
    // 验证方法
    validateEditForm() {
      let isValid = true;
      const errors = {
        courseId: '',
        chapterTitle: '',
        chapterOrder: ''
      };
      
      if (!this.formData.courseId) {
        errors.courseId = '请选择所属课程';
        isValid = false;
      }
      
      if (!this.formData.chapterTitle.trim()) {
        errors.chapterTitle = '章节标题不能为空';
        isValid = false;
      }
      
      if (!this.formData.chapterOrder || this.formData.chapterOrder < 1) {
        errors.chapterOrder = '章节顺序必须是大于0的整数';
        isValid = false;
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
    validateCourseSelection() {
      // 单独验证课程选择
      const error = this.formData.courseId ? '' : '请选择所属课程';
      this.validationErrors = {
        ...this.validationErrors,
        courseId: error
      };
      return !error;
    },
    
    validateMaterialForm() {
      let isValid = true;
      const errors = {
        materialType: '',
        title: '',
        url: ''
      };
      
      if (!this.newMaterial.materialType.trim()) {
        errors.materialType = '资料类型不能为空';
        isValid = false;
      }
      
      if (!this.newMaterial.title.trim()) {
        errors.title = '资料标题不能为空';
        isValid = false;
      }
      
      if (!this.newMaterial.url.trim()) {
        errors.url = '资料链接不能为空';
        isValid = false;
      }
      
      this.materialValidationErrors = errors;
      return isValid;
    },
    
    // 工具方法
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        courseId: '',
        chapterTitle: '',
        chapterOrder: ''
      };
    },
    
    clearMaterialValidationErrors() {
      this.materialValidationErrors = {
        materialType: '',
        title: '',
        url: ''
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

.edit-btn, .delete-btn, .add-material-btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.edit-btn {
  background-color: #4CAF50;
  color: white;
}

.delete-btn {
  background-color: #C14953;
  color: white;
}

.add-material-btn {
  background-color: #2196F3;
  color: white;
}

.edit-btn:hover, .delete-btn:hover, .add-material-btn:hover {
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

.searchable-select {
  position: relative;
}

.searchable-select-input {
  width: 100%;
  margin-bottom: 5px;
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 13px;
  box-sizing: border-box;
}

.select-input {
  width: 100%;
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
  
  .edit-btn, .delete-btn, .add-material-btn {
    width: 100%;
  }
}
</style>