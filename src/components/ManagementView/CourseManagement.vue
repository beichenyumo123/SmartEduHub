<template>
  <div class="course-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <CourseManagementData 
          @course-selected="handleCourseSelected"
          ref="courseDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <CourseManagementAction 
          :selected-course="selectedCourse"
          @course-deleted="handleCourseDeleted"
          @course-added="handleCourseAdded"
          @course-updated="handleCourseUpdated"
          @refresh-courses="refreshCourseList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import CourseManagementData from './CourseManagement/CourseManagementData.vue';
import CourseManagementAction from './CourseManagement/CourseManagementAction.vue';

export default {
  name: 'CourseManagement',
  components: {
    CourseManagementData,
    CourseManagementAction
  },
  data() {
    return {
      selectedCourse: null
    };
  },
  methods: {
    // 处理课程选择
    handleCourseSelected(course) {
      this.selectedCourse = course;
      this.$emit('course-selected', course);
    },
    
    // 处理课程删除
    handleCourseDeleted(courseId) {
      this.selectedCourse = null;
      this.$emit('course-selected', null);
      this.notifyUpdate();
    },
    
    // 处理课程新增
    handleCourseAdded(newCourse) {
      this.notifyUpdate();
    },
    
    // 处理课程更新
    handleCourseUpdated(updatedCourse) {
      this.selectedCourse = updatedCourse;
      this.$emit('course-selected', updatedCourse);
      this.notifyUpdate();
    },
    
    // 刷新课程列表
    refreshCourseList() {
      if (this.$refs.courseDataComponent) {
        this.$refs.courseDataComponent.fetchCourses();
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
.course-management {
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