<template>
  <div class="data-container">
    <!-- 搜索区域 - 右上角的名称输入框和搜索按钮 -->
    <div class="search-container">
      <input 
        type="text" 
        v-model="searchName"
        placeholder="学科名称" 
        class="search-input"
        @keyup.enter="fetchSubjects"
      >
      <button @click="fetchSubjects" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg">
      <p>错误: {{ errorMsg }}</p>
      <button @click="fetchSubjects" class="retry-btn">重试</button>
    </div>
    
    <!-- 学科列表 -->
    <div class="subject-list-container" v-if="!loading && !errorMsg">
      <table class="subject-table">
        <thead>
          <tr>
            <th>学科ID</th>
            <th>学科名称</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="subject in subjects" 
            :key="subject.subjectId"
            :class="{ 'selected': selectedSubjectId === subject.subjectId }"
            @click="handleSubjectSelect(subject)"
            class="clickable-row"
          >
            <td>{{ subject.subjectId }}</td>
            <td>{{ subject.subjectName }}</td>
          </tr>
          <tr v-if="subjects.length === 0">
            <td colspan="2" class="no-data">没有找到匹配的学科</td>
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
  name: 'SubjectManagementData',
  data() {
    return {
      searchName: '',
      selectedSubjectId: null, // 存储当前选中的学科ID
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      subjects: [],
      loading: false,
      errorMsg: ''
    };
  },
  mounted() {
    this.fetchSubjects();
  },
  methods: {
    async fetchSubjects() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        
        let url = 'http://localhost:8080/api/management/subject';
        
        // 如果有搜索名称，使用按名称查询接口
        if (this.searchName.trim()) {
          url = `http://localhost:8080/api/management/subject/${encodeURIComponent(this.searchName.trim())}`;
        }
        
        const response = await axios.get(url, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.subjects = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取学科数据失败';
          this.subjects = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取学科数据出错:', error);
        this.errorMsg = '网络错误，无法获取学科数据';
        this.subjects = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 处理学科选择：点击已选中的行则取消选中
    handleSubjectSelect(subject) {
      if (this.selectedSubjectId === subject.subjectId) {
        // 再次点击已选中的行，取消选中
        this.selectedSubjectId = null;
        this.$emit('subject-selected', null);
      } else {
        // 选中新的行
        this.selectedSubjectId = subject.subjectId;
        this.$emit('subject-selected', {
          subjectId: subject.subjectId,
          subjectName: subject.subjectName
        });
      }
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchSubjects();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchSubjects();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchSubjects();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchSubjects();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchSubjects();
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
  width: 100%; /* 确保占满父容器 */
}


/* 搜索区域样式 */
.search-container {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 10px;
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

/* 学科列表样式 */
/* 确保表格区域充分利用空间 */
.subject-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0; /* 解决flex子元素高度问题 */
}

.subject-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 400px;
}

.subject-table th,
.subject-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.subject-table th {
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
    flex-wrap: wrap;
  }
  
  .search-input {
    width: 100%;
  }
  
  .search-btn {
    width: 100%;
  }
}
</style>
    