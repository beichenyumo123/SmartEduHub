<template>
  <div class="course-container">
    <!-- 课程列表视图 -->
    <CourseList 
      v-if="!selectedCourseId"
      @select-course="handleSelectCourse"
    />
    
    <!-- 课程详情视图 -->
    <CourseDetail 
      v-else
      :course-id="selectedCourseId"
      @back-to-list="handleBackToList"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import CourseList from './favorite/FavoriteCourseList.vue';
import CourseDetail from './course/CourseDetail.vue';

const selectedCourseId = ref(null);

// 选择课程，查看详情
const handleSelectCourse = (courseId) => {
  selectedCourseId.value = courseId;
};

// 返回课程列表
const handleBackToList = () => {
  selectedCourseId.value = null;
};
</script>

<style scoped>
/* 整体容器 */
.course-container {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-color: #FCF9F2;
}
</style>