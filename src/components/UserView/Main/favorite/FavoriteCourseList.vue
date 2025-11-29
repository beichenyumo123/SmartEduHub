<template>
  <div class="course-list-view">
    <!-- 顶部区域：标题 + 搜索框 -->
    <div class="course-header">
      <h3 class="course-title">收藏列表</h3>
      <!-- <div class="search-area">
        <input
          type="text"
          class="search-input"
          v-model="searchKeyword"
          placeholder="搜索课程..."
          @keyup.enter="handleSearch"
        >
        <button 
          class="btn search-btn"
          @click="handleSearch"
        >
          搜索
        </button>
      </div> -->
    </div>

    <!-- 课程卡片列表 -->
    <div class="course-cards">
      <CourseCard 
        v-for="course in courseList" 
        :key="course.courseId"
        :course="course"
        @click="handleSelectCourse(course.courseId)"
      />
    </div>

    <!-- 分页控件 -->
    <div class="pagination" v-if="totalPages > 1">
      <button 
        class="btn page-btn"
        @click="changePage(pageNum - 1)"
        :disabled="pageNum <= 1"
      >
        上一页
      </button>
      <span class="page-info">
        第 {{ pageNum }} / {{ totalPages }} 页
      </span>
      <button 
        class="btn page-btn"
        @click="changePage(pageNum + 1)"
        :disabled="pageNum >= totalPages"
      >
        下一页
      </button>
    </div>

    <!-- 空列表提示 -->
    <div v-if="courseList.length === 0 && !isLoading" class="empty-tip">
      暂无课程数据
    </div>

    <!-- 加载提示 -->
    <div v-if="isLoading" class="loading-tip">
      加载中...
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import CourseCard from '../course/CourseCard.vue';
import { getUserInfo } from '@/utils/UserInfoUtils.js';
// 定义事件
const emit = defineEmits(['select-course']);

// 状态管理
const courseList = ref([]);
const isLoading = ref(false);
const searchKeyword = ref('');
const pageNum = ref(1);
const pageSize = ref(10);
const total = ref(0);
const totalPages = ref(0);
const userInfo=getUserInfo();

// 页面加载时获取课程列表
onMounted(() => {
  fetchCourseList();
});

// 监听页码变化，重新获取课程列表
watch(pageNum, (newVal) => {
  fetchCourseList();
});

// 获取课程列表
const fetchCourseList = () => {
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get('http://localhost:8080/api/course/list', {
    params: {
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      name: searchKeyword.value || undefined,
      isFavorite: true,
      userId: userInfo.userId
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {

      courseList.value = res.data.data.items || [];
      total.value = res.data.data.total || 0;
      totalPages.value = res.data.data.totalPages || 0;
    } else {
      console.error('获取课程列表失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程列表出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 搜索课程
// const handleSearch = () => {
//   pageNum.value = 1; // 重置为第一页
//   fetchCourseList();
// };

// 切换页码
const changePage = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    pageNum.value = newPage;
  }
};

// 选择课程，查看详情
const handleSelectCourse = (courseId) => {
  emit('select-course', courseId);
};
</script>

<style scoped>
/* 课程列表视图样式 */
.course-list-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 顶部区域样式 */
.course-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.course-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

.search-area {
  display: flex;
  gap: 8px;
  align-items: center;
}

.search-input {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FFFFFF;
  color: #5D4037;
  outline: none;
  width: 200px;
}

/* 课程卡片容器 */
.course-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, 240px); /* 固定卡片宽度 */
  gap: 20px;
  padding: 16px;
  overflow-y: auto;
  flex: 1;
  justify-content: center; /* 卡片不足一行时居中 */
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

/* 分页控件 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.page-info {
  color: #5D4037;
  font-size: 14px;
}

/* 提示信息样式 */
.empty-tip, .loading-tip {
  text-align: center;
  padding: 20px;
  color: #8D6E63;
  font-size: 14px;
}

/* 按钮样式 */
.btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 6px rgba(0, 0, 0, 0.05);
}

.btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.1);
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.search-btn, .page-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}
</style>