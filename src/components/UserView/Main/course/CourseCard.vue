<template>
  <div class="course-card" @click="$emit('click')">
    <div class="card-thumbnail">
      <img 
        :src="course.thumbnailUrl" 
        alt="课程封面"
        class="thumbnail-img"
        @error="handleImageError"
      >
    </div>
    <div class="card-info">
      <h4 class="course-name">{{ course.courseName }}</h4>
      <p class="teacher-name">教师: {{ course.teacherName }}</p>
    </div>
  </div>
</template>

<script setup>
import { defineProps } from 'vue';

// 定义组件接收的props
const props = defineProps({
  course: {
    type: Object,
    required: true,
    default: () => ({
      thumbnailUrl: '',
      courseName: '',
      teacherName: '',
      courseId: null
    })
  }
});

// 处理图片加载失败
const handleImageError = (e) => {
  // 加载失败时显示默认图片
  e.target.src = 'https://cdn.pixabay.com/photo/2024/09/23/21/53/hot-air-balloon-9070079_1280.jpg';
};
</script>

<style scoped>
/* 课程卡片 - 关键修改：固定宽高 */
.course-card {
  width: 240px; /* 固定宽度 */
  height: 280px; /* 固定高度 */
  display: flex;
  flex-direction: column;
  background-color: #FFFFFF;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #E0D2B5;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  cursor: pointer;
}

.course-card:hover {
  transform: translateY(-5px);
  box-shadow: 6px 6px 16px rgba(0, 0, 0, 0.1);
}

/* 卡片缩略图 - 固定尺寸 */
.card-thumbnail {
  width: 100%;
  height: 160px; /* 固定高度，确保图片区域大小一致 */
  background-color: #F5E8C7;
  overflow: hidden;
  position: relative;
}

.thumbnail-img {
  width: 100%;
  height: 100%;
  object-fit: cover; /* 保持图片比例，填充整个区域 */
  transition: transform 0.3s ease;
}

.course-card:hover .thumbnail-img {
  transform: scale(1.05);
}

/* 卡片信息区域 - 固定高度，确保整体卡片高度一致 */
.card-info {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1; /* 填充剩余空间 */
}

.course-name {
  margin: 0;
  font-size: 16px;
  color: #5D4037;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}

.teacher-name {
  margin: 0;
  font-size: 14px;
  color: #8D6E63;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}
</style>
