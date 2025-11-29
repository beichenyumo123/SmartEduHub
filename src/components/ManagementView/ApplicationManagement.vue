<template>
  <div class="application-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <ApplicationManagementData 
          @application-selected="handleApplicationSelected"
          ref="applicationDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <ApplicationManagementAction 
          :selected-application="selectedApplication"
          @application-handled="handleApplicationHandled"
          @refresh-applications="refreshApplicationList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import ApplicationManagementData from './ApplicationManagement/ApplicationManagementData.vue';
import ApplicationManagementAction from './ApplicationManagement/ApplicationManagementAction.vue';

export default {
  name: 'ApplicationManagement',
  components: {
    ApplicationManagementData,
    ApplicationManagementAction
  },
  data() {
    return {
      selectedApplication: null
    };
  },
  methods: {
    // 处理申请选择
    handleApplicationSelected(application) {
      this.selectedApplication = application;
      this.$emit('application-selected', application);
    },
    
    // 处理申请处理完成
    handleApplicationHandled(applicationId) {
      this.selectedApplication = null;
      this.$emit('application-selected', null);
      this.notifyUpdate();
    },
    
    // 刷新申请列表
    refreshApplicationList() {
      if (this.$refs.applicationDataComponent) {
        this.$refs.applicationDataComponent.fetchApplications();
      }
    },
    
    // 通知父组件更新最后操作时间
    notifyUpdate() {
      this.$emit('refresh-last-updated');
    }
  }
};
</script>

<style scoped>
.application-management {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #3A3A37;
  color: white;
  min-width: 800px;
}

.management-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.data-section {
  flex: 2;
  min-width: 500px;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.action-section {
  flex: 1;
  min-width: 300px;
  overflow: hidden;
}

@media (max-width: 1024px) {
  .management-body {
    flex-direction: column;
  }
  
  .data-section {
    flex: 1;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .action-section {
    flex: 1;
  }
}

@media (max-width: 800px) {
  .management-body {
    flex-direction: column;
  }
  
  .data-section {
    min-height: 400px;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .action-section {
    min-height: 300px;
  }
}
</style>