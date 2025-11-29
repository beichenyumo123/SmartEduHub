<template>
  <div class="student-assignment-view">
    <!-- 作业列表视图 -->
    <StudentAssignmentList 
      v-if="viewState === 'list'"
      @select-assignment="handleSelectAssignment"
    />
    
    <!-- 作业作答视图 -->
    <StudentAssignment 
      v-if="viewState === 'detail'"
      :assignment-id="currentAssignmentId"
      @back-to-list="handleBackToList"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import StudentAssignmentList from './student/StudentAssignmentList.vue';
import StudentAssignment from './student/StudentAssignment.vue';    

// 视图状态：list-作业列表, detail-作业详情
const viewState = ref('list');
const currentAssignmentId = ref(null);

// 选择作业，进入作答页面
const handleSelectAssignment = (assignmentId) => {
  console.log('作答页面，作业ID:', assignmentId);
  currentAssignmentId.value = assignmentId;
  viewState.value = 'detail';
};

// 返回作业列表
const handleBackToList = () => {
  viewState.value = 'list';
  currentAssignmentId.value = null;
};
</script>

<style scoped>
.student-assignment-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>