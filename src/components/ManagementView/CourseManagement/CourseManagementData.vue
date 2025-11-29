<template>
  <div class="data-container">
    <!-- 搜索区域 -->
    <div class="search-container">
      <select 
        v-model="selectedSubjectId" 
        class="search-select"
        @change="fetchCourses"
      >
        <option value="">所有学科</option>
        <option 
          v-for="subject in subjects" 
          :key="subject.subjectId"
          :value="subject.subjectId"
        >
          {{ subject.subjectName }}
        </option>
      </select>
      
      <select 
        v-model="selectedTeacherId" 
        class="search-select"
        @change="fetchCourses"
      >
        <option value="">所有教师</option>
        <option 
          v-for="teacher in teachers" 
          :key="teacher.userId"
          :value="teacher.userId"
        >
          {{ teacher.realName }}
        </option>
      </select>

      <input 
        type="text" 
        v-model="searchCourseName"
        placeholder="课程名称" 
        class="search-input"
        @keyup.enter="fetchCourses"
      >
      <button @click="fetchCourses" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingSubjects || loadingTeachers">
      <p v-if="loading">加载课程中...</p>
      <p v-if="loadingSubjects">加载学科列表中...</p>
      <p v-if="loadingTeachers">加载教师列表中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg || subjectError || teacherError">
      <p v-if="errorMsg">课程错误: {{ errorMsg }}</p>
      <p v-if="subjectError">学科错误: {{ subjectError }}</p>
      <p v-if="teacherError">教师错误: {{ teacherError }}</p>
      <button @click="refreshAll" class="retry-btn">重试</button>
    </div>
    
    <!-- 课程列表 -->
    <div class="course-list-container" v-if="!loading && !errorMsg">
      <table class="course-table">
        <thead>
          <tr>
            <th>课程ID</th>
            <th>课程名称</th>
            <th>描述</th>
            <th>教师</th>
            <th>所属学科</th>
            <th>封面图URL</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="course in courses" 
            :key="course.courseId"
            :class="{ 'selected': selectedCourseId === course.courseId }"
            @click="handleCourseSelect(course)"
            class="clickable-row"
          >
            <td>{{ course.courseId }}</td>
            <td>{{ course.courseName }}</td>
            <td>{{ course.description }}</td>
            <td>{{ course.teacherName }}</td>
            <td>{{ course.subjectName }}</td>
            <td class="thumbnail-url"> <!-- 新增封面图URL列 -->
              {{ course.thumbnailUrl || '无' }}
            </td>
          </tr>
          <tr v-if="courses.length === 0">
            <td colspan="6" class="no-data">没有找到匹配的课程</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- 分页控件 -->
    <div class="pagination" v-if="!loading && !errorMsg && total > 0">
      <button @click="goToFirstPage" :disabled="currentPage === 1">首页</button>
      <button @click="goToPrevPage" :disabled="currentPage === 1">前一页</button>
      
      <span class="page-info">
        第 <input 
          type="number" 
          v-model.number="currentPage" 
          :min="1" 
          :max="totalPages"
          @change="handlePageChange"
          class="page-input"
        > 页 / 共 {{ totalPages }} 页
      </span>
      
      <button @click="goToNextPage" :disabled="currentPage === totalPages">后一页</button>
      <button @click="goToLastPage" :disabled="currentPage === totalPages">末页</button>
    </div>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  name: 'CourseManagementData',
  data() {
    return {
      // 搜索筛选相关
      searchCourseName: '',
      selectedSubjectId: '',
      selectedTeacherId: '',
      subjects: [],
      teachers: [],
      
      // 状态管理
      selectedCourseId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      courses: [],
      loading: false,
      loadingSubjects: false,
      loadingTeachers: false,
      errorMsg: '',
      subjectError: '',
      teacherError: ''
    };
  },
  mounted() {
    // 初始化时加载学科和教师列表，再加载课程
    this.fetchSubjects();
    this.fetchTeachers();
  },
  methods: {
    // 刷新所有数据
    refreshAll() {
      this.fetchSubjects();
      this.fetchTeachers();
    },
    
    // 获取学科列表
    async fetchSubjects() {
      this.loadingSubjects = true;
      this.subjectError = '';
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/subject', {
          params: { pageSize: 100 } // 一次性获取较多学科
        });
        
        if (response.data.code === 200) {
          this.subjects = response.data.data.items || [];
        } else {
          this.subjectError = '获取学科列表失败';
          console.error('获取学科列表失败:', response.data.msg);
        }
      } catch (error) {
        this.subjectError = '网络错误，无法获取学科列表';
        console.error('获取学科列表出错:', error);
      } finally {
        this.loadingSubjects = false;
        // 学科加载完成后如果教师也加载完成，再加载课程
        if (!this.loadingTeachers) {
          this.fetchCourses();
        }
      }
    },
    
    // 获取教师列表
    async fetchTeachers() {
      this.loadingTeachers = true;
      this.teacherError = '';
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/users/teacher');
        
        if (response.data.code === 200) {
          this.teachers = response.data.data.items.filter(
            user => user.role === 'teacher'
          );
        } else {
          this.teacherError = '获取教师列表失败';
          console.error('获取教师列表失败:', response.data.msg);
        }
      } catch (error) {
        this.teacherError = '网络错误，无法获取教师列表';
        console.error('获取教师列表出错:', error);
      } finally {
        this.loadingTeachers = false;
        // 教师加载完成后如果学科也加载完成，再加载课程
        if (!this.loadingSubjects) {
          this.fetchCourses();
        }
      }
    },
    
    // 获取课程列表
    async fetchCourses() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        // 添加筛选参数
        if (this.selectedSubjectId) {
          params.subjectId = this.selectedSubjectId;
        }
        if (this.selectedTeacherId) {
          params.teacherId = this.selectedTeacherId;
        }
        if (this.searchCourseName.trim()) {
          params.courseName = this.searchCourseName.trim();
        }
        
        const response = await axios.get('http://localhost:8080/api/management/course/list', { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.courses = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取课程数据失败';
          this.courses = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取课程数据出错:', error);
        this.errorMsg = '网络错误，无法获取课程数据';
        this.courses = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 处理课程选择
    handleCourseSelect(course) {
      if (this.selectedCourseId === course.courseId) {
        this.selectedCourseId = null;
        this.$emit('course-selected', null);
      } else {
        this.selectedCourseId = course.courseId;
        this.$emit('course-selected', {
          courseId: course.courseId,
          courseName: course.courseName,
          description: course.description,
          teacherName: course.teacherName,
          teacherId: course.teacherId,
          subjectId: course.subjectId,
          subjectName: course.subjectName,
          thumbnailUrl: course.thumbnailUrl
        });
      }
    },
    async fetchCourses() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        let url = 'http://localhost:8080/api/management/course/list';
        
        // 根据不同条件选择不同接口
        if (this.searchCourseName.trim()) {
          url = 'http://localhost:8080/api/management/course/select';
          params.courseName = this.searchCourseName.trim();
        } else if (this.selectedSubjectId) {
          url = 'http://localhost:8080/api/management/course/selectBySubject';
          params.subjectId = this.selectedSubjectId;
        } else if (this.selectedTeacherId) {
          url = 'http://localhost:8080/api/management/course/selectByTeacher';
          params.teacherId = this.selectedTeacherId;
        }
        
        const response = await axios.get(url, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.courses = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取课程数据失败';
          this.courses = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取课程数据出错:', error);
        this.errorMsg = '网络错误，无法获取课程数据';
        this.courses = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchCourses();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchCourses();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchCourses();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchCourses();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchCourses();
    }
  }
};
</script>

<style scoped>
.data-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 15px;
  box-sizing: border-box;
  width: 100%;
}

/* 搜索区域样式 */
.search-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
  align-items: center;
}

.search-select {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px;
  border-radius: 6px;
  min-width: 150px;
  cursor: pointer;
}

.search-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px;
  border-radius: 6px;
  width: 200px;
}

.search-btn {
  background-color: #848FA5;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.search-btn:hover {
  background-color: #6d788c;
}

/* 课程列表样式 */
.course-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0;
}

.course-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.course-table th,
.course-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.course-table th {
  background-color: rgba(255, 255, 255, 0.05);
  font-weight: bold;
}

/* 行点击效果 */
.clickable-row {
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.clickable-row:hover {
  background-color: rgba(255, 255, 255, 0.05);
}

.clickable-row.selected {
  background-color: rgba(132, 143, 165, 0.3);
}

.no-data {
  text-align: center;
  padding: 20px;
  color: rgba(255, 255, 255, 0.6);
}

/* 加载和错误状态 */
.loading, .error {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
  gap: 10px;
}

.retry-btn {
  background-color: #848FA5;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
}

/* 分页样式 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 0;
}

.pagination button {
  background-color: #4C4C47;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  display: flex;
  align-items: center;
  gap: 5px;
}

.page-input {
  width: 50px;
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 4px;
  border-radius: 4px;
  text-align: center;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .search-container {
    justify-content: flex-start;
  }
  
  .search-select, .search-input, .search-btn {
    width: 100%;
  }
}
</style>