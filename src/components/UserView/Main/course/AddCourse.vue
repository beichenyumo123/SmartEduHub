<template>
  <div class="add-course-container">
    <div class="add-course-header">
      <h3 class="page-title">新增课程</h3>
    </div>

    <div class="form-container">
      <!-- 课程名称 -->
      <div class="form-item">
        <label class="form-label">课程名称 <span class="required">*</span></label>
        <input
          type="text"
          class="form-input"
          v-model="courseForm.courseName"
          placeholder="请输入课程名称"
          required
        >
      </div>

      <!-- 课程描述 -->
      <div class="form-item">
        <label class="form-label">课程描述</label>
        <textarea
          class="form-textarea"
          v-model="courseForm.description"
          placeholder="请输入课程描述"
          rows="5"
        ></textarea>
      </div>

      <!-- 所属学科（下拉框限制高度） -->
      <div class="form-item">
        <label class="form-label">所属学科 <span class="required">*</span></label>
        <div class="subject-select-container">
          <select
            class="form-select"
            v-model="courseForm.subjectId"
            required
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
          <div v-if="isLoadingSubjects" class="loading-indicator">加载中...</div>
        </div>
      </div>

      <!-- 课程封面 -->
      <div class="form-item">
        <label class="form-label">课程封面</label>
        <div class="image-upload-container">
          <div class="preview-container">
            <img
              :src="courseForm.thumbnailUrl"
              alt="课程封面预览"
              class="preview-image"
            >
            <!-- 新增上传状态指示器 -->
            <div v-if="isUploading" class="uploading-overlay">
              <div class="spinner"></div>
              <span class="uploading-text">上传中...</span>
            </div>
          </div>
          <div class="upload-controls">
            <input
              type="file"
              id="image-upload"
              class="image-upload-input"
              accept="image/*"
              @change="handleImageUpload"
              :disabled="isUploading"
            >
            <label for="image-upload" class="btn upload-btn">
              <span v-if="!isUploading">选择图片</span>
              <span v-if="isUploading">上传中...</span>
            </label>
            <p class="upload-hint">支持JPG、PNG格式，建议尺寸16:9，大小不超过5MB</p>
          </div>
        </div>
      </div>

      <!-- 提交按钮-->
      <div class="form-actions">
        <button
          class="btn submit-btn"
          @click="handleSubmit"
          :disabled="isSubmitting"
        >
          <span v-if="!isSubmitting">创建课程</span>
          <span v-if="isSubmitting">提交中...</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import {getUserIdFromToken } from '@/utils/JwtUtils';
// 用户信息相关变量（赋值由外部处理）

const teacherId = ref(getUserIdFromToken()); // 教师ID
const isUploading = ref(false);
// 表单数据
const courseForm = ref({
  courseName: '',
  description: '',
  teacherId: teacherId.value,
  subjectId: '',
  thumbnailUrl: 'https://cdn.pixabay.com/photo/2025/08/07/20/52/lighthouse-9761567_1280.png' // 默认图片
});

// 学科相关状态（无需分页）
const subjects = ref([]);
const isLoadingSubjects = ref(false);

// 提交状态
const isSubmitting = ref(false);

// 获取学科列表（无需分页参数）
const fetchSubjects = async () => {
  if (isLoadingSubjects.value) return;

  isLoadingSubjects.value = true;
  const token = localStorage.getItem('token');

  try {
    const response = await axios.get('http://localhost:8080/api/subject', {
      headers: { 'Satoken': `Bearer ${token}` }
    });

    if (response.data.code === 200 && response.data.data) {
      // 直接接收数组数据（无分页结构）
      subjects.value = response.data.data || [];
    }
  } catch (error) {
    console.error('获取学科列表失败:', error);
  } finally {
    isLoadingSubjects.value = false;
  }
};

// 处理图片上传
const handleImageUpload = async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    e.target.value = ''; // 重置输入，允许重新选择相同文件
    return;
  }

  // 验证文件大小（5MB）
  if (file.size > 10 * 1024 * 1024) {
    alert('图片大小不能超过10MB');
    e.target.value = '';
    return;
  }

  // 先显示本地预览
  const reader = new FileReader();
  reader.onload = (event) => {
    courseForm.value.thumbnailUrl = event.target.result;
  };
  reader.readAsDataURL(file);

  // 准备上传文件
  isUploading.value = true;
  const formData = new FormData();
  formData.append('file', file); // 假设后端接收的参数名为file
  
  const token = localStorage.getItem('token');

  try {
    const response = await axios.post('http://localhost:8080/upload', formData, {
      headers: {
        'Satoken': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data' // 上传文件需指定此类型
      }
    });

    if (response.data.code === 200 && response.data.data) {
      // 上传成功，更新为服务器返回的URL
      courseForm.value.thumbnailUrl = response.data.data;
      alert('图片上传成功');
    } else {
      alert('图片上传失败: ' + (response.data.msg || '未知错误'));
    }
  } catch (error) {
    console.error('图片上传失败:', error);
    alert('图片上传失败，请稍后重试');
  } finally {
    isUploading.value = false;
    e.target.value = ''; // 重置输入，允许重新选择相同文件
  }
};

// 提交表单
const handleSubmit = async () => {
  // 表单验证
  if (!courseForm.value.courseName.trim()) {
    alert('请输入课程名称');
    return;
  }

  if (!courseForm.value.subjectId) {
    alert('请选择所属学科');
    return;
  }

  isSubmitting.value = true;
  const token = localStorage.getItem('token');

  try {
    const response = await axios.post(
      'http://localhost:8080/api/course/createCourse',
      {
        ...courseForm.value,
        teacherId: teacherId.value // 确保使用最新的teacherId
      },
      {
        headers: {
          'Satoken': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.code === 200) {
      alert('课程创建成功！');
      // 重置表单
      courseForm.value = {
        courseName: '',
        description: '',
        subjectId: '',
        thumbnailUrl: 'https://cdn.pixabay.com/photo/2025/08/07/20/52/lighthouse-9761567_1280.png'
      };
    } else {
      alert('创建失败: ' + (response.data.msg || '未知错误'));
    }
  } catch (error) {
    console.error('创建课程失败:', error);
    alert('创建课程失败，请稍后重试');
  } finally {
    isSubmitting.value = false;
  }
};

// 监听teacherId变化，同步到表单
watch(teacherId, (newVal) => {
  courseForm.value.teacherId = newVal;
});

// 组件挂载时获取所有学科
onMounted(() => {
  fetchSubjects();
});
</script>

<style scoped>
.add-course-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-color: #FCF9F2;
  overflow-y: auto;
}

.add-course-header {
  padding: 12px 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

.form-container {
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  padding: 24px;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

.form-item {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #5D4037;
}

.required {
  color: #e53e3e;
}

.form-input, .form-select, .form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #E0D2B5;
  border-radius: 8px;
  font-size: 14px;
  color: #5D4037;
  box-sizing: border-box;
  transition: border-color 0.3s ease;
}

.form-input:focus, .form-select:focus, .form-textarea:focus {
  outline: none;
  border-color: #D4B987;
}

.form-textarea {
  resize: vertical;
}

/* 学科下拉框样式（限制高度） */
.subject-select-container {
  position: relative;
}

.form-select {
  /* 限制下拉框高度为200px，超出部分滚动 */
  max-height: 200px;
  overflow-y: auto;
  height: 40px; /* 输入框高度 */
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235D4037' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  padding-right: 36px;
}

/* 下拉选项样式 */
.form-select option {
  padding: 8px 12px;
  background-color: #FFFFFF;
  color: #5D4037;
}

.form-select option:hover {
  background-color: #F5E8C7;
}

.loading-indicator {
  position: absolute;
  right: 40px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  color: #8D6E63;
}

/* 图片上传区域 */
.image-upload-container {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.preview-container {
  width: 200px;
  height: 120px;
  border-radius: 8px;
  overflow: hidden;
  background-color: #F5E8C7;
  flex-shrink: 0;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.image-upload-input {
  display: none;
}

.upload-hint {
  margin: 0;
  font-size: 12px;
  color: #8D6E63;
}

/* 按钮区域 */
.form-actions {
  margin-top: 30px;
  display: flex;
  justify-content: flex-end;
}

.btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 6px rgba(0, 0, 0, 0.05);
}

.btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.1);
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.upload-btn {
  background-color: #D4B987;
  color: #5D4037;
  display: inline-block;
  text-align: center;
}

.submit-btn {
  background-color: #4CAF50;
  color: white;
}

.submit-btn:disabled {
  background-color: #a5d6a7;
}
</style>
