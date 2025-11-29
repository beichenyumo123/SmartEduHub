<template>
  <div class="data-container">
    <!-- 搜索区域 -->
    <div class="search-container">
      <select 
        v-model="selectedCourseId" 
        class="search-select"
        @change="fetchChapters"
      >
        <option value="">所有课程</option>
        <option 
          v-for="course in filteredCourses" 
          :key="course.courseId"
          :value="course.courseId"
        >
          {{ course.courseName }}
        </option>
      </select>

      <div class="search-with-icon">
        <input 
          type="text" 
          v-model="searchChapterTitle"
          placeholder="章节标题" 
          class="search-input"
          @keyup.enter="fetchChapters"
        >
        <button 
          @click="clearSearch" 
          class="clear-search-btn"
          v-if="searchChapterTitle"
        >
          ×
        </button>
      </div>
      <button @click="fetchChapters" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingCourses">
      <p v-if="loading">加载章节中...</p>
      <p v-if="loadingCourses">加载课程列表中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg || courseError">
      <p v-if="errorMsg">章节错误: {{ errorMsg }}</p>
      <p v-if="courseError">课程错误: {{ courseError }}</p>
      <button @click="refreshAll" class="retry-btn">重试</button>
    </div>
    
    <!-- 章节列表 -->
    <div class="chapter-list-container" v-if="!loading && !errorMsg">
      <table class="chapter-table">
        <thead>
          <tr>
            <th>章节ID</th>
            <th>所属课程</th>
            <th>章节标题</th>
            <th>章节顺序</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="chapter in chapters" 
            :key="chapter.chapterId"
            :class="{ 'selected': selectedChapterId === chapter.chapterId }"
            @click="handleChapterSelect(chapter)"
            class="clickable-row"
          >
            <td>{{ chapter.chapterId }}</td>
            <td>{{ chapter.courseName }}</td>
            <td>{{ chapter.chapterTitle }}</td>
            <td>{{ chapter.chapterOrder }}</td>
          </tr>
          <tr v-if="chapters.length === 0">
            <td colspan="4" class="no-data">没有找到匹配的章节</td>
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
  name: 'ChapterManagementData',
  data() {
    return {
      // 搜索筛选相关
      searchChapterTitle: '',
      searchCourseQuery: '',
      selectedCourseId: '',
      allCourses: [], // 存储所有课程
      chapters: [],
      
      // 状态管理
      selectedChapterId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      loading: false,
      loadingCourses: false,
      errorMsg: '',
      courseError: ''
    };
  },
  computed: {
    // 过滤课程列表，实现下拉框搜索功能
    filteredCourses() {
      if (!this.searchCourseQuery.trim()) {
        return this.allCourses;
      }
      const query = this.searchCourseQuery.toLowerCase();
      return this.allCourses.filter(course => 
        course.courseName.toLowerCase().includes(query)
      );
    }
  },
  mounted() {
    this.fetchAllCourses();
  },
  methods: {
    // 刷新所有数据
    refreshAll() {
      this.fetchAllCourses();
    },
    
    // 获取所有课程
    async fetchAllCourses() {
      this.loadingCourses = true;
      this.courseError = '';
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/course/findAll');
        
        if (response.data.code === 200) {
          this.allCourses = response.data.data || [];
          this.fetchChapters();
        } else {
          this.courseError = '获取课程列表失败';
          console.error('获取课程列表失败:', response.data.msg);
        }
      } catch (error) {
        this.courseError = '网络错误，无法获取课程列表';
        console.error('获取课程列表出错:', error);
      } finally {
        this.loadingCourses = false;
      }
    },
    
    // 获取章节列表 - 完全重构此方法
    async fetchChapters() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        let url = 'http://localhost:8080/api/management/chapter';
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        // 根据不同条件调用不同API
        if (this.selectedCourseId && this.searchChapterTitle.trim()) {
          // 同时有课程筛选和标题搜索
          url = `http://localhost:8080/api/management/chapter/findByCourse/${this.selectedCourseId}`;
          params.title = this.searchChapterTitle.trim();
        } else if (this.selectedCourseId) {
          // 只有课程筛选
          url = `http://localhost:8080/api/management/chapter/findByCourse/${this.selectedCourseId}`;
        } else if (this.searchChapterTitle.trim()) {
          // 只有标题搜索
          url = `http://localhost:8080/api/management/chapter/${this.searchChapterTitle.trim()}`;
        }
        
        const response = await axios.get(url, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.chapters = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取章节数据失败';
          this.chapters = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取章节数据出错:', error);
        this.errorMsg = '网络错误，无法获取章节数据';
        this.chapters = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 处理章节选择
    handleChapterSelect(chapter) {
      if (this.selectedChapterId === chapter.chapterId) {
        this.selectedChapterId = null;
        this.$emit('chapter-selected', null);
      } else {
        this.selectedChapterId = chapter.chapterId;
        // 查找完整的课程信息
        const course = this.allCourses.find(c => c.courseId === chapter.courseId) || {};
        this.$emit('chapter-selected', {
          chapterId: chapter.chapterId,
          courseId: chapter.courseId,
          courseName: chapter.courseName || course.courseName || '',
          chapterTitle: chapter.chapterTitle,
          chapterOrder: chapter.chapterOrder,
          // 补充更多信息用于详情展示
          courseDescription: course.description || ''
        });
      }
    },
    
    // 清除搜索条件
    clearSearch() {
      this.searchChapterTitle = '';
      this.fetchChapters();
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchChapters();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchChapters();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchChapters();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchChapters();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchChapters();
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
  min-width: 180px;
  cursor: pointer;
}

.search-with-icon {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.search-input {
  background-color: #4C4C47;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 8px 12px 8px 12px;
  border-radius: 6px;
  width: 100%;
  box-sizing: border-box;
}

.clear-search-btn {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  font-size: 16px;
  padding: 0 4px;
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

/* 章节列表样式 */
.chapter-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0;
}

.chapter-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.chapter-table th,
.chapter-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.chapter-table th {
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
  
  .search-select, .search-btn {
    width: 100%;
  }
}
</style>
