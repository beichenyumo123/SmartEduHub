<template>
  <div class="tab-container">
    <!-- 左侧选项卡区域 -->
    <div class="tab-sidebar">
      <button 
        v-for="(tab, index) in tabs" 
        :key="index"
        :class="['tab-button', { 'active': currentTab === index }]"
        @click="currentTab = index"
      >
        {{ tab }}
      </button>
    </div>
    
    <!-- 右侧内容区域 -->
    <div class="content-area">
      <!-- 顶部信息栏 -->
      <div class="top-bar">
        <h2>{{ tabs[currentTab] }} - 控制面板</h2>
        <p>最后更新: {{ lastUpdated }}</p>
      </div>
      
      <!-- 主内容区 - 根据当前选项卡显示不同内容 -->
      <div class="main-content">
        <!-- 用户管理选项卡内容 -->
        <template v-if="currentTab === 0">
          <UserManagement 
            @user-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>
        
        <!-- 学科管理选项卡内容 -->
        <template v-if="currentTab === 1">
          <SubjectManagement 
            @subject-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>

        <!-- 课程管理选项卡内容 -->
        <template v-if="currentTab === 2">
          <CourseManagement 
            @course-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>

         <!-- 章节管理选项卡内容 -->
        <template v-if="currentTab === 3">
          <ChapterManagement 
            @chapter-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>

        <!-- 资料管理选项卡内容 -->
        <template v-if="currentTab === 4">
        <MaterialManagement 
        @material-selected="handleItemSelected"
        @refresh-last-updated="updateLastUpdated"
           />
        </template>


        <!-- 作业管理选项卡内容 -->
        <template v-if="currentTab === 5">
          <AssignmentManagement 
            @assignment-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>
        
        <template v-if="currentTab === 6">
          <ApplicationManagement 
            @test-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>
        <!-- 备份管理选项卡内容 -->
        <template v-if="currentTab === 7">
          <BackupManagement 
            @backup-selected="handleItemSelected"
            @refresh-last-updated="updateLastUpdated"
          />
        </template>

        <!-- 其他选项卡的占位内容 -->
        <template v-else>
          <div class="data-section">
            <h3>{{ tabs[currentTab] }}数据概览</h3>
            <p>此区域将展示{{ tabs[currentTab] }}的相关数据</p>
          </div>
          <!-- <div class="action-section">
            <h3>{{ tabs[currentTab] }}操作面板</h3>
            <p>请在左侧选择具体项目进行操作</p>
          </div> -->
        </template>
      </div>
      
      <!-- 底部详情区 -->
      <div class="details-section">
        <h3>详细信息</h3>
        <p v-if="currentTab === 0 && selectedItem">
          当前选中用户: {{ selectedItem.realName }} ({{ selectedItem.username }})
        </p>
        <p v-if="currentTab === 1 && selectedItem">
          当前选中学科: {{ selectedItem.subjectName }} (ID: {{ selectedItem.subjectId }})
        </p>
        <p v-if="currentTab === 2 && selectedItem">
          当前选中课程: {{ selectedItem.courseName }} (ID: {{ selectedItem.courseId }})
        </p>
        <p v-if="currentTab === 3 && selectedItem">
          当前选中章节: {{ selectedItem.chapterTitle }} (ID: {{ selectedItem.chapterId }})
        </p>
        <p v-if="currentTab === 4 && selectedItem">
        当前选中资料: {{ selectedItem.title }} (ID: {{ selectedItem.materialId }})
        </p>
        <p v-if="currentTab === 5 && selectedItem">
          当前选中作业: {{ selectedItem.title }} (ID: {{ selectedItem.assignmentId }})
        </p>
        <p v-if="currentTab === 6 && selectedItem">
          当前选中通知: {{ selectedItem.title }} (ID: {{ selectedItem.applicationId }})
        </p>
        <p v-if="currentTab === 7 && selectedItem">
          当前选中备份: {{ selectedItem.backupName }} (ID: {{ selectedItem.backupId }})
        </p>
        <p v-else>
          此区域展示{{ tabs[currentTab] }}的详细内容和设置
        </p>
      </div>
    </div>
  </div>
</template>

<script>
// 导入用户管理主组件（替代直接导入子组件）
import UserManagement from './ManagementView/UserManagement.vue';
import SubjectManagement from './ManagementView/SubjectManagement.vue';
import CourseManagement from './ManagementView/CourseManagement.vue'; // 新增课程管理组件
import ChapterManagement from './ManagementView/ChapterManagement.vue'; // 新增章节管理组件
import MaterialManagement from './ManagementView/MaterialManagement.vue';
import AssignmentManagement from './ManagementView/AssignmentManagement.vue'; // 新增作业管理组件
import ApplicationManagement from './ManagementView/ApplicationManagement.vue';
import BackupManagement from './ManagementView/BackupManagement.vue';

import App from '@/App.vue';

export default {
  name: 'VerticalTabComponent',
  components: {
    UserManagement,  // 注册用户管理主组件
    SubjectManagement,
    CourseManagement,
    ChapterManagement, // 注册章节管理组件
    MaterialManagement,
    AssignmentManagement,
    ApplicationManagement,
    BackupManagement
  },
  data() {
    return {
      currentTab: 0, // 默认选中第一个选项卡（用户管理）
      tabs: [
        '用户管理',
        '学科管理',
        '课程管理',
        '章节管理',
        '资料管理',
        '作业管理',
        '通知管理',
        '备份管理'
      ],
      lastUpdated: new Date().toLocaleString(),
      selectedItem: null // 存储当前选中的项目（用户或学科）
    };
  },
  methods: {
    // 处理选中项（用户或学科）
    handleItemSelected(item) {
      this.selectedItem = item;
    },
    
    // 更新最后操作时间
    updateLastUpdated() {
      this.lastUpdated = new Date().toLocaleString();
    }
  }
};
</script>

<style scoped>
.tab-container {
  background-color: #2D2D2A; /* Jet */
  width: 100vw;
  height: 100vh;
  display: flex;
  color: white;
  overflow: hidden;
}

.tab-sidebar {
  display: flex;
  flex-direction: column;
  width: 200px;
  padding: 15px 10px;
  gap: 10px;
  background-color: #383835;
  box-sizing: border-box;
}

.tab-button {
  background-color: #C14953; /* Bittersweet shimmer */
  color: white;
  border: none;
  padding: 15px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  text-align: left;
  transition: all 0.3s ease;
}

.tab-button.active {
  background-color: #848FA5; /* Cool gray */
  transform: translateX(5px);
}

.tab-button:not(.active):hover {
  opacity: 0.9;
  transform: translateX(2px);
}

.content-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.top-bar {
  padding: 15px 20px;
  background-color: #40403D;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0; /* 关键：解决flex子元素高度计算问题 */
}

/* 为用户管理组件提供合适的容器样式 */
.main-content > .user-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}

/* 为学科管理组件添加特定样式 */
.main-content > .subject-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.main-content > .course-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.main-content > .chapter-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.main-content > .material-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}
.main-content > .assignment-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}
.main-content > .application-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}
.main-content > .backup-management {
  width: 100%;
  display: flex;
  flex-direction: column;
}
.data-section, .action-section {
  padding: 0; /* 子组件内部已处理padding */
  overflow: hidden; /* 由子组件控制内部滚动 */
}

.data-section {
  flex: 1;
  background-color: #3A3A37;
}

.action-section {
  width: 350px;
  background-color: #454542;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}

.details-section {
  padding: 20px;
  background-color: #353532;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  max-height: 200px;
  overflow-y: auto;
}
/* 调整响应式断点 */
@media (max-width: 992px) {
  .tab-sidebar {
    width: 160px;
  }
}

/* 保持更大的垂直布局断点，确保空间足够时维持水平布局 */
@media (max-width: 800px) {
  .main-content {
    flex-direction: column;
  }
}

/* 响应式调整 */
/* @media (max-width: 992px) {
  .tab-sidebar {
    width: 160px;
  }
  
  .tab-button {
    font-size: 14px;
    padding: 12px 8px;
  }
  
  .action-section {
    width: 300px;
  }
} */

/* @media (max-width: 768px) {
  .main-content {
    flex-direction: column;
  }
  
  .action-section {
    width: 100%;
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
} */
</style>
    