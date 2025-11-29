<template>
  <div class="assignment-container">
    <!-- 根据用户角色展示不同视图 -->
    <AssignmentTeacherView v-if="role === 'teacher'" />
    <AssignmentStudentView v-if="role === 'student'" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
// import { getUserInfo } from '@/utils/UserInfoUtils.js';
import { getUserRoleFromToken } from '@/utils/JwtUtils.js';
import AssignmentTeacherView from './assignment/AssignmentTeacherView.vue';
import AssignmentStudentView from './assignment/AssignmentStudentView.vue';

const role = ref(getUserRoleFromToken());

onMounted(() => {
  role.value = getUserRoleFromToken();
    console.log('Role:', role.value); // 调试输出
});
</script>

<style scoped>
.assignment-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-color: #FCF9F2;
}
</style>