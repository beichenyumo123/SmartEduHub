<template>
  <div class="data-container">
    <!-- 状态筛选按钮组 -->
    <div class="filter-buttons">
      <button 
        :class="['filter-btn', { 'active': currentStatus === 'all' }]"
        @click="currentStatus = 'all'"
      >
        全部作业
      </button>
      <button 
        :class="['filter-btn', { 'active': currentStatus === 'expired' }]"
        @click="currentStatus = 'expired'"
      >
        已截至
      </button>
      <button 
        :class="['filter-btn', { 'active': currentStatus === 'active' }]"
        @click="currentStatus = 'active'"
      >
        未截至
      </button>
    </div>
    
    <!-- 搜索区域 -->
    <div class="search-container">
      <input 
        type="text" 
        v-model="searchTitle"
        placeholder="作业标题" 
        class="search-input"
        @keyup.enter="fetchAssignments"
      >
      <button @click="fetchAssignments" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg">
      <p>错误: {{ errorMsg }}</p>
      <button @click="fetchAssignments" class="retry-btn">重试</button>
    </div>
    
    <!-- 作业列表 -->
    <div class="assignment-list-container" v-if="!loading && !errorMsg">
      <table class="assignment-table">
        <thead>
          <tr>
            <th>作业ID</th>
            <th>所属课程</th>
            <th>标题</th>
            <th>描述</th>
            <th>截止时间</th>
            <th>附件</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="assignment in assignments" 
            :key="assignment.assignmentId"
            :class="{ 'selected': selectedAssignmentId === assignment.assignmentId }"
            @click="handleAssignmentSelect(assignment)"
            class="clickable-row"
          >
            <td>{{ assignment.assignmentId }}</td>
            <td>{{ assignment.courseName }}</td>
            <td>{{ assignment.title }}</td>
            <td class="description-cell">{{ assignment.description }}</td>
            <td>{{ formatDateTime(assignment.deadline) }}</td>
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
          </tr>
          <tr v-if="assignments.length === 0">
            <td colspan="6" class="no-data">没有找到匹配的作业</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- 分页控件 -->
    <div class="pagination" v-if="!loading && !errorMsg && total > 0">
      <button @click="goToFirstPage" :disabled="currentPage === 1">首页</button>
      <button @click="goToPrevPage" :disabled="currentPage === 1">前一页</button>
      
      <span class="page-info">
        第 <input 
          type="number" 
          v-model.number="currentPage" 
          :min="1" 
          :max="totalPages"
          @change="handlePageChange"
          class="page-input"
        > 页 / 共 {{ totalPages }} 页
      </span>
      
      <button @click="goToNextPage" :disabled="currentPage === totalPages">后一页</button>
      <button @click="goToLastPage" :disabled="currentPage === totalPages">末页</button>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'AssignmentManagementData',
  data() {
    return {
      currentStatus: 'all', // all, expired, active
      searchTitle: '',
      selectedAssignmentId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      assignments: [],
      loading: false,
      errorMsg: ''
    };
  },
  mounted() {
    this.fetchAssignments();
  },
  watch: {
    currentStatus() {
      this.currentPage = 1;
      this.selectedAssignmentId = null;
      this.fetchAssignments();
    }
  },
  methods: {
    async fetchAssignments() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        let url = 'http://localhost:8080/api/management/assignment';
        
        // 根据状态筛选
        if (this.currentStatus === 'expired') {
          url = `http://localhost:8080/api/management/assignment/1`;
        } else if (this.currentStatus === 'active') {
          url = `http://localhost:8080/api/management/assignment/2`;
        }
        
        // 标题搜索
        if (this.searchTitle) {
          url = `http://localhost:8080/api/management/assignment/select/${this.searchTitle}`;
        }
        
        const response = await axios.get(url, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.assignments = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取作业数据失败';
          this.assignments = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取作业数据出错:', error);
        this.errorMsg = '网络错误，无法获取作业数据';
        this.assignments = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    handleAssignmentSelect(assignment) {
      if (this.selectedAssignmentId === assignment.assignmentId) {
        this.selectedAssignmentId = null;
        this.$emit('assignment-selected', null);
      } else {
        this.selectedAssignmentId = assignment.assignmentId;
        this.$emit('assignment-selected', assignment);
      }
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchAssignments();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchAssignments();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchAssignments();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchAssignments();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchAssignments();
    },
    
    formatDateTime(dateString) {
      if (!dateString) return '';
      
      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).replace(',', ' ');
    }
  }
};
</script>

<style scoped>
.data-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
  box-sizing: border-box;
  overflow: hidden;
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.clickable-row:hover {
  background-color: rgba(255, 255, 255, 0.05);
}

.clickable-row.selected {
  background-color: rgba(132, 143, 165, 0.3);
}

.filter-buttons {
  display: flex;
  gap: 10px;
  align-items: center;
}

.filter-btn {
  background-color: #C14953;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.filter-btn.active {
  background-color: #848FA5;
}

.filter-btn:not(.active):hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.search-container {
  display: flex;
  gap: 10px;
  margin-left: auto;
  align-items: center;
}

.search-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px;
  border-radius: 6px;
  width: 160px;
  font-size: 14px;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.search-btn {
  background-color: #848FA5;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.search-btn:hover {
  background-color: #6d7a8f;
  transform: translateY(-2px);
}

.loading, .error {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
}

.error {
  color: #ff4444;
}

.retry-btn {
  background-color: #C14953;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 10px;
}

.assignment-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.assignment-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 800px;
}

.assignment-table th,
.assignment-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.assignment-table th {
  background-color: rgba(255, 255, 255, 0.05);
  font-weight: bold;
}

.description-cell {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attachment-link {
  color: #848FA5;
  text-decoration: underline;
}

.no-data {
  text-align: center;
  padding: 20px;
  color: rgba(255, 255, 255, 0.6);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 0;
}

.pagination button {
  background-color: #C14953;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination button:not(:disabled):hover {
  background-color: #848FA5;
}

.page-info {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.page-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  width: 50px;
  padding: 4px;
  text-align: center;
  border-radius: 4px;
  margin: 0 5px;
}

@media (max-width: 1200px) {
  .search-input {
    width: 130px;
  }
}

@media (max-width: 992px) {
  .filter-buttons {
    flex-wrap: wrap;
  }
  
  .search-container {
    width: 100%;
    margin-left: 0;
    justify-content: flex-end;
  }
  
  .search-input {
    width: 120px;
  }
}

@media (max-width: 768px) {
  .search-container {
    flex-wrap: wrap;
    justify-content: flex-start;
  }
  
  .search-input {
    width: calc(50% - 5px);
  }
  
  .search-btn {
    width: 100%;
  }
}
</style>