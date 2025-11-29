<template>
  <div class="action-container">
    <!-- 操作按钮区域 -->
    <div class="action-buttons" v-if="!loading">
      <template v-if="selectedMaterial">
        <button class="edit-btn" @click="handleEdit">编辑</button>
        <button class="delete-btn" @click="handleDelete">删除</button>
      </template>
      <template v-else>
        <p class="no-selection">请从左侧列表选择一个资料进行操作</p>
      </template>
    </div>
    
    <!-- 资料编辑表单区域 -->
    <div class="form-container" v-if="isEditing">
      <h3>编辑资料</h3>
      
      <form @submit.prevent="handleSubmit">
        <!-- 资料ID - 仅编辑时显示 -->
        <div class="form-group">
          <label>资料ID</label>
          <p class="form-value">{{ formData.materialId }}</p>
        </div>
        
        <!-- 所属章节 -->
        <div class="form-group">
          <label for="chapterId">所属章节 <span class="required">*</span></label>
          <select 
            id="chapterId" 
            v-model="formData.chapterId"
            class="form-input"
            :class="{ 'invalid': validationErrors.chapterId }"
          >
            <option value="">请选择章节</option>
            <option 
              v-for="chapter in chapters" 
              :key="chapter.chapterId"
              :value="chapter.chapterId"
            >
              {{ chapter.chapterTitle }}
            </option>
          </select>
          <span class="error-message" v-if="validationErrors.chapterId">{{ validationErrors.chapterId }}</span>
        </div>
        
        <!-- 资料类型 -->
        <div class="form-group">
          <label for="materialType">资料类型 <span class="required">*</span></label>
          <input 
            type="text" 
            id="materialType" 
            v-model="formData.materialType" 
            class="form-input"
            :class="{ 'invalid': validationErrors.materialType }"
            placeholder="如: pdf, ppt, doc等"
          >
          <span class="error-message" v-if="validationErrors.materialType">{{ validationErrors.materialType }}</span>
        </div>
        
        <!-- 资料标题 -->
        <div class="form-group">
          <label for="title">资料标题 <span class="required">*</span></label>
          <input 
            type="text" 
            id="title" 
            v-model="formData.title" 
            class="form-input"
            :class="{ 'invalid': validationErrors.title }"
          >
          <span class="error-message" v-if="validationErrors.title">{{ validationErrors.title }}</span>
        </div>
        
        <!-- 资料链接 -->
        <div class="form-group">
          <label for="url">资料链接</label>
          <input 
            type="text" 
            id="url" 
            v-model="formData.url" 
            class="form-input"
            placeholder="资料的URL地址"
          >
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
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingChapters">
      <p>
        {{ loading ? '处理中...' : '加载章节列表中...' }}
      </p>
    </div>
    
    <!-- 初始状态提示 -->
    <div class="initial-state" v-if="!selectedMaterial && !isEditing && !resultMessage && !loading && !loadingChapters">
      <p>请从左侧列表选择一个资料进行编辑或删除操作。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'MaterialManagementAction',
  props: {
    selectedMaterial: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      // 资料相关状态
      isEditing: false,
      resultMessage: '',
      resultType: '',
      loading: false,
      loadingChapters: false,
      chapters: [],
      formData: {
        materialId: null,
        chapterId: '',
        materialType: '',
        title: '',
        url: ''
      },
      validationErrors: {
        chapterId: '',
        materialType: '',
        title: ''
      }
    };
  },
  watch: {
    selectedMaterial(newVal) {
      if (newVal) {
        this.formData = {
          materialId: newVal.materialId,
          chapterId: newVal.chapterId,
          materialType: newVal.materialType || '',
          title: newVal.title || '',
          url: newVal.url || ''
        };
      } else {
        this.isEditing = false;
      }
    }
  },
  mounted() {
    // 加载章节数据
    this.fetchChapters();
  },
  methods: {
    // 资料相关方法
    handleEdit() {
      this.isEditing = true;
      this.clearResultMessage();
      this.clearValidationErrors();
    },
    
    async handleDelete() {
      if (this.selectedMaterial) {
        const confirmDelete = confirm(`确定要删除资料 "${this.selectedMaterial.title}" 吗？此操作不可恢复！`);
        if (confirmDelete) {
          this.clearResultMessage();
          this.loading = true;
          
          try {
            const response = await axios.delete(
              `http://localhost:8080/api/management/material/delete/${this.selectedMaterial.materialId}`
            );
            
            if (response.data.code === 200) {
              this.resultMessage = `资料 "${this.selectedMaterial.title}" 已成功删除`;
              this.resultType = 'success';
              this.$emit('material-deleted', this.selectedMaterial.materialId);
              this.isEditing = false;
              this.$emit('refresh-materials');
            } else {
              this.resultMessage = `删除失败: ${response.data.msg || '未知错误'}`;
              this.resultType = 'error';
            }
          } catch (error) {
            console.error('删除资料出错:', error);
            this.resultMessage = '网络错误，无法删除资料';
            this.resultType = 'error';
          } finally {
            this.loading = false;
          }
        }
      }
    },
    
    async handleSubmit() {
      this.clearResultMessage();
      this.clearValidationErrors();
      
      if (!this.validateForm()) {
        return;
      }
      
      this.loading = true;
      
      try {
        // 编辑资料 - 确保包含materialId
        const updateData = {
          materialId: this.formData.materialId, // 必须包含资料ID
          chapterId: Number(this.formData.chapterId),
          materialType: this.formData.materialType.trim(),
          title: this.formData.title.trim(),
          url: this.formData.url.trim() || ''
        };

        const response = await axios.put(
          'http://localhost:8080/api/management/material/update',
          updateData
        );
        
        if (response.data.code === 200) {
          this.resultMessage = `资料 "${updateData.title}" 更新成功`;
          this.resultType = 'success';
          
          // 查找更新后的章节标题
          const updatedChapter = this.chapters.find(
            chapter => chapter.chapterId === updateData.chapterId
          );
          
          this.$emit('material-updated', {
            ...updateData,
            chapterTitle: updatedChapter ? updatedChapter.chapterTitle : ''
          });
          this.isEditing = false;
          this.$emit('refresh-materials');
        } else {
          this.resultMessage = `更新失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('提交资料数据出错:', error);
        this.resultMessage = '网络错误，无法提交资料数据';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    // 获取章节列表
    async fetchChapters() {
      this.loadingChapters = true;
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/chapter/selectAll');
        
        if (response.data.code === 200) {
          this.chapters = response.data.data || [];
        } else {
          console.error('获取章节列表失败:', response.data.msg);
        }
      } catch (error) {
        console.error('获取章节列表出错:', error);
      } finally {
        this.loadingChapters = false;
      }
    },
    
    // 验证方法
    validateForm() {
      let isValid = true;
      const errors = {
        chapterId: '',
        materialType: '',
        title: ''
      };
      
      if (!this.formData.chapterId) {
        errors.chapterId = '请选择所属章节';
        isValid = false;
      }
      
      if (!this.formData.materialType.trim()) {
        errors.materialType = '资料类型不能为空';
        isValid = false;
      }
      
      if (!this.formData.title.trim()) {
        errors.title = '资料标题不能为空';
        isValid = false;
      }
      
      this.validationErrors = errors;
      return isValid;
    },
    
    // 工具方法
    handleCancel() {
      this.isEditing = false;
      this.clearResultMessage();
      this.clearValidationErrors();
      if (this.selectedMaterial) {
        this.formData = {
          materialId: this.selectedMaterial.materialId,
          chapterId: this.selectedMaterial.chapterId,
          materialType: this.selectedMaterial.materialType || '',
          title: this.selectedMaterial.title || '',
          url: this.selectedMaterial.url || ''
        };
      }
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
    },
    
    clearValidationErrors() {
      this.validationErrors = {
        chapterId: '',
        materialType: '',
        title: ''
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
  align-items: center;
}

.edit-btn, .delete-btn {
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

.edit-btn:hover, .delete-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.no-selection {
  color: rgba(255, 255, 255, 0.6);
  font-style: italic;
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
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.form-group label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.required {
  color: #C14953;
}

.form-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px;
  border-radius: 6px;
}

.form-input.invalid {
  border-color: #C14953;
}

.form-value {
  background-color: rgba(0, 0, 0, 0.2);
  padding: 8px 12px;
  border-radius: 6px;
  margin: 0;
  color: rgba(255, 255, 255, 0.7);
}

.error-message {
  color: #C14953;
  font-size: 12px;
  min-height: 16px;
}

.form-actions {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.submit-btn, .cancel-btn {
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.submit-btn {
  background-color: #848FA5;
  color: white;
  border: none;
  flex: 1;
}

.cancel-btn {
  background-color: transparent;
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
  flex: 1;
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
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.7);
  padding: 20px;
}

.initial-state {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  color: rgba(255, 255, 255, 0.5);
  text-align: center;
  padding: 20px;
}
</style>