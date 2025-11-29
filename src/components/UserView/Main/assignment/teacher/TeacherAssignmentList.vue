<template>
  <div class="teacher-assignment-list">
    <!-- 顶部区域：标题 + 新建按钮 -->
    <div class="assignment-header">
      <h3 class="assignment-title">我的作业列表</h3>
      <button 
        class="btn create-btn"
        @click="handleCreateAssignment"
      >
        新建作业
      </button>
    </div>

    <!-- 作业表格 -->
    <div class="assignment-table-container">
      <table class="assignment-table">
        <thead>
          <tr>
            <th>标题</th>
            <th>描述</th>
            <th>截止日期</th>
            <th>附件</th>
            <th>创建时间</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="assignment in assignmentList" 
            :key="assignment.assignmentId"
            @click="handleSelectAssignment(assignment.assignmentId)"
            class="table-row"
          >
            <td>{{ assignment.title }}</td>
            <td class="description-cell">{{ assignment.description }}</td>
            <td>{{ formatDate(assignment.deadline) }}</td>
            <td>
              <a 
                :href="assignment.attachmentUrl" 
                target="_blank"
                v-if="assignment.attachmentUrl"
                class="attachment-link"
              >
                查看附件
              </a>
              <span v-else>无</span>
            </td>
            <td>{{ formatDate(assignment.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 空列表提示 -->
    <div v-if="assignmentList.length === 0 && !isLoading" class="empty-tip">
      暂无作业数据
    </div>

    <!-- 加载提示 -->
    <div v-if="isLoading" class="loading-tip">
      加载中...
    </div>

    <!-- 新建作业弹窗 -->
    <div v-if="showCreateModal" class="modal-overlay">
      <div class="modal-content">
        <h3 class="modal-title">新建作业</h3>
        <div class="form-group">
          <label class="form-label">课程:</label>
          <select 
            v-model="newAssignment.courseId" 
            class="form-input"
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
        </div>
        <div class="form-group">
          <label class="form-label">标题:</label>
          <input 
            type="text" 
            v-model="newAssignment.title" 
            class="form-input"
          >
        </div>
        <div class="form-group">
          <label class="form-label">描述:</label>
          <textarea 
            v-model="newAssignment.description" 
            class="form-textarea"
          ></textarea>
        </div>
        <div class="form-group">
          <label class="form-label">截止日期:</label>
          <input 
            type="datetime-local" 
            v-model="newAssignment.deadline" 
            class="form-input"
          >
        </div>
        <div class="form-group">
          <label class="form-label">附件URL:</label>
          <input 
            type="text" 
            v-model="newAssignment.attachmentUrl" 
            class="form-input"
          >
        </div>
        <div class="modal-actions">
          <button class="btn cancel-btn" @click="showCreateModal = false">取消</button>
          <button class="btn confirm-btn" @click="submitNewAssignment">提交</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';

// 定义事件
const emit = defineEmits(['select-assignment']);

// 状态管理
const assignmentList = ref([]);
const isLoading = ref(false);
const userInfo = getUserInfo();
const showCreateModal = ref(false);
const courses = ref([]);

// 新作业表单数据
const newAssignment = ref({
  courseId: '',
  title: '',
  description: '',
  deadline: '',
  attachmentUrl: ''
});

// 页面加载时获取作业列表
onMounted(() => {
  fetchAssignmentList();
   fetchCourses(); 
});

// 获取作业列表
const fetchAssignmentList = () => {
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/assignment/teacher/${userInfo.userId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      assignmentList.value = res.data.data.items || [];
    } else {
      console.error('获取作业列表失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取作业列表出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

const fetchCourses = () => {
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/assignment/getCourses/${userInfo.userId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      courses.value = res.data.data || [];
    } else {
      console.error('获取课程列表失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程列表出错:', err);
  });
};

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString();
};

// 选择作业
const handleSelectAssignment = (assignmentId) => {
  emit('select-assignment', assignmentId);
};

// 打开新建作业弹窗
const handleCreateAssignment = () => {
  showCreateModal.value = true;
  // 重置表单
  newAssignment.value = {
    courseId: '',
    title: '',
    description: '',
    deadline: '',
    attachmentUrl: ''
  };
};

// 提交新作业
const submitNewAssignment = () => {
  const token = localStorage.getItem('token');
  
  axios.post('http://localhost:8080/api/assignment/addAssignment', newAssignment.value, {
    headers: { 
      'Satoken': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }).then(res => {
    if (res.data.code === 200) {
      alert('作业创建成功！');
      showCreateModal.value = false;
      fetchAssignmentList(); // 重新加载列表
    } else {
      alert('作业创建失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('创建作业出错:', err);
    alert('创建作业失败，请稍后重试');
  });
};
</script>

<style scoped>
.teacher-assignment-list {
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

/* 表格样式 */
.assignment-table-container {
  flex: 1;
  overflow-y: auto;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  padding: 16px;
}

.assignment-table {
  width: 100%;
  border-collapse: collapse;
}

.assignment-table th,
.assignment-table td {
  padding: 12px 8px;
  text-align: left;
  border-bottom: 1px solid #E0D2B5;
}

.assignment-table th {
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

.description-cell {
  max-width: 300px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attachment-link {
  color: #5D4037;
  text-decoration: none;
}

.attachment-link:hover {
  color: #D4B987;
  text-decoration: underline;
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

.create-btn {
  background-color: #4CAF50;
  color: white;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  border-radius: 12px;
  width: 500px;
  max-width: 90%;
  padding: 20px;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.1);
}

.modal-title {
  margin-top: 0;
  color: #5D4037;
  font-size: 18px;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  color: #5D4037;
  font-weight: 500;
}

.form-input, .form-textarea {
  width: 100%;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FFFFFF;
  color: #5D4037;
  outline: none;
  box-sizing: border-box;
}

.form-textarea {
  min-height: 100px;
  resize: vertical;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

.cancel-btn {
  background-color: #D4B987;
  color: #5D4037;
}

.confirm-btn {
  background-color: #4CAF50;
  color: white;
}
</style>