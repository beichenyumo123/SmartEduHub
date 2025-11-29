<template>
  <div class="data-container">
    <!-- 搜索区域 -->
    <div class="search-container">
      <!-- 章节筛选下拉框 -->
      <select 
        v-model="selectedChapterId" 
        class="search-select"
        @change="fetchMaterials"
      >
        <option value="">所有章节</option>
        <option 
          v-for="chapter in chapters" 
          :key="chapter.chapterId"
          :value="chapter.chapterId"
        >
          {{ chapter.chapterTitle }}
        </option>
      </select>
      
      <!-- 资料标题搜索框 -->
      <input 
        type="text" 
        v-model="searchTitle"
        placeholder="资料标题" 
        class="search-input"
        @keyup.enter="fetchMaterials"
      >
      <button @click="fetchMaterials" class="search-btn">搜索</button>
    </div>
    
    <!-- 加载状态 -->
    <div class="loading" v-if="loading || loadingChapters">
      <p v-if="loading">加载资料中...</p>
      <p v-if="loadingChapters">加载章节列表中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error" v-if="errorMsg || chapterError">
      <p v-if="errorMsg">资料错误: {{ errorMsg }}</p>
      <p v-if="chapterError">章节错误: {{ chapterError }}</p>
      <button @click="refreshAll" class="retry-btn">重试</button>
    </div>
    
    <!-- 资料列表 -->
    <div class="material-list-container" v-if="!loading && !errorMsg">
      <table class="material-table">
        <thead>
          <tr>
            <th>资料ID</th>
            <th>所属章节</th>
            <th>资料类型</th>
            <th>资料标题</th>
            <th>资料链接</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="material in materials" 
            :key="material.materialId"
            :class="{ 'selected': selectedMaterialId === material.materialId }"
            @click="handleMaterialSelect(material)"
            class="clickable-row"
          >
            <td>{{ material.materialId }}</td>
            <td>{{ material.chapterTitle }}</td>
            <td>{{ material.materialType }}</td>
            <td>{{ material.title }}</td>
            <td class="material-url">
              <a :href="material.url" target="_blank" v-if="material.url">查看链接</a>
              <span v-else>无链接</span>
            </td>
          </tr>
          <tr v-if="materials.length === 0">
            <td colspan="5" class="no-data">没有找到匹配的资料</td>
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
  name: 'MaterialManagementData',
  data() {
    return {
      // 搜索筛选相关
      searchTitle: '',
      selectedChapterId: '',
      chapters: [],
      
      // 状态管理
      selectedMaterialId: null,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
      materials: [],
      loading: false,
      loadingChapters: false,
      errorMsg: '',
      chapterError: ''
    };
  },
  mounted() {
    // 初始化时加载章节列表，再加载资料
    this.fetchChapters();
  },
  methods: {
    // 刷新所有数据
    refreshAll() {
      this.fetchChapters();
    },
    
    // 获取章节列表（用于筛选）
    async fetchChapters() {
      this.loadingChapters = true;
      this.chapterError = '';
      
      try {
        const response = await axios.get('http://localhost:8080/api/management/chapter/selectAll');
        
        if (response.data.code === 200) {
          this.chapters = response.data.data || [];
        } else {
          this.chapterError = '获取章节列表失败';
          console.error('获取章节列表失败:', response.data.msg);
        }
      } catch (error) {
        this.chapterError = '网络错误，无法获取章节列表';
        console.error('获取章节列表出错:', error);
      } finally {
        this.loadingChapters = false;
        // 章节加载完成后加载资料
        if (!this.loadingChapters) {
          this.fetchMaterials();
        }
      }
    },
    
    // 获取资料列表（根据条件选择不同接口）
    async fetchMaterials() {
      this.loading = true;
      this.errorMsg = '';
      
      try {
        const params = {
          pageNum: this.currentPage,
          pageSize: this.pageSize
        };
        let apiUrl = 'http://localhost:8080/api/management/material'; // 默认接口（无搜索条件时）
        
        // 添加筛选参数并切换到select接口（有搜索条件时）
        if (this.searchTitle.trim() || this.selectedChapterId) {
          apiUrl = 'http://localhost:8080/api/management/material/select';
          
          if (this.searchTitle.trim()) {
            params.name = this.searchTitle.trim();
          }
          if (this.selectedChapterId) {
            params.chapterId = Number(this.selectedChapterId);
          }
        }
        
        const response = await axios.get(apiUrl, { params });
        
        if (response.data.code === 200) {
          const data = response.data.data;
          this.materials = data.items || [];
          this.total = data.total || 0;
          this.totalPages = data.totalPages || 1;
          this.currentPage = data.pageNum || 1;
        } else {
          this.errorMsg = response.data.msg || '获取资料数据失败';
          this.materials = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取资料数据出错:', error);
        this.errorMsg = '网络错误，无法获取资料数据';
        this.materials = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 处理资料选择
    handleMaterialSelect(material) {
      if (this.selectedMaterialId === material.materialId) {
        this.selectedMaterialId = null;
        this.$emit('material-selected', null);
      } else {
        this.selectedMaterialId = material.materialId;
        this.$emit('material-selected', {
          materialId: material.materialId,
          chapterId: material.chapterId,
          chapterTitle: material.chapterTitle,
          materialType: material.materialType,
          title: material.title,
          url: material.url
        });
      }
    },
    
    // 分页方法
    goToFirstPage() {
      if (this.currentPage !== 1) {
        this.currentPage = 1;
        this.fetchMaterials();
      }
    },
    goToPrevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.fetchMaterials();
      }
    },
    goToNextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
        this.fetchMaterials();
      }
    },
    goToLastPage() {
      if (this.currentPage !== this.totalPages) {
        this.currentPage = this.totalPages;
        this.fetchMaterials();
      }
    },
    handlePageChange() {
      if (this.currentPage < 1) {
        this.currentPage = 1;
      } else if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
      this.fetchMaterials();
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
  background-color: #3A3A37;
  color: rgba(255, 255, 255, 0.9);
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

/* 资料列表样式 */
.material-list-container {
  flex: 1;
  overflow-y: auto;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 0;
}

.material-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.material-table th,
.material-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.material-table th {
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

.material-url a {
  color: #848FA5;
  text-decoration: underline;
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
