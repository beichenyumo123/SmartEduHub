<template>
  <div class="action-container">
    <!-- 操作按钮区域 - 仅当选中申请且未处理时显示 -->
    <div class="action-buttons" v-if="selectedApplication && !selectedApplication.isHandled">
      <button class="approve-btn" @click="handleApprove">通过</button>
      <button class="reject-btn" @click="handleReject">不通过</button>
    </div>
    
    <!-- 已处理申请信息展示 -->
    <div class="application-info" v-if="selectedApplication && selectedApplication.isHandled">
      <h3>申请详情</h3>
      <div class="info-item">
        <span class="label">申请人:</span>
        <span class="value">{{ selectedApplication.applicantName }}</span>
      </div>
      <div class="info-item">
        <span class="label">申请时间:</span>
        <span class="value">{{ formatDate(selectedApplication.applyTime) }}</span>
      </div>
      <div class="info-item">
        <span class="label">处理状态:</span>
        <span class="value">已处理</span>
      </div>
      <div class="info-item">
        <span class="label">处理结果:</span>
        <span class="value">{{ selectedApplication.isPassed ? '通过' : '未通过' }}</span>
      </div>
    </div>
    
    <!-- 操作结果提示 -->
    <div class="result-message" v-if="resultMessage">
      <p :class="resultType">{{ resultMessage }}</p>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>处理中...</p>
    </div>
    
    <!-- 初始状态提示 -->
    <div class="initial-state" v-if="!selectedApplication && !resultMessage && !loading">
      <p>请从左侧列表选择一个申请进行操作。</p>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'ApplicationManagementAction',
  props: {
    selectedApplication: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      resultMessage: '',
      resultType: '',
      loading: false
    };
  },
  methods: {
    // 处理通过
    async handleApprove() {
      if (this.selectedApplication) {
        await this.handleApplication(true);
      }
    },
    
    // 处理不通过
    async handleReject() {
      if (this.selectedApplication) {
        await this.handleApplication(false);
      }
    },
    
    // 处理申请
    async handleApplication(isPassed) {
      this.clearResultMessage();
      console.log('处理申请:', this.selectedApplication.id, isPassed);
      this.loading = true;
      
      try {
        const response = await axios.put(
          'http://localhost:8080/api/management/application/handle',
          {
            id: this.selectedApplication.id,
            isPassed: isPassed
          }
        );
        
        if (response.data.code === 200) {
          this.resultMessage = `申请已${isPassed ? '通过' : '拒绝'}`;
          this.resultType = 'success';
          this.$emit('application-handled', this.selectedApplication.id);
          this.$emit('refresh-applications');
        } else {
          this.resultMessage = `处理失败: ${response.data.msg || '未知错误'}`;
          this.resultType = 'error';
        }
      } catch (error) {
        console.error('处理申请出错:', error);
        this.resultMessage = '网络错误，无法处理申请';
        this.resultType = 'error';
      } finally {
        this.loading = false;
      }
    },
    
    // 格式化日期
    formatDate(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toLocaleString();
    },
    
    // 清除结果消息
    clearResultMessage() {
      this.resultMessage = '';
      this.resultType = '';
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
  width: 100%;
}

.action-buttons {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.approve-btn, .reject-btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s ease;
  flex: 1;
}

.approve-btn {
  background-color: #4CAF50;
  color: white;
}

.reject-btn {
  background-color: #C14953;
  color: white;
}

.approve-btn:hover, .reject-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.application-info {
  background-color: rgba(0, 0, 0, 0.1);
  padding: 20px;
  border-radius: 8px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.application-info h3 {
  margin-top: 0;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  margin-bottom: 15px;
}

.label {
  flex: 0 0 100px;
  color: rgba(255, 255, 255, 0.7);
}

.value {
  flex: 1;
  color: rgba(255, 255, 255, 0.9);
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

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
  }
}
</style>