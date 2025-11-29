<template>
  <div class="chapter-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <ChapterManagementData 
          @chapter-selected="handleChapterSelected"
          ref="chapterDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <ChapterManagementAction 
          :selected-chapter="selectedChapter"
          :courses="courses"
          @chapter-deleted="handleChapterDeleted"
          @chapter-updated="handleChapterUpdated"
          @refresh-chapters="refreshChapterList"
          @material-added="handleMaterialAdded"
        />
      </div>
    </div>
  </div>
</template>

<script>
import ChapterManagementData from './ChapterManagement/ChapterManagementData.vue';
import ChapterManagementAction from './ChapterManagement/ChapterManagementAction.vue';
import axios from 'axios';

export default {
  name: 'ChapterManagement',
  components: {
    ChapterManagementData,
    ChapterManagementAction
  },
  data() {
    return {
      selectedChapter: null,
      courses: []
    };
  },
  mounted() {
    this.fetchAllCourses();
  },
  methods: {
    // 获取所有课程
    async fetchAllCourses() {
      try {
        const response = await axios.get('http://localhost:8080/api/management/course/findAll');
        if (response.data.code === 200) {
          this.courses = response.data.data || [];
        }
      } catch (error) {
        console.error('获取课程列表失败:', error);
      }
    },
    
    // 处理章节选择
    handleChapterSelected(chapter) {
      this.selectedChapter = chapter;
      this.$emit('chapter-selected', chapter);
    },
    
    // 处理章节删除
    handleChapterDeleted(chapterId) {
      this.selectedChapter = null;
      this.$emit('chapter-selected', null);
      this.notifyUpdate();
    },
    
    // 处理章节更新
    handleChapterUpdated(updatedChapter) {
      this.selectedChapter = updatedChapter;
      this.$emit('chapter-selected', updatedChapter);
      this.notifyUpdate();
    },
    
    // 处理资料添加
    handleMaterialAdded() {
      this.notifyUpdate();
    },
    
    // 刷新章节列表
    refreshChapterList() {
      if (this.$refs.chapterDataComponent) {
        this.$refs.chapterDataComponent.fetchChapters();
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
.chapter-management {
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