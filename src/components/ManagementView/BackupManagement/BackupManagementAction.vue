<template>
  <div class="action-container">
    <div class="action-buttons">
      <button class="backup-btn" @click="handleBackup">创建备份</button>
      <button class="rollback-btn" @click="handleRollback" v-if="selectedBackup">
        回滚选中备份
      </button>
      <!-- 新增导出数据按钮 -->
      <button class="export-btn" @click="handleExport">导出数据</button>
    </div>
    
    <!-- 操作结果提示、加载状态和初始状态 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <div class="loading" v-if="loading">
      <p>处理中...</p>
    </div>
    
    <div class="initial-state" v-if="!selectedBackup && !loading && !resultMessage">
      <p>请从左侧列表选择一个备份进行操作，或点击"创建备份"生成新备份。</p>
    </div>
    
    <div class="backup-details" v-if="selectedBackup && !loading && !resultMessage">
      <h3>备份详情</h3>
      <div class="detail-item">
        <span class="detail-label">ID:</span>
        <span class="detail-value">{{ selectedBackup.id }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">数据库:</span>
        <span class="detail-value">{{ selectedBackup.databaseName }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">服务器:</span>
        <span class="detail-value">{{ selectedBackup.mysqlIp }}:{{ selectedBackup.mysqlPort }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">备份文件:</span>
        <span class="detail-value">{{ selectedBackup.backupsName }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">存储路径:</span>
        <span class="detail-value">{{ selectedBackup.backupsPath }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">创建时间:</span>
        <span class="detail-value">{{ formatDateTime(selectedBackup.createTime) }}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">状态:</span>
        <span class="detail-value" :class="selectedBackup.status === 1 ? 'status-success' : 'status-failed'">
          {{ selectedBackup.status === 1 ? '成功' : '失败' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'BackupManagementAction',
  props: {
    selectedBackup: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      loading: false,
      resultMessage: '',
      resultType: ''
    };
  },
  methods: {
    // 创建新备份
    async handleBackup() {
      if (confirm('确定要创建新的数据库备份吗？')) {
        this.loading = true;
        this.clearResultMessage();
        
        try {
          const response = await axios.post('http://localhost:8080/api/backup/do-backup');
          
          if (response.data.code === 200) {
            this.resultMessage = '备份创建成功';
            this.resultType = 'success';
            this.$emit('refresh-backups');
          } else {
            this.resultMessage = `备份失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } catch (error) {
          console.error('创建备份出错:', error);
          this.resultMessage = '网络错误，无法创建备份';
          this.resultType = 'error';
        } finally {
          this.loading = false;
        }
      }
    },
    
    // 回滚选中的备份
    async handleRollback() {
      if (this.selectedBackup && confirm(`确定要回滚到备份 ${this.selectedBackup.id} 吗？此操作可能会覆盖当前数据！`)) {
        this.loading = true;
        this.clearResultMessage();
        
        try {
          const response = await axios.post(`http://localhost:8080/api/backup/do-rollback/${this.selectedBackup.id}`);
          
          if (response.data.code === 200) {
            this.resultMessage = `备份 ${this.selectedBackup.id} 回滚成功`;
            this.resultType = 'success';
            this.$emit('refresh-backups');
          } else {
            this.resultMessage = `回滚失败: ${response.data.msg || '未知错误'}`;
            this.resultType = 'error';
          }
        } catch (error) {
          console.error('回滚备份出错:', error);
          this.resultMessage = '网络错误，无法执行回滚';
          this.resultType = 'error';
        } finally {
          this.loading = false;
        }
      }
    },
    
    // 新增：导出数据方法（调用指定API）
    async handleExport() {
      if (confirm('确定要导出数据吗？')) {
        this.loading = true;
        this.clearResultMessage();
        
        try {
          // 发送POST请求导出Excel
          const response = await axios.post(
            'http://localhost:8080/api/backup/export-excel',
            {}, // 可根据需要添加请求体参数
            { 
              responseType: 'blob', // 重要：指定响应类型为blob
              headers: {
                'Content-Type': 'application/json'
              }
            }
          );
          
          // 处理响应，创建下载链接
          const blob = new Blob([response.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          
          // 获取文件名（如果后端在响应头中提供）
          const contentDisposition = response.headers['content-disposition'];
          let fileName = '备份数据.xlsx';
          if (contentDisposition) {
            const match = contentDisposition.match(/filename="?(.+?)"?$/);
            if (match && match[1]) {
              fileName = decodeURIComponent(match[1]);
            }
          }
          
          link.href = url;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          
          this.resultMessage = '数据导出成功';
          this.resultType = 'success';
        } catch (error) {
          console.error('数据导出出错:', error);
          this.resultMessage = '数据导出失败: ' + (error.message || '未知错误');
          this.resultType = 'error';
        } finally {
          this.loading = false;
        }
      }
    },
    
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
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
.action-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 15px;
  box-sizing: border-box;
  gap: 20px;
  overflow: hidden;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.backup-btn {
  background-color: #4CAF50;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.rollback-btn {
  background-color: #C14953;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

/* 新增导出按钮样式 */
.export-btn {
  background-color: #2196F3;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
}

.backup-btn:hover, .rollback-btn:hover, .export-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.result-message {
  padding: 10px;
  border-radius: 6px;
  margin-top: auto;
}

.result-message p {
  margin: 0;
  padding: 8px;
  border-radius: 4px;
}

.result-message .success {
  background-color: rgba(76, 175, 80, 0.2);
  color: #4CAF50;
}

.result-message .error {
  background-color: rgba(193, 73, 83, 0.2);
  color: #C14953;
}

.loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
}

.initial-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.6);
  text-align: center;
  padding: 20px;
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 8px;
}

.backup-details {
  background-color: rgba(0, 0, 0, 0.1);
  padding: 20px;
  border-radius: 8px;
  flex: 1;
  overflow-y: auto;
}

.backup-details h3 {
  margin-top: 0;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
}

.detail-item {
  display: flex;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-label {
  flex: 0 0 100px;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 500;
}

.detail-value {
  flex: 1;
  color: rgba(255, 255, 255, 0.9);
  word-break: break-all;
}

.status-success {
  color: #4CAF50;
}

.status-failed {
  color: #C14953;
}

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
  }
  
  .backup-btn, .rollback-btn, .export-btn {
    width: 100%;
  }
  
  .detail-item {
    flex-direction: column;
  }
  
  .detail-label {
    margin-bottom: 5px;
  }
}
</style>