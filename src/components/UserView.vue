<template>
  <div class="main-window">
    <!-- 左侧选项卡区域 -->
    <div class="sidebar">
      <div class="sidebar__header">
        <h2 class="sidebar__title">学习中心</h2>
      </div>
      
      <div class="tabs-container">
        <div class="tabs-background"></div>
        <div class="tabs-list">
          <TabItem 
            v-for="(tab, index) in filteredTabs" 
            :key="index"
            :title="tab.title"
            :icon="tab.icon"
            :is-active="activeTab === getOriginalIndex(index)"
            @click="activeTab = getOriginalIndex(index)"
          />
        </div>
      </div>
    </div>
    
    <!-- 右侧内容区域：根据选中的选项卡显示不同内容 -->
    <div class="content-area">
      <div class="content-container">
        <!-- 1. 课程内容 -->
        <div v-if="activeTab === 0" class="content-placeholder">
          <CourseContent/>
        </div>

        <!-- 2. 收藏内容 -->
        <div v-if="activeTab === 1" class="content-placeholder">
          <FavoriteContent/>
        </div>

        <!-- 3. 作业内容 -->
        <div v-if="activeTab === 2" class="content-placeholder">
          <AssignmentView/>
        </div>

        <!-- 4. 学习报告 -->
        <div v-if="activeTab === 3" class="content-placeholder">
          <LearningReport/>
        </div>
        
        <!-- 5. 个人中心 -->
        <div v-if="activeTab === 4" class="content-placeholder">
          <PersonalCenter/>
        </div>

        <!-- 6. AI助手 -->
        <!-- <div v-if="activeTab === 5" class="content-placeholder">
          <h3>{{ tabs[activeTab].title }} 内容区域</h3>
          <p>此区域将展示AI答疑、学习建议等功能</p>
        </div> -->

        <!-- 7. 聊天内容 -->
        <div v-if="activeTab === 5" class="chat-content-wrapper">
          <ChatContent/>  
        </div>
        
        <!-- 8. 新增课程（仅对教师可见） -->
        <div v-if="activeTab === 6 && userRole === 'teacher'" class="content-placeholder">
          <AddCourse/>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import TabItem from './UserView/TabItem.vue';
import ChatContent from './UserView/Chat/ChatContent.vue';
import CourseContent from './UserView/Main/CourseContent.vue';
import FavoriteContent from './UserView/Main/FavoriteContent.vue';
import AssignmentView from './UserView/Main/AssignmentView.vue';
import AddCourse from './UserView/Main/course/AddCourse.vue';
import PersonalCenter from './UserView/Main/PersonalCenter.vue';
import LearningReport from './UserView/Main/LearningReport.vue';

import { getUserRoleFromToken } from '@/utils/JwtUtils';

const router = useRouter();

// 选项卡数据
const tabs = [
  { title: '课程', icon: '📚' },
  { title: '收藏', icon: '⭐' },
  { title: '作业', icon: '📝' },
  { title: '学习报告', icon: '📊' },
  { title: '个人中心', icon: '👤' },
  // { title: 'AI助手', icon: '🤖' },
  { title: '聊天', icon: '💬' },
  { title: '新增课程', icon: '➕' }
];

// 当前激活的选项卡索引
const activeTab = ref(0);
const userRole = ref(getUserRoleFromToken());

// 计算属性：根据用户角色过滤选项卡
const filteredTabs = computed(() => {
  if (userRole.value === 'teacher') {
    return tabs; // 教师可以看到所有选项卡
  } else {
    return tabs.filter((tab, index) => index !== 6); // 非教师隐藏"新增课程"选项卡
  }
});

// 获取原始索引（用于处理过滤后的选项卡索引映射）
const getOriginalIndex = (filteredIndex) => {
  if (userRole.value === 'teacher') {
    return filteredIndex; // 教师角色，索引不变
  } else {
    // 非教师角色，需要跳过索引7
    return filteredIndex >= 6 ? filteredIndex + 1 : filteredIndex;
  }
};

// 页面加载时检查登录状态和用户角色
onMounted(() => {
  // 检查本地存储中是否有令牌
  const token = localStorage.getItem('token');
  if (!token) {
    // 无令牌则强制跳转回登录页
    router.push('/login');
    return;
  }
  
  // 设置axios默认请求头
  axios.defaults.headers.common['Satoken'] = `Bearer ${token}`;
  
  // 获取用户角色
  userRole.value = getUserRoleFromToken();
});
</script>

<style scoped>
/* 样式保持不变 */
.main-window {
  display: flex;
  width: 100%;
  height: 100vh;
  background-color: #FCF9F2;
  overflow: hidden;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.sidebar {
  width: 25%;
  background-color: #F8F1E0;
  border-right: 1px solid #E0D2B5;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.sidebar__header {
  padding: 20px;
  border-bottom: 1px solid #E0D2B5;
}

.sidebar__title {
  margin: 0;
  color: #5D4037;
  font-size: 20px;
  font-weight: 600;
}

.tabs-container {
  padding: 10px 0;
  flex-grow: 1;
  overflow-y: auto;
  position: relative;
  box-sizing: border-box;
}

.tabs-background {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  bottom: 10px;
  background-color: #E8DFC8;
  border-radius: 16px;
  box-shadow: 4px 4px 16px rgba(0, 0, 0, 0.1);
  z-index: 1;
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.tabs-list {
  position: relative;
  z-index: 2;
  padding-top: 25%;
  box-sizing: border-box;
}

.content-area {
  width: 75%;
  background-color: #FCF9F2;
  padding: 20px;
  box-sizing: border-box;
}

.content-container {
  width: 100%;
  height: 100%;
  background-color: #FFFFFF;
  border-radius: 16px;
  border: 1px solid #E0D2B5;
  padding: 20px;
  box-sizing: border-box;
  box-shadow: 4px 4px 16px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.content-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #8D6E63;
  background-color: #FCF9F2;
  border-radius: 8px;
}

.content-placeholder h3 {
  font-size: 22px;
  margin-bottom: 10px;
}

.content-placeholder p {
  font-size: 16px;
  opacity: 0.8;
}

/* 聊天内容容器：确保填满父容器 */
.chat-content-wrapper {
  width: 100%;
  height: 100%;
}
</style>