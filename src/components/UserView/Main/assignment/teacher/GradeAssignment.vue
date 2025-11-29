<template>
  <div class="grade-assignment">
    <!-- 顶部区域：标题 + 返回按钮 -->
    <div class="grade-header">
      <button 
        class="btn back-btn"
        @click="handleBack"
      >
        返回提交列表
      </button>
      <h3 class="grade-title">批改作业</h3>
    </div>

    <!-- 学生提交信息 -->
    <div class="submission-info">
      <div class="info-row">
        <span class="info-label">学生名称:</span>
        <span class="info-value">{{ submission.studentName }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">成绩:</span>
        <input 
          type="number" 
          v-model="grade" 
          class="grade-input"
          min="0" 
          max="100"
        >
      </div>
      <div class="info-row">
        <span class="info-label">评语:</span>
        <textarea 
          v-model="feedback" 
          class="feedback-input"
        ></textarea>
      </div>
      <div class="info-row">
        <span class="info-label">提交时间:</span>
        <span class="info-value">{{ formatDate(submission.submittedAt) }}</span>
      </div>
    </div>

    <!-- 提交内容 -->
    <div class="submission-content">
      <h4 class="content-title">作业内容</h4>
      <div class="content-text">{{ submission.content || '无内容' }}</div>
      
      <!-- 附件 -->
      <div v-if="submission.attachmentUrl" class="content-attachment">
        <a 
          :href="submission.attachmentUrl" 
          target="_blank"
          class="attachment-link"
        >
          查看提交的附件
        </a>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="grade-actions">
      <button 
        class="btn prev-btn"
        @click="handlePrev"
        :disabled="currentIndex <= 0"
      >
        上一个
      </button>
      <button 
        class="btn submit-btn"
        @click="handleSubmitGrade"
        :disabled="isSubmitting"
      >
        {{ isSubmitting ? '提交中...' : '提交评分' }}
      </button>
      <button 
        class="btn next-btn"
        @click="handleNext"
        :disabled="currentIndex >= submissions.length - 1"
      >
        下一个
      </button>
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

// 定义props和事件
const props = defineProps({
  submissionId: {
    type: [String, Number],
    required: true
  },
  submissions: {
    type: Array,
    required: true
  },
  currentIndex: {
    type: Number,
    required: true
  }
});

const emit = defineEmits(['back-to-submissions', 'prev-submission', 'next-submission']);

// 状态管理
const submission = ref({});
const grade = ref(null);
const feedback = ref('');
const isLoading = ref(false);
const isSubmitting = ref(false);



// 获取提交详情
const fetchSubmissionDetail = (submissionId) => {
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/assignment/submission/${submissionId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      submission.value = res.data.data;
      grade.value = res.data.data.grade || '';
      feedback.value = res.data.data.feedback || '';
    } else {
      console.error('获取提交详情失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取提交详情出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 监听submissionId变化
watch(() => props.submissionId, (newVal) => {
  if (newVal) {
    fetchSubmissionDetail(newVal);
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
  emit('back-to-submissions');
};

// 上一个
const handlePrev = () => {
  emit('prev-submission');
};

// 下一个
const handleNext = () => {
  emit('next-submission');
};

// 提交评分
const handleSubmitGrade = () => {
  if (grade.value === null || grade.value === '') {
    alert('请输入成绩');
    return;
  }
  
  isSubmitting.value = true;
  const token = localStorage.getItem('token');
  
  const data = {
    submissionId: props.submissionId,
    grade: Number(grade.value),
    feedback: feedback.value
  };
  
  axios.put('http://localhost:8080/api/assignment/gradeAssignment', data, {
    headers: { 
      'Satoken': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }).then(res => {
    if (res.data.code === 200) {
      alert('评分提交成功！');
      // 如果不是最后一个，自动跳到下一个
      if (props.currentIndex < props.submissions.length - 1) {
        handleNext();
      } else {
        handleBack();
      }
    } else {
      alert('评分提交失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('提交评分出错:', err);
    alert('评分提交失败，请稍后重试');
  }).finally(() => {
    isSubmitting.value = false;
  });
};
</script>

<style scoped>
.grade-assignment {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部区域样式 */
.grade-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.grade-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

/* 提交信息样式 */
.submission-info {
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

.grade-input {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  width: 100px;
}

.feedback-input {
  flex: 1;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  min-height: 80px;
  resize: vertical;
}

/* 提交内容样式 */
.submission-content {
  flex: 1;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}

.content-title {
  margin: 0;
  color: #5D4037;
  padding-bottom: 8px;
  border-bottom: 1px solid #E0D2B5;
}

.content-text {
  flex: 1;
  color: #5D4037;
  line-height: 1.6;
  white-space: pre-wrap;
}

.content-attachment {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #E0D2B5;
}

.attachment-link {
  color: #5D4037;
  text-decoration: none;
}

.attachment-link:hover {
  color: #D4B987;
  text-decoration: underline;
}

/* 操作按钮样式 */
.grade-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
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

.prev-btn, .next-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

.submit-btn {
  background-color: #4CAF50;
  color: white;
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