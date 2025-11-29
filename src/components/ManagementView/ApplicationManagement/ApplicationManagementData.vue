<template>
  <div class="data-container">
    <!-- 筛选按钮区域 -->
    <div class="filter-buttons">
      <button 
        class="filter-btn" 
        :class="{ 'active': filterType === 'all' }"
        @click="handleFilter('all')"
      >
        全部申请
      </button>
      <button 
        class="filter-btn" 
        :class="{ 'active': filterType === 'handled' }"
        @click="handleFilter('handled')"
      >
        已处理
      </button>
      <button 
        class="filter-btn" 
        :class="{ 'active': filterType === 'unhandled' }"
        @click="handleFilter('unhandled')"
      >
        未处理
      </button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>加载申请中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg">
      <p>错误: {{ errorMsg }}</p>
      <button @click="fetchApplications" class="retry-btn">重试</button>
    </div>
    
    <!-- 申请列表 -->
    <div class="application-list-container" v-if="!loading && !errorMsg">
      <table class="application-table">
        <thead>
          <tr>
            <th>申请人</th>
            <th>是否处理</th>
            <th>是否通过</th>
            <th>申请时间</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="application in applications" 
            :key="application.id"
            :class="{ 'selected': selectedApplicationId === application.id }"
            @click="handleApplicationSelect(application)"
            class="clickable-row"
          >
            <td>{{ application.applicantName }}</td>
            <td>{{ application.isHandled ? '是' : '否' }}</td>
            <td>
              <span v-if="application.isHandled">
                {{ application.isPassed ? '是' : '否' }}
              </span>
              <span v-else>-</span>
            </td>
            <td>{{ formatDate(application.applyTime) }}</td>
          </tr>
          <tr v-if="applications.length === 0">
            <td colspan="4" class="no-data">没有找到匹配的申请</td>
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
  name: 'ApplicationManagementData',
  data() {
    return {
      // 筛选相关
      filterType: 'all', // all, handled, unhandled
      
      // 状态管理
      selectedApplicationId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      applications: [],
      loading: false,
      errorMsg: ''
    };
  },
  mounted() {
    // 初始化时加载申请列表
    this.fetchApplications();
  },
  methods: {
    // 处理筛选
    handleFilter(type) {
      this.filterType = type;
      this.currentPage = 1; // 重置到第一页
      this.fetchApplications();
    },
    
    // 获取申请列表
    async fetchApplications() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        let url = 'http://localhost:8080/api/management/application';
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        // 根据筛选类型选择不同接口
        if (this.filterType === 'handled') {
          url = 'http://localhost:8080/api/management/application/select';
          params.isHandled = 1;
        } else if (this.filterType === 'unhandled') {
          url = 'http://localhost:8080/api/management/application/select';
          params.isHandled = 0;
        }
        
        const response = await axios.get(url, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.applications = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取申请数据失败';
          this.applications = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取申请数据出错:', error);
        this.errorMsg = '网络错误，无法获取申请数据';
        this.applications = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 处理申请选择
    handleApplicationSelect(application) {
      if (this.selectedApplicationId === application.id) {
        this.selectedApplicationId = null;
        this.$emit('application-selected', null);
      } else {
        this.selectedApplicationId = application.id;
        this.$emit('application-selected', {
          id: application.id,
          applicantName: application.applicantName,
          isHandled: application.isHandled,
          isPassed: application.isPassed,
          applyTime: application.applyTime
        });
      }
    },
    
    // 格式化日期
    formatDate(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleString();
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchApplications();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchApplications();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchApplications();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchApplications();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchApplications();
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
  width: 100%;
}

/* 筛选按钮样式 */
.filter-buttons {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.filter-btn {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-btn.active {
  background-color: #848FA5;
  border-color: #848FA5;
}

.filter-btn:hover:not(.active) {
  background-color: #5a5a55;
}

/* 申请列表样式 */
.application-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0;
}

.application-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.application-table th,
.application-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.application-table th {
  background-color: rgba(255, 255, 255, 0.05);
  font-weight: bold;
}

/* 行点击效果 */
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

.no-data {
  text-align: center;
  padding: 20px;
  color: rgba(255, 255, 255, 0.6);
}

/* 加载和错误状态 */
.loading, .error {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
  gap: 10px;
}

.retry-btn {
  background-color: #848FA5;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}

/* 分页样式 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 0;
}

.pagination button {
  background-color: #4C4C47;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  display: flex;
  align-items: center;
  gap: 5px;
}

.page-input {
  width: 50px;
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 4px;
  border-radius: 4px;
  text-align: center;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .filter-buttons {
    flex-wrap: wrap;
  }
  
  .filter-btn {
    flex: 1;
    min-width: 100px;
  }
}
</style>