<template>
  <div class="subject-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <SubjectManagementData 
          @subject-selected="handleSubjectSelected"
          ref="subjectDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <SubjectManagementAction 
          :selected-subject="selectedSubject"
          @subject-deleted="handleSubjectDeleted"
          @subject-added="handleSubjectAdded"
          @subject-updated="handleSubjectUpdated"
          @refresh-subjects="refreshSubjectList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import SubjectManagementData from './SubjectManagement/SubjectManagementData.vue';
import SubjectManagementAction from './SubjectManagement/SubjectManagementAction.vue';

export default {
  name: 'SubjectManagement',
  components: {
    SubjectManagementData,
    SubjectManagementAction
  },
  data() {
    return {
      selectedSubject: null
    };
  },
  methods: {
    // 处理学科选择
    handleSubjectSelected(subject) {
      this.selectedSubject = subject;
      this.$emit('subject-selected', subject);
    },
    
    // 处理学科删除
    handleSubjectDeleted(subjectId) {
      this.selectedSubject = null;
      this.$emit('subject-selected', null);
      this.notifyUpdate();
    },
    
    // 处理学科新增
    handleSubjectAdded(newSubject) {
      this.notifyUpdate();
    },
    
    // 处理学科更新
    handleSubjectUpdated(updatedSubject) {
      this.selectedSubject = updatedSubject;
      this.$emit('subject-selected', updatedSubject);
      this.notifyUpdate();
    },
    
    // 刷新学科列表
    refreshSubjectList() {
      if (this.$refs.subjectDataComponent) {
        this.$refs.subjectDataComponent.fetchSubjects();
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

.subject-management {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #3A3A37;
  color: white;
  min-width: 800px; /* 确保整体最小宽度 */
}

.management-body {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.data-section {
  flex: 2; /* 数据区占2/3宽度 */
  min-width: 500px; /* 数据区最小宽度 */
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.action-section {
  flex: 1; /* 操作区占1/3宽度 */
  min-width: 300px; /* 操作区最小宽度 */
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
/* 仅在小屏幕下改为垂直布局 */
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
    