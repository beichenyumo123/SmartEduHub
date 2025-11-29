<template>
  <div class="assignment-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <AssignmentManagementData 
          @assignment-selected="handleAssignmentSelected"
          ref="assignmentDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <AssignmentManagementAction 
          :selected-assignment="selectedAssignment"
          @assignment-deleted="handleAssignmentDeleted"
          @assignment-added="handleAssignmentAdded"
          @assignment-updated="handleAssignmentUpdated"
          @refresh-assignments="refreshAssignmentList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import AssignmentManagementData from './AssignmentManagement/AssignmentManagementData.vue';
import AssignmentManagementAction from './AssignmentManagement/AssignmentManagementAction.vue';

export default {
  name: 'AssignmentManagement',
  components: {
    AssignmentManagementData,
    AssignmentManagementAction
  },
  data() {
    return {
      selectedAssignment: null
    };
  },
  methods: {
    // 处理作业选择
    handleAssignmentSelected(assignment) {
      this.selectedAssignment = assignment;
      this.$emit('assignment-selected', assignment);
    },
    
    // 处理作业删除
    handleAssignmentDeleted(assignmentId) {
      this.selectedAssignment = null;
      this.$emit('assignment-selected', null);
      this.notifyUpdate();
    },
    
    // 处理作业新增
    handleAssignmentAdded(newAssignment) {
      this.notifyUpdate();
    },
    
    // 处理作业更新
    handleAssignmentUpdated(updatedAssignment) {
      this.selectedAssignment = updatedAssignment;
      this.$emit('assignment-selected', updatedAssignment);
      this.notifyUpdate();
    },
    
    // 刷新作业列表
    refreshAssignmentList() {
      if (this.$refs.assignmentDataComponent) {
        this.$refs.assignmentDataComponent.fetchAssignments();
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