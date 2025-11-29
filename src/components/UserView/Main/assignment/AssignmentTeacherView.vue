<template>
  <div class="teacher-assignment-view">
    <!-- 作业列表视图 -->
    <TeacherAssignmentList 
      v-if="viewState === 'list'"
      @select-assignment="handleSelectAssignment"
    />
    
    <!-- 提交列表视图 -->
    <AssignmentTeacherSubmission 
      v-if="viewState === 'submissions'"
      :assignment-id="currentAssignmentId"
      @select-submission="handleSelectSubmission"
      @back-to-list="handleBackToList"
    />
    
    <!-- 批改作业视图 -->
    <GradeAssignment 
      v-if="viewState === 'grade'"
      :submission-id="currentSubmissionId"
      :submissions="allSubmissions"
      :current-index="currentSubmissionIndex"
      @back-to-submissions="handleBackToSubmissions"
      @prev-submission="handlePrevSubmission"
      @next-submission="handleNextSubmission"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import TeacherAssignmentList from './teacher/TeacherAssignmentList.vue';
import AssignmentTeacherSubmission from './teacher/AssignmentTeacherSubmission.vue';
import GradeAssignment from './teacher/GradeAssignment.vue';

// 视图状态：list-作业列表, submissions-提交列表, grade-批改作业
const viewState = ref('list');
const currentAssignmentId = ref(null);
const currentSubmissionId = ref(null);
const allSubmissions = ref([]);
const currentSubmissionIndex = ref(0);

// 选择作业，查看提交列表
const handleSelectAssignment = (assignmentId) => {
  currentAssignmentId.value = assignmentId;
  viewState.value = 'submissions';
};

// 返回作业列表
const handleBackToList = () => {
  viewState.value = 'list';
  currentAssignmentId.value = null;
};

// 选择提交，进入批改页面
const handleSelectSubmission = (submissionId, submissions, index) => {
  currentSubmissionId.value = submissionId;
  allSubmissions.value = submissions;
  currentSubmissionIndex.value = index;
  viewState.value = 'grade';
};

// 返回提交列表
const handleBackToSubmissions = () => {
  viewState.value = 'submissions';
  currentSubmissionId.value = null;
};

// 上一个提交
const handlePrevSubmission = () => {
  if (currentSubmissionIndex.value > 0) {
    currentSubmissionIndex.value--;
    currentSubmissionId.value = allSubmissions.value[currentSubmissionIndex.value].submissionId;
  }
};

// 下一个提交
const handleNextSubmission = () => {
  if (currentSubmissionIndex.value < allSubmissions.value.length - 1) {
    currentSubmissionIndex.value++;
    currentSubmissionId.value = allSubmissions.value[currentSubmissionIndex.value].submissionId;
  }
};
</script>

<style scoped>
.teacher-assignment-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>