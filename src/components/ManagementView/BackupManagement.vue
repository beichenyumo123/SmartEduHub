<template>
  <div class="backup-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <BackupManagementData 
          @backup-selected="handleBackupSelected"
          ref="backupDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <BackupManagementAction 
          :selected-backup="selectedBackup"
          @refresh-backups="refreshBackupList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import BackupManagementData from './BackupManagement/BackupManagementData.vue';
import BackupManagementAction from './BackupManagement/BackupManagementAction.vue';

export default {
  name: 'BackupManagement',
  components: {
    BackupManagementData,
    BackupManagementAction
  },
  data() {
    return {
      selectedBackup: null
    };
  },
  methods: {
    // 处理备份选择
    handleBackupSelected(backup) {
      this.selectedBackup = backup;
    },
    
    // 刷新备份列表
    refreshBackupList() {
      if (this.$refs.backupDataComponent) {
        this.$refs.backupDataComponent.fetchBackups();
      }
    }
  }
};
</script>

<style scoped>
.management-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.data-section {
  flex: 2;
  overflow: hidden;
  background-color: #3A3A37;
}

.action-section {
  flex: 1;
  overflow: hidden;
  background-color: #454542;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

@media (max-width: 800px) {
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
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
}
</style>