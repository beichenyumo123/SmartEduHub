<template>
  <div class="submission-list">
    <!-- 顶部区域：标题 + 返回按钮 -->
    <div class="submission-header">
      <button 
        class="btn back-btn"
        @click="handleBack"
      >
        返回作业列表
      </button>
      <h3 class="submission-title">作业提交列表</h3>
    </div>

    <!-- 提交表格 -->
    <div class="submission-table-container">
      <table class="submission-table">
        <thead>
          <tr>
            <th>学生名称</th>
            <th>成绩</th>
            <th>评语</th>
            <th>提交时间</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="(submission, index) in submissionList" 
            :key="submission.submissionId"
            @click="handleSelectSubmission(submission.submissionId, index)"
            class="table-row"
          >
            <td>{{ submission.studentName }}</td>
            <td>{{ submission.grade !== null ? submission.grade : '未批改' }}</td>
            <td>{{ submission.feedback || '-' }}</td>
            <td>{{ formatDate(submission.submittedAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 空列表提示 -->
    <div v-if="submissionList.length === 0 && !isLoading" class="empty-tip">
      暂无提交数据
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
  assignmentId: {
    type: [String, Number],
    required: true
  }
});

const emit = defineEmits(['select-submission', 'back-to-list']);

// 状态管理
const submissionList = ref([]);
const isLoading = ref(false);
// 获取提交列表
const fetchSubmissionList = (assignmentId) => {
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/assignment/submissionList/${assignmentId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      submissionList.value = res.data.data.items || [];
      console.log('获取提交列表成功:', submissionList.value);
    } else {
      console.error('获取提交列表失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取提交列表出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 监听assignmentId变化
watch(() => props.assignmentId, (newVal) => {
  if (newVal) {
    console.log('assignmentId变化:', newVal);
    fetchSubmissionList(newVal);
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

// 选择提交
const handleSelectSubmission = (submissionId, index) => {
  emit('select-submission', submissionId, submissionList.value, index);
};
</script>

<style scoped>
.submission-list {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部区域样式 */
.submission-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.submission-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

/* 表格样式 */
.submission-table-container {
  flex: 1;
  overflow-y: auto;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  padding: 16px;
}

.submission-table {
  width: 100%;
  border-collapse: collapse;
}

.submission-table th,
.submission-table td {
  padding: 12px 8px;
  text-align: left;
  border-bottom: 1px solid #E0D2B5;
}

.submission-table th {
  color: #5D4037;
  font-weight: bold;
  background-color: #F8F1E0;
}

.table-row {
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.table-row:hover {
  background-color: #FCF9F2;
}

/* 提示信息样式 */
.empty-tip, .loading-tip {
  text-align: center;
  padding: 20px;
  color: #8D6E63;
  font-size: 14px;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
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

.back-btn {
  background-color: #D4B987;
  color: #5D4037;
}
</style>