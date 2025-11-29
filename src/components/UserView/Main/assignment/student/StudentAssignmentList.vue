<template>
  <div class="assignment-list-container">
    <!-- 顶部区域：标题 + 筛选 -->
    <div class="assignment-header">
      <h3 class="assignment-title">我的作业</h3>
      <div class="filter-area">
        <select 
          class="filter-select" 
          v-model="selectedCourseId" 
          @change="handleCourseFilter"
        >
          <option value="">全部课程</option>
          <option 
            v-for="course in uniqueCourses" 
            :key="course.courseId"
            :value="course.courseId"
          >
            {{ course.courseName }}
          </option>
        </select>
        <select 
          class="filter-select" 
          v-model="submissionStatus" 
          @change="handleStatusFilter"
        >
          <option value="">全部作业</option>
          <option value="submitted">已提交</option>
          <option value="unsubmitted">未提交</option>
        </select>
      </div>
    </div>

    <!-- 作业列表 -->
    <div class="assignment-cards">
      <div 
        v-for="assignment in filteredAssignments" 
        :key="assignment.assignmentId"
        class="assignment-card"
        @click="handleClickAssignment(assignment.assignmentId)"
      >
        <div class="assignment-header-info">
          <h4 class="assignment-title-text">{{ assignment.assignmentTitle }}</h4>
          <span 
            class="status-tag"
            :class="{
              'submitted': assignment.isSubmitted,
              'unsubmitted': !assignment.isSubmitted
            }"
          >
            {{ assignment.isSubmitted ? '已提交' : '未提交' }}
          </span>
        </div>
        
        <p class="assignment-course">课程：{{ assignment.courseName }}</p>
        <p class="assignment-description">{{ assignment.assignmentDescription }}</p>
        
        <div class="assignment-meta">
          <div class="meta-item">
            <i class="far fa-calendar-alt"></i>
            <span>截止日期：{{ formatDate(assignment.deadline) }}</span>
          </div>
          <div class="meta-item" v-if="assignment.isSubmitted">
            <i class="far fa-clock"></i>
            <span>提交时间：{{ formatDate(assignment.submittedAt) }}</span>
          </div>
          <div class="meta-item" v-if="assignment.grade !== null">
            <i class="fas fa-grade"></i>
            <span>成绩：{{ assignment.grade }}</span>
          </div>
        </div>
        
        <div class="assignment-actions">
          <a 
            v-if="assignment.attachmentUrl" 
            :href="assignment.attachmentUrl" 
            target="_blank"
            class="action-btn view-btn"
          >
            <i class="fas fa-file-alt"></i> 查看附件
          </a>
          <button 
            class="action-btn submit-btn"
            v-if="!assignment.isSubmitted && !isPastDeadline(assignment.deadline)"
            @click="handleSubmitAssignment(assignment.assignmentId)"
          >
            <i class="fas fa-upload"></i> 提交作业
          </button>
          <button 
            class="action-btn submit-btn disabled"
            v-if="!assignment.isSubmitted && isPastDeadline(assignment.deadline)"
            disabled
          >
            <i class="fas fa-exclamation-triangle"></i> 已逾期
          </button>
        </div>
      </div>
    </div>

    <!-- 分页控件 -->
    <div class="pagination" v-if="totalPages > 1">
      <button 
        class="btn page-btn"
        @click="changePage(pageNum - 1)"
        :disabled="pageNum <= 1"
      >
        上一页
      </button>
      <span class="page-info">
        第 {{ pageNum }} / {{ totalPages }} 页
      </span>
      <button 
        class="btn page-btn"
        @click="changePage(pageNum + 1)"
        :disabled="pageNum >= totalPages"
      >
        下一页
      </button>
    </div>

    <!-- 空列表提示 -->
    <div v-if="filteredAssignments.length === 0 && !isLoading" class="empty-tip">
      暂无作业数据
    </div>

    <!-- 加载提示 -->
    <div v-if="isLoading" class="loading-tip">
      加载中...
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';

// 状态管理
const assignments = ref([]);
const isLoading = ref(false);
const pageNum = ref(1);
const pageSize = ref(10);
const total = ref(0);
const totalPages = ref(0);
const selectedCourseId = ref('');
const submissionStatus = ref('');

const userInfo = getUserInfo();
const userId = userInfo.userId;
const emit = defineEmits(['select-assignment']);  // 定义触发的事件

// 获取作业列表
const fetchAssignments = () => {
  if (!userId) return;
  
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/assignment/student/${userId}`, {
    params: {
      pageNum: pageNum.value,
      pageSize: pageSize.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      assignments.value = res.data.data.items || [];
      total.value = res.data.data.total || 0;
      totalPages.value = res.data.data.totalPages || 0;
      pageNum.value = res.data.data.pageNum || 1;
    } else {
      console.error('获取作业列表失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取作业列表出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 过滤后的作业列表
const filteredAssignments = computed(() => {
  return assignments.value.filter(assignment => {
    // 课程筛选
    if (selectedCourseId.value && assignment.courseId !== Number(selectedCourseId.value)) {
      return false;
    }
    // 提交状态筛选
    if (submissionStatus.value === 'submitted' && !assignment.isSubmitted) {
      return false;
    }
    if (submissionStatus.value === 'unsubmitted' && assignment.isSubmitted) {
      return false;
    }
    return true;
  });
});

// 获取唯一的课程列表（用于筛选）
const uniqueCourses = computed(() => {
  const courseMap = new Map();
  assignments.value.forEach(assignment => {
    if (!courseMap.has(assignment.courseId)) {
      courseMap.set(assignment.courseId, {
        courseId: assignment.courseId,
        courseName: assignment.courseName
      });
    }
  });
  return Array.from(courseMap.values());
});

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '无';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 检查是否已过截止日期
const isPastDeadline = (deadlineString) => {
  if (!deadlineString) return false;
  const deadline = new Date(deadlineString);
  const now = new Date();
  return now > deadline;
};

// 页面加载时获取作业列表
onMounted(() => {
  fetchAssignments();
});

// 切换页码
const changePage = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    pageNum.value = newPage;
    fetchAssignments();
  }
};

// 课程筛选
const handleCourseFilter = () => {
  pageNum.value = 1;
  fetchAssignments();
};

// 状态筛选
const handleStatusFilter = () => {
  pageNum.value = 1;
  fetchAssignments();
};

// 提交作业（这里只是示例，实际需要根据具体接口实现）
const handleSubmitAssignment = (assignmentId) => {
  // 实际项目中这里会打开提交作业的弹窗或页面
  alert(`准备提交作业 #${assignmentId}`);
};
// 点击作业卡片时触发
const handleClickAssignment = (assignmentId) => {
  emit('select-assignment', assignmentId);  // 通知父组件切换到详情页
};

</script>

<style scoped>
/* 作业列表容器样式 */
.assignment-list-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-color: #FCF9F2;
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

.filter-area {
  display: flex;
  gap: 12px;
}

.filter-select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FFFFFF;
  color: #5D4037;
  outline: none;
}

/* 作业卡片容器 */
.assignment-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  overflow-y: auto;
  flex: 1;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

/* 作业卡片样式 */
.assignment-card {
  padding: 16px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FCF9F2;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.assignment-card:hover {
  transform: translateY(-2px);
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.08);
}

.assignment-header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.assignment-title-text {
  margin: 0;
  font-size: 16px;
  color: #5D4037;
  flex: 1;
  margin-right: 12px;
}

.status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.status-tag.submitted {
  background-color: #E8F5E9;
  color: #2E7D32;
}

.status-tag.unsubmitted {
  background-color: #FFF8E1;
  color: #FF8F00;
}

.assignment-course {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: #8D6E63;
}

.assignment-description {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #5D4037;
  line-height: 1.5;
}

.assignment-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 13px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #6D4C41;
}

.assignment-actions {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #E0D2B5;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.view-btn {
  background-color: #E3F2FD;
  color: #1565C0;
  border: none;
}

.submit-btn {
  background-color: #E8F5E9;
  color: #2E7D32;
  border: none;
}

.submit-btn.disabled {
  background-color: #FFEBEE;
  color: #C62828;
  cursor: not-allowed;
}

/* 分页控件（复用课程列表的样式） */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.page-info {
  color: #5D4037;
  font-size: 14px;
}

/* 提示信息样式 */
.empty-tip, .loading-tip {
  text-align: center;
  padding: 40px;
  color: #8D6E63;
  font-size: 14px;
}

/* 按钮样式（复用现有样式） */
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

.page-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}
</style>