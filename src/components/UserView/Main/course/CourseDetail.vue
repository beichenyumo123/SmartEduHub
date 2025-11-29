<template>
  <div class="course-detail-view">
    <!-- 详情顶部：返回按钮 + 标题 -->
    <div class="detail-header">
      <button 
        class="btn back-btn"
        @click="handleBackToList"
      >
        返回课程列表
      </button>
      <h3 class="detail-title">课程详情</h3>
    </div>

    <!-- 课程基本信息 -->
    <div class="course-basic-info">
      <div class="course-thumbnail">
        <img 
          :src="selectedCourse.thumbnailUrl" 
          alt="课程封面"
          class="thumbnail-img"
          @error="handleImageError"
        >
      </div>
      <div class="course-info">
        <h2 class="detail-course-name">{{ selectedCourse.courseName }}</h2>
        <p class="course-teacher">教师: {{ selectedCourse.teacherName }}</p>
        <p class="course-subject">学科: {{ courseDetail.subjectName || '未知' }}</p>
        <p class="course-description">
          <span class="info-label">课程描述:</span>
          {{ courseDetail.description || '暂无描述' }}
        </p>
        
        <!-- 新增：操作按钮区域 -->
        <div class="course-actions">
          <button 
            class="btn join-btn" 
            @click="handleJoinCourse"
            :disabled="hasJoined || isProcessingJoin"
          >
            <span v-if="!isProcessingJoin">
              {{ hasJoined ? '已加入课程' : '加入课程' }}
            </span>
            <span v-if="isProcessingJoin">处理中...</span>
          </button>
          <button 
            class="btn favorite-btn" 
            @click="handleFavoriteCourse"
            :disabled="isProcessingFavorite"
          >
            <span v-if="!isProcessingFavorite">
              {{ isFavorite ? '取消收藏' : '收藏课程' }}
            </span>
            <span v-if="isProcessingFavorite">处理中...</span>
            <i :class="isFavorite ? 'fas fa-star' : 'far fa-star'"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- 章节列表 -->
    <div class="chapters-container">
      <h4 class="chapters-title">课程章节</h4>
      
      <div 
        v-for="chapter in chapters" 
        :key="chapter.chapterId"
        class="chapter-item"
      >
        <div 
          class="chapter-header"
          @click="toggleChapter(chapter.chapterId)"
        >
          <span class="chapter-order">第 {{ chapter.chapterOrder }} 章</span>
          <span class="chapter-title">{{ chapter.chapterTitle }}</span>
          <span class="chapter-toggle">
            {{ isChapterOpen(chapter.chapterId) ? '▼' : '►' }}
          </span>
        </div>
        
        <!-- 章节资料列表 -->
        <div 
          class="chapter-materials"
          v-if="isChapterOpen(chapter.chapterId)"
        >
          <div v-if="isLoadingMaterialsMap[chapter.chapterId]" class="loading-materials">
            加载资料中...
          </div>
          
           <div v-if="hasMaterials(chapter.chapterId) && !isLoadingMaterialsMap[chapter.chapterId]">
              <div 
                v-for="material in getMaterials(chapter.chapterId)" 
                :key="material.materialId"
                class="material-item"
              >
                <div class="material-info">
                  <span 
                    class="completion-status"
                    :class="{ completed: materialCompletion[material.materialId] }"
                    @click="handleMaterialCompletion(material.materialId)"
                  >
                    {{ materialCompletion[material.materialId] ? '✓' : '○' }}
                  </span>
                  <a 
                    :href="material.url" 
                    target="_blank"
                    class="material-link"
                  >
                    {{ material.title }}
                  </a>
                </div>
                  <span class="material-type">
                    {{ getMaterialTypeText(material.materialType) }}
                  </span>
              </div>
            </div>
          
          <div v-if="!hasMaterials(chapter.chapterId) && !isLoadingMaterialsMap[chapter.chapterId]" class="no-materials">
            该章节暂无资料
          </div>
        </div>
      </div>
      
      <div v-if="chapters.length === 0 && !isLoadingDetail" class="empty-chapters">
        暂无章节数据
      </div>
      
      <div v-if="isLoadingDetail" class="loading-detail">
        加载课程详情中...
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';


// 新增：资料完成状态管理
const materialCompletion = ref({}); // 存储资料完成状态，key为materialId
const isProcessingCompletion = ref({}); // 存储处理中的状态
// 定义props和事件
const props = defineProps({
  courseId: {
    type: [String, Number],
    required: true
  }
});

const emit = defineEmits(['back-to-list']);

// 状态管理
const selectedCourse = ref({});
const courseDetail = ref({});
const chapters = ref([]);
const materials = ref({});
const isLoadingDetail = ref(false);
const isLoadingMaterialsMap = ref({});
const expandedChapters = ref([]);

// 课程操作相关状态
const hasJoined = ref(false);
const isFavorite = ref(false);
const isProcessingJoin = ref(false);
const isProcessingFavorite = ref(false);

const userInfo = getUserInfo();

// 首先定义所有函数
// 获取课程基本信息
const fetchCourseBasicInfo = (courseId) => {
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/course/basic/${courseId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      selectedCourse.value = res.data.data;
    } else {
      console.error('获取课程基本信息失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程基本信息出错:', err);
  });
};

// 检查课程状态（是否已加入、是否已收藏）
const checkCourseStatus = (courseId) => {
  const token = localStorage.getItem('token');
  
  // 检查是否已加入课程
  axios.get(`http://localhost:8080/api/course/checkJoin`, {
    params: {
      userId: userInfo.userId,
      courseId: courseId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      hasJoined.value = res.data.data || false;
    }
  }).catch(err => {
    console.error('检查课程加入状态失败:', err);
  });
  
  // 检查是否已收藏课程
  axios.get(`http://localhost:8080/api/course/checkFavorite`, {
    params: {
      userId: userInfo.userId,
      courseId: courseId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      console.log('检查课程收藏状态:', res.data.data);
      isFavorite.value = res.data.data || false;
    }
  }).catch(err => {
    console.error('检查课程收藏状态失败:', err);
  });
};

// 获取课程详情和章节
const fetchCourseDetail = (courseId) => {
  isLoadingDetail.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/course/detail/${courseId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      if (res.data.data.items && res.data.data.items.length > 0) {
        const firstItem = res.data.data.items[0];
        courseDetail.value = {
          description: firstItem.description,
          subjectName: firstItem.subjectName
        };
        
        chapters.value = res.data.data.items.map(item => ({
          chapterId: item.chapterId,
          chapterOrder: item.chapterOrder,
          chapterTitle: item.chapterTitle
        }));
      }
    } else {
      console.error('获取课程详情失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程详情出错:', err);
  }).finally(() => {
    isLoadingDetail.value = false;
  });
};

// 切换章节展开/折叠状态
const toggleChapter = (chapterId) => {
  const index = expandedChapters.value.indexOf(chapterId);
  if (index === -1) {
    expandedChapters.value.push(chapterId);
    fetchChapterMaterials(chapterId);
  } else {
    expandedChapters.value.splice(index, 1);
  }
};

// 检查章节是否展开
const isChapterOpen = (chapterId) => {
  return expandedChapters.value.includes(chapterId);
};

// 获取章节资料
// 获取章节资料 - 修改后
const fetchChapterMaterials = (chapterId) => {
  isLoadingMaterialsMap.value = {
    ...isLoadingMaterialsMap.value,
    [chapterId]: true
  };
  
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/course/material/${chapterId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200) {
      const chapterMaterials = res.data.data || [];
      materials.value = {
        ...materials.value,
        [chapterId]: chapterMaterials
      };
      
      // 获取资料后查询每个资料的完成状态
      chapterMaterials.forEach(material => {
        fetchMaterialCompletionStatus(material.materialId);
      });
    } else {
      console.error('获取章节资料失败:', res.data.msg);
      materials.value = {
        ...materials.value,
        [chapterId]: []
      };
    }
  }).catch(err => {
    console.error('获取章节资料出错:', err);
    materials.value = {
      ...materials.value,
      [chapterId]: []
    };
  }).finally(() => {
    isLoadingMaterialsMap.value = {
      ...isLoadingMaterialsMap.value,
      [chapterId]: false
    };
  });
};

// 新增：查询资料完成状态
const fetchMaterialCompletionStatus = (materialId) => {
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/progress/isCompleted`, {
    params: {
      userId: userInfo.userId,
      materialId: materialId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      materialCompletion.value = {
        ...materialCompletion.value,
        [materialId]: res.data.data || false
      };
    }
  }).catch(err => {
    console.error('查询资料完成状态失败:', err);
  });
};

// 新增：处理资料完成状态切换
const handleMaterialCompletion = (materialId) => {
  // 如果已经完成则不处理
  if (materialCompletion.value[materialId]) return;
  
  // 如果正在处理中则不重复处理
  if (isProcessingCompletion.value[materialId]) return;
  
  isProcessingCompletion.value = {
    ...isProcessingCompletion.value,
    [materialId]: true
  };
  
  const token = localStorage.getItem('token');
  
  axios.post(`http://localhost:8080/api/progress/add`, {}, {
    params: {
      userId: userInfo.userId,
      materialId: materialId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      // 更新本地状态为已完成
      materialCompletion.value = {
        ...materialCompletion.value,
        [materialId]: true
      };
    } else {
      alert('标记完成失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('标记资料完成出错:', err);
    alert('标记完成失败，请稍后重试');
  }).finally(() => {
    isProcessingCompletion.value = {
      ...isProcessingCompletion.value,
      [materialId]: false
    };
  });
};

// 检查章节是否有资料
const hasMaterials = (chapterId) => {
  return materials.value[chapterId] && materials.value[chapterId].length > 0;
};

// 获取章节资料列表
const getMaterials = (chapterId) => {
  return materials.value[chapterId] || [];
};

// 处理图片加载失败
const handleImageError = (e) => {
  e.target.src = 'https://cdn.pixabay.com/photo/2024/09/23/21/53/hot-air-balloon-9070079_1280.jpg';
};

// 获取资料类型文本
const getMaterialTypeText = (type) => {
  const typeMap = {
    'video': '视频',
    'document': '文档',
    'exercise': '习题',
    'other': '其他'
  };
  return typeMap[type] || '资料';
};

// 返回课程列表
const handleBackToList = () => {
  emit('back-to-list');
};

// 加入课程
const handleJoinCourse = () => {
  if (!selectedCourse.value) return;
  
  isProcessingJoin.value = true;
  const token = localStorage.getItem('token');
  
  
  const courseId = selectedCourse.value.courseId;
  
  axios.post(`http://localhost:8080/api/course/join-course`, {}, {
    params: {
      userId: userInfo.userId,
      courseId: courseId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      hasJoined.value = true;
      alert('成功加入课程！');
    } else {
      alert('加入课程失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('加入课程出错:', err);
    alert('加入课程失败，请稍后重试');
  }).finally(() => {
    isProcessingJoin.value = false;
  });
};

// 收藏/取消收藏课程
const handleFavoriteCourse = () => {
  if (!selectedCourse.value) return;
  
  isProcessingFavorite.value = true;
  const token = localStorage.getItem('token');
  const courseId = selectedCourse.value.courseId;
  console.log('用户ID:', userInfo.userId, '课程ID:', courseId);
  const url = isFavorite.value 
    ? `http://localhost:8080/api/course/drop-course`
    : `http://localhost:8080/api/course/collect-course`;
    

  
  axios.post(url, {}, {
    params: {
      userId: userInfo.userId,
      courseId: courseId
    },
    headers: { 'Satoken': `Bearer ${token}` }
  }).then(res => {
    if (res.data.code === 200) {
      isFavorite.value = !isFavorite.value;
      alert(isFavorite.value ? '收藏成功！' : '取消收藏成功！');
    } else {
      alert((isFavorite.value ? '取消收藏' : '收藏') + '失败：' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('收藏操作出错:', err);
    alert((isFavorite.value ? '取消收藏' : '收藏') + '失败，请稍后重试');
  }).finally(() => {
    isProcessingFavorite.value = false;
  });
};

// 监听courseId变化 - 现在这个watcher放在所有函数定义之后
watch(() => props.courseId, (newVal) => {
  if (newVal) {
    fetchCourseBasicInfo(newVal);
    fetchCourseDetail(newVal);
    checkCourseStatus(newVal);
  }
}, { immediate: true });

// 组件挂载时也执行一次
onMounted(() => {
  if (props.courseId) {
    fetchCourseBasicInfo(props.courseId);
    fetchCourseDetail(props.courseId);
    checkCourseStatus(props.courseId);
  }
});
</script>

<style scoped>
/* 课程详情视图样式 */
.course-detail-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 新增：资料信息和完成状态容器 */
.material-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 新增：完成状态样式 */
.completion-status {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid #D4B987;
  transition: all 0.3s ease;
}

.completion-status.completed {
  background-color: #4CAF50;
  color: white;
  border-color: #4CAF50;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.detail-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

/* 课程基本信息 */
.course-basic-info {
  display: flex;
  gap: 16px;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

.course-thumbnail {
  width: 200px;
  height: 280px;
  border-radius: 8px;
  overflow: hidden;
  background-color: #F5E8C7;
  flex-shrink: 0;
}

.thumbnail-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.course-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-course-name {
  margin: 0;
  font-size: 24px;
  color: #5D4037;
}

.course-teacher, .course-subject {
  margin: 0;
  color: #6D4C41;
  font-size: 16px;
}

.course-description {
  margin: 0;
  color: #5D4037;
  line-height: 1.6;
  flex: 1;
}

.info-label {
  font-weight: bold;
  margin-right: 8px;
}

/* 新增：操作按钮样式 */
.course-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  align-self: flex-start; /* 左对齐 */
}

.join-btn {
  background-color: #4CAF50;
  color: white;
}

.join-btn:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}

.favorite-btn {
  background-color: #FF9800;
  color: white;
  display: flex;
  align-items: center;
  gap: 6px;
}

.favorite-btn i {
  font-size: 14px;
}

/* 章节列表样式 */
.chapters-container {
  flex: 1;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  overflow-y: auto;
}

.chapters-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  color: #5D4037;
  padding-bottom: 8px;
  border-bottom: 1px solid #E0D2B5;
}

.chapter-item {
  margin-bottom: 8px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #E0D2B5;
}

.chapter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #F8F1E0;
  color: #5D4037;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.chapter-header:hover {
  background-color: #F5E8C7;
}

.chapter-order {
  font-weight: bold;
  margin-right: 12px;
  color: #8D6E63;
}

.chapter-title {
  flex: 1;
}

.chapter-toggle {
  font-size: 12px;
  color: #8D6E63;
}

.chapter-materials {
  padding: 12px 16px;
  background-color: #FCF9F2;
}

.material-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px dashed #E0D2B5;
}

.material-item:last-child {
  border-bottom: none;
}

.material-link {
  color: #5D4037;
  text-decoration: none;
  transition: color 0.3s ease;
}

.material-link:hover {
  color: #D4B987;
  text-decoration: underline;
}

.material-type {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 12px;
  background-color: #F5E8C7;
  color: #8D6E63;
}

/* 提示信息样式 */
.empty-chapters, .loading-detail, .loading-materials, .no-materials {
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

.back-btn {
  background-color: #D4B987;
  color: #5D4037;
}
</style>