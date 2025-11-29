<template>
  <div class="data-container">
    <!-- 搜索区域 -->
    <div class="search-container">
      <input 
        type="text" 
        v-model="searchDatabaseName"
        placeholder="数据库名" 
        class="search-input"
        @keyup.enter="fetchBackups"
      >
      <input 
        type="text" 
        v-model="searchStatus"
        placeholder="状态(1-成功 0-失败)" 
        class="search-input"
        @keyup.enter="fetchBackups"
      >
      <button @click="fetchBackups" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg">
      <p>错误: {{ errorMsg }}</p>
      <button @click="fetchBackups" class="retry-btn">重试</button>
    </div>
    
    <!-- 备份列表 -->
    <div class="backup-list-container" v-if="!loading && !errorMsg">
      <table class="backup-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>MySQL IP</th>
            <th>端口</th>
            <th>数据库名</th>
            <th>备份文件名</th>
            <th>创建时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="backup in backups" 
            :key="backup.id"
            :class="{ 'selected': selectedBackupId === backup.id }"
            @click="handleBackupSelect(backup)"
            class="clickable-row"
          >
            <td>{{ backup.id }}</td>
            <td>{{ backup.mysqlIp }}</td>
            <td>{{ backup.mysqlPort }}</td>
            <td>{{ backup.databaseName }}</td>
            <td>{{ backup.backupsName }}</td>
            <td>{{ formatDateTime(backup.createTime) }}</td>
            <td>
              <span :class="backup.status === 1 ? 'status-success' : 'status-failed'">
                {{ backup.status === 1 ? '成功' : '失败' }}
              </span>
            </td>
          </tr>
          <tr v-if="backups.length === 0">
            <td colspan="7" class="no-data">没有找到匹配的备份记录</td>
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
  name: 'BackupManagementData',
  data() {
    return {
      searchDatabaseName: '',
      searchStatus: '',
      selectedBackupId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      backups: [],
      loading: false,
      errorMsg: ''
    };
  },
  mounted() {
    this.fetchBackups();
  },
  methods: {
    async fetchBackups() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        // 添加搜索参数
        if (this.searchDatabaseName) {
          params.databaseName = this.searchDatabaseName;
        }
        
        if (this.searchStatus) {
          params.status = this.searchStatus;
        }
        
        const response = await axios.get('http://localhost:8080/api/backup/list', { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.backups = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取备份数据失败';
          this.backups = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取备份数据出错:', error);
        this.errorMsg = '网络错误，无法获取备份数据';
        this.backups = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    handleBackupSelect(backup) {
      if (this.selectedBackupId === backup.id) {
        // 再次点击已选中的行，取消选中
        this.selectedBackupId = null;
        this.$emit('backup-selected', null);
      } else {
        // 选中新的行
        this.selectedBackupId = backup.id;
        this.$emit('backup-selected', {
          id: backup.id,
          mysqlIp: backup.mysqlIp,
          mysqlPort: backup.mysqlPort,
          databaseName: backup.databaseName,
          backupsPath: backup.backupsPath,
          backupsName: backup.backupsName,
          createTime: backup.createTime,
          status: backup.status
        });
      }
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchBackups();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchBackups();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchBackups();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchBackups();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchBackups();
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

.backup-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.backup-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 700px;
}

.backup-table th,
.backup-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.backup-table th {
  background-color: rgba(255, 255, 255, 0.05);
  font-weight: bold;
}

.no-data {
  text-align: center;
  padding: 20px;
  color: rgba(255, 255, 255, 0.6);
}

.status-success {
  color: #4CAF50;
}

.status-failed {
  color: #C14953;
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