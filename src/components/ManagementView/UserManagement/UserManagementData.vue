<template>
  <div class="data-container">
    <!-- 角色筛选按钮组 -->
    <div class="filter-buttons">
      <button 
        :class="['filter-btn', { 'active': currentRole === 'all' }]"
        @click="currentRole = 'all'"
      >
        全部用户
      </button>
      <button 
        :class="['filter-btn', { 'active': currentRole === 'admin' }]"
        @click="currentRole = 'admin'"
      >
        管理员
      </button>
      <button 
        :class="['filter-btn', { 'active': currentRole === 'teacher' }]"
        @click="currentRole = 'teacher'"
      >
        教师
      </button>
      <button 
        :class="['filter-btn', { 'active': currentRole === 'student' }]"
        @click="currentRole = 'student'"
      >
        学生
      </button>
    </div>
    
    <!-- 搜索区域 -->
    <div class="search-container">
      <input 
        type="text" 
        v-model="searchUsername"
        placeholder="用户名" 
        class="search-input"
        @keyup.enter="fetchUsers"
      >
      <input 
        type="text" 
        v-model="searchName"
        placeholder="姓名" 
        class="search-input"
        @keyup.enter="fetchUsers"
      >
      <input 
        type="text" 
        v-model="searchEmail"
        placeholder="邮箱" 
        class="search-input"
        @keyup.enter="fetchUsers"
      >
      <button @click="fetchUsers" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg">
      <p>错误: {{ errorMsg }}</p>
      <button @click="fetchUsers" class="retry-btn">重试</button>
    </div>
    
    <!-- 用户列表 -->
    <div class="user-list-container" v-if="!loading && !errorMsg">
      <table class="user-table">
        <thead>
          <tr>
            <th>用户ID</th>
            <th>用户名</th>
            <th>姓名</th>
            <th>邮箱</th>
            <th>角色</th>
            <th>创建时间</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="user in users" 
            :key="user.userId"
            :class="{ 'selected': selectedUserId === user.userId }"
            @click="handleUserSelect(user)"
            class="clickable-row"
          >
            <td>{{ user.userId }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.realName }}</td>
            <td>{{ user.email }}</td>
            <td>{{ user.role === 'admin' ? '管理员' : user.role === 'teacher' ? '教师' : '学生' }}</td>
            <td>{{ formatDateTime(user.createdAt) }}</td>
          </tr>
          <tr v-if="users.length === 0">
            <td colspan="6" class="no-data">没有找到匹配的用户</td>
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
  name: 'UserManagementData',
  data() {
    return {
      currentRole: 'all',
      searchUsername: '',
      searchName: '',
      searchEmail: '',
      selectedUserId: null, // 存储当前选中的用户ID
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      users: [],
      loading: false,
      errorMsg: ''
    };
  },
  mounted() {
    this.fetchUsers();
  },
  watch: {
    currentRole() {
      this.currentPage = 1;
      this.selectedUserId = null; // 角色变化时取消选中状态
      this.fetchUsers();
    }
  },
  methods: {
    async fetchUsers() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        let url = 'http://localhost:8080/api/management/users';
        let isEmailSearch = false;
        
        if (this.searchEmail) {
          url = `http://localhost:8080/api/management/users/email/${this.searchEmail}`;
          isEmailSearch = true;
        } else if (this.searchUsername) {
          url = `http://localhost:8080/api/management/users/username/${this.searchUsername}`;
        } else if (this.searchName) {
          url = `http://localhost:8080/api/management/users/name/${this.searchName}`;
        } else if (this.currentRole !== 'all') {
          url = `http://localhost:8080/api/management/users/${this.currentRole}`;
        }
        
        const response = await axios.get(url, isEmailSearch ? {} : { params });
        
        if (response.data.code === 200) {
          if (isEmailSearch) {
            const userData = response.data.data;
            this.users = userData ? [userData] : [];
            this.total = userData ? 1 : 0;
            this.totalPages = 1;
            this.currentPage = 1;
          } else {
            const data = response.data.data;
            this.users = data.items || [];
            this.total = data.total || 0;
            this.totalPages = data.totalPages || 1;
            this.currentPage = data.pageNum || 1;
          }
        } else {
          this.errorMsg = response.data.msg || '获取用户数据失败';
          this.users = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取用户数据出错:', error);
        this.errorMsg = '网络错误，无法获取用户数据';
        this.users = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 优化选中逻辑：点击已选中的行则取消选中
    handleUserSelect(user) {
      if (this.selectedUserId === user.userId) {
        // 再次点击已选中的行，取消选中
        this.selectedUserId = null;
        this.$emit('user-selected', null);
      } else {
        // 选中新的行
        this.selectedUserId = user.userId;
        this.$emit('user-selected', {
          userId: user.userId,
          username: user.username,
          realName: user.realName,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt
        });
      }
    },
    
    // 分页方法保持不变
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchUsers();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchUsers();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchUsers();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchUsers();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchUsers();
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
  height: 100%; /* 填充父元素（data-section）的100%高度 */
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
  box-sizing: border-box; /* 确保padding不影响整体尺寸 */
  overflow: hidden; /* 避免内部滚动与父容器冲突 */
}
/* 样式保持不变，新增搜索按钮样式 */
/* .data-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
  box-sizing: border-box;
} */
/* 原有样式保持不变，增加行点击效果样式 */
/* .data-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
  box-sizing: border-box;
} */
/* 优化行点击效果 */
.clickable-row {
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.clickable-row:hover {
  background-color: rgba(255, 255, 255, 0.05);
}

.clickable-row.selected {
  background-color: rgba(132, 143, 165, 0.3); /* 增强选中行的视觉效果 */
}

.filter-buttons {
  display: flex;
  gap: 10px;
  align-items: center;
}

.filter-btn {
  background-color: #C14953; /* Bittersweet shimmer */
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.filter-btn.active {
  background-color: #848FA5; /* Cool gray */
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
  background-color: #4C4C47; /* Davy's gray */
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

/* 新增搜索按钮样式 */
.search-btn {
  background-color: #848FA5; /* Cool gray */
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

/* 列表区域使用flex:1填充剩余空间，内部滚动 */
.user-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.user-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.user-table th,
.user-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.user-table th {
  background-color: rgba(255, 255, 255, 0.05);
  font-weight: bold;
}

.user-table tbody tr:hover {
  background-color: rgba(255, 255, 255, 0.05);
}

.user-table tbody tr.selected {
  background-color: rgba(132, 143, 165, 0.2);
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
    