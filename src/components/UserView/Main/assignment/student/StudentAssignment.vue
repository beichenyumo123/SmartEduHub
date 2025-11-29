<template>
  <div class="student-assignment">
    <!-- 顶部区域：标题 + 返回按钮 -->
    <div class="assignment-header">
      <button 
        class="btn back-btn"
        @click="handleBack"
      >
        返回作业列表
      </button>
      <h3 class="assignment-title">作业作答</h3>
    </div>

    <!-- 作业信息 -->
    <div class="assignment-info">
      <div class="info-row">
        <span class="info-label">作业标题:</span>
        <span class="info-value">{{ assignment.title }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">作业详情:</span>
        <span class="info-value">{{ assignment.description }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">截止日期:</span>
        <span class="info-value">{{ formatDate(assignment.deadline) }}</span>
      </div>
      <div class="info-row" v-if="assignment.attachmentUrl">
        <span class="info-label">作业附件:</span>
        <a 
          :href="assignment.attachmentUrl" 
          target="_blank"
          class="attachment-link"
        >
          查看附件
        </a>
      </div>
    </div>

    <!-- 作答区域 -->
    <div class="answer-area">
      <h4 class="answer-title">我的答案</h4>
      <textarea 
        v-model="answerContent" 
        class="answer-input"
        placeholder="请输入你的答案..."
        :disabled="isSubmitted"
      ></textarea>
      
      <!-- 提交附件 -->
      <div class="attachment-area">
        <button 
          class="btn attachment-btn"
          @click="handleSelectFile"
          :disabled="isSubmitted || assignment.isExpired"
        >
          提交附件
        </button>
        <span v-if="selectedFileName" class="file-name">{{ selectedFileName }}</span>
        <span v-if="assignment.attachmentUrl && isSubmitted" class="submitted-file">
          已提交附件: <a :href="assignment.attachmentUrl" target="_blank">查看</a>
        </span>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="answer-actions">
      <button 
        class="btn submit-btn"
        @click="handleSubmitAnswer"
        :disabled="isSubmitting || isSubmitted || assignment.isExpired"
      >
        {{ isSubmitting ? '提交中...' : '提交作业' }}
      </button>
    </div>

    <!-- 已提交提示 -->
    <div v-if="isSubmitted || assignment.isExpired" class="submitted-tip">
      <span v-if="assignment.isExpired">作业已经截止，无法修改</span>
      <span v-else-if="isSubmitted">该作业已提交，无法修改</span>
    </div>

    <!-- 加载提示 -->
    <div v-if="isLoading" class="loading-tip">
      加载中...
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';

// 定义props和事件
const props = defineProps({
  assignmentId: {
    type: [String, Number],
    required: true
  }
});

const emit = defineEmits(['back-to-list']);

// 状态管理
const assignment = ref({});
const answerContent = ref('');
const selectedFileName = ref('');
const isLoading = ref(false);
const isSubmitting = ref(false);
const userInfo = getUserInfo();
const fileInputRef = ref(null);
const isSubmitted = ref(false);

// 获取作业详情
const fetchAssignmentDetail = (assignmentId) => {
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  // 假设获取学生作业详情接口
  axios.get(`http://localhost:8080/api/assignment/detail/${assignmentId}`, {
    params: {
      userId: userInfo.userId
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      assignment.value = res.data.data;
      console.log('获取作业详情成功:', assignment.value);
      // 如果已提交，加载已提交的内容
      axios.get(`http://localhost:8080/api/assignment/detail`, {
        params: {
          assignmentId: assignmentId,
          studentId: userInfo.userId
        },
        headers: { 
          'Satoken': `Bearer ${token}` 
        }
      }).then(res => {
        if (res.data.code === 200 && res.data.data) {
          answerContent.value = res.data.data.content || '';
          console.log('已提交内容:', answerContent.value);
          isSubmitted.value = true;
        } else {
          answerContent.value = '';
        }
      }).catch(err => {
        console.error('获取已提交内容出错:', err);
        answerContent.value = '';
      });
      // if (res.data.data.content!== undefined && res.data.data.content !== null) {
      //   answerContent.value = res.data.data.content || '';
      //   console.log('已提交内容:', answerContent.value);
      // } else {
      //   answerContent.value = '';
      // }
    } else {
      console.error('获取作业详情失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取作业详情出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};
// 监听assignmentId变化
watch(() => props.assignmentId, (newVal) => {
  if (newVal) {
    fetchAssignmentDetail(newVal);
  }
}, { immediate: true });
// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString();
};

// 返回
const handleBack = () => {
  emit('back-to-list');
};

// 选择文件
const handleSelectFile = () => {
  // 创建隐藏的文件输入框
  if (!fileInputRef.value) {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    input.onchange = (e) => {
      if (e.target.files && e.target.files[0]) {
        selectedFileName.value = e.target.files[0].name;
        // 这里可以处理文件上传逻辑，暂时保留
      }
    };
    document.body.appendChild(input);
    fileInputRef.value = input;
  }
  fileInputRef.value.click();
};

// 提交答案
const handleSubmitAnswer = () => {
  if (!answerContent.value.trim()) {
    alert('请输入答案内容');
    return;
  }
  
  isSubmitting.value = true;
  const token = localStorage.getItem('token');
  
  // 假设提交作业接口
  const data = {
    assignmentId: props.assignmentId,
    studentId: userInfo.userId,
    content: answerContent.value,
    // 附件处理暂不实现
    attachmentUrl: selectedFileName.value ? 'temp-url' : null
  };
  
  axios.post('http://localhost:8080/api/assignment/submitAssignment', data, {
    headers: { 
      'Satoken': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }).then(res => {
    if (res.data.code === 200) {
      alert('作业提交成功！');
      isSubmitted.value = true;
      emit('back-to-list');
    } else {
      alert('作业提交失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('提交作业出错:', err);
    alert('作业提交失败，请稍后重试');
  }).finally(() => {
    isSubmitting.value = false;
  });
};
</script>

<style scoped>
.student-assignment {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部区域样式 */
.assignment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.assignment-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

/* 作业信息样式 */
.assignment-info {
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.info-label {
  font-weight: bold;
  color: #5D4037;
  min-width: 100px;
}

.info-value {
  flex: 1;
  color: #6D4C41;
}

.attachment-link {
  color: #5D4037;
  text-decoration: none;
}

.attachment-link:hover {
  color: #D4B987;
  text-decoration: underline;
}

/* 作答区域样式 */
.answer-area {
  flex: 1;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.answer-title {
  margin: 0;
  color: #5D4037;
  padding-bottom: 8px;
  border-bottom: 1px solid #E0D2B5;
}

.answer-input {
  flex: 1;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  resize: none;
  outline: none;
  color: #5D4037;
  font-family: inherit;
}

.attachment-area {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 8px;
}

.file-name {
  color: #6D4C41;
  font-size: 14px;
}

.submitted-file {
  color: #6D4C41;
  font-size: 14px;
}

/* 操作按钮样式 */
.answer-actions {
  display: flex;
  justify-content: center;
  padding: 16px;
}

/* 按钮样式 */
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

.back-btn {
  background-color: #D4B987;
  color: #5D4037;
}

.attachment-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

.submit-btn {
  background-color: #4CAF50;
  color: white;
  padding: 10px 24px;
  font-size: 16px;
}

/* 已提交提示 */
.submitted-tip {
  text-align: center;
  padding: 12px;
  color: #8D6E63;
  font-size: 14px;
  background-color: #FFF8E1;
  border-radius: 8px;
  margin-bottom: 16px;
}

/* 加载提示样式 */
.loading-tip {
  text-align: center;
  padding: 20px;
  color: #8D6E63;
  font-size: 14px;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>