<template>
  <div class="learning-report">
    <!-- 左侧区域 (1/3宽度) -->
    <div class="report-left">
      <!-- 课程筛选下拉框 -->
      <div class="course-filter">
        <select 
          class="filter-select" 
          v-model="selectedCourseId" 
          @change="handleCourseChange"
        >
          <option value="">选择课程</option>
          <option 
            v-for="course in joinedCourses" 
            :key="course.courseId"
            :value="course.courseId"
          >
            {{ course.courseName }}
          </option>
        </select>
      </div>

      <!-- 饼状图区域 -->
      <div class="chart-container">
        <canvas id="progressChart" ref="chartCanvas"></canvas>
        <!-- 图例 -->
        <div class="chart-legend">
          <div class="legend-item">
            <span class="legend-color completed"></span>
            <span class="legend-text">已完成</span>
          </div>
          <div class="legend-item">
            <span class="legend-color pending"></span>
            <span class="legend-text">未完成</span>
          </div>
        </div>
      </div>

      <!-- 课程详细信息 -->
      <div class="course-detail" v-if="courseDetail.courseName">
        <h4 class="detail-title">课程详情</h4>
        <div class="detail-item">
          <span class="detail-label">课程名称:</span>
          <span class="detail-value">{{ courseDetail.courseName }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">课程描述:</span>
          <span class="detail-value">{{ courseDetail.description || '无描述信息' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">总资料数:</span>
          <span class="detail-value">{{ courseProgress.totalMaterials || 0 }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">已完成:</span>
          <span class="detail-value">{{ courseProgress.completedMaterials || 0 }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">完成率:</span>
          <span class="detail-value">
            {{ calculateCompletionRate() }}%
          </span>
        </div>
      </div>
    </div>

    <!-- 右侧区域 (2/3宽度) -->
    <div class="report-right">
      <!-- 表格筛选按钮 -->
      <div class="table-filters">
        <button 
          class="btn filter-btn"
          :class="{ 'active': filterStatus === 'all' }"
          @click="handleFilterChange('all')"
        >
          全部资料
        </button>
        <button 
          class="btn filter-btn"
          :class="{ 'active': filterStatus === 'finished' }"
          @click="handleFilterChange('finished')"
        >
          已完成
        </button>
        <button 
          class="btn filter-btn"
          :class="{ 'active': filterStatus === 'unfinished' }"
          @click="handleFilterChange('unfinished')"
        >
          未完成
        </button>
      </div>

      <!-- 资料表格 -->
      <div class="materials-table">
        <table>
          <thead>
            <tr>
              <th>资料标题</th>
              <th>资源URL</th>
              <th>完成情况</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="material in displayedMaterials" :key="material.materialId">
              <td>{{ material.materialTitle }}</td>
              <td>
                <a 
                  :href="material.url" 
                  target="_blank"
                  class="material-link"
                  @click="handleMaterialClick(material)"
                >
                  {{ material.url }}
                </a>
              </td>
              <td>
                <span 
                  class="status-tag"
                  :class="{
                    'completed': material.status === 'finished',
                    'pending': material.status === 'unfinished'
                  }"
                >
                  {{ material.status === 'finished' ? '已完成' : '未完成' }}
                </span>
              </td>
            </tr>
            <tr v-if="displayedMaterials.length === 0 && !isLoading">
              <td colspan="3" class="empty-cell">暂无资料数据</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页控件 -->
      <div class="pagination" v-if="totalPages > 1 && !isLoading">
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

      <!-- 加载提示 -->
      <div v-if="isLoading" class="loading-tip">
        加载中...
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';
import axios from 'axios';
import { getUserInfo } from '@/utils/UserInfoUtils.js';

// 状态管理
const userInfo = getUserInfo();
const userId = userInfo.userId;
const joinedCourses = ref([]);
const selectedCourseId = ref('');
const courseProgress = ref({});
const courseDetail = ref({});
const finishedMaterials = ref([]);
const unfinishedMaterials = ref([]);
const displayedMaterials = ref([]);
const filterStatus = ref('all'); // all, finished, unfinished
const isLoading = ref(false);
const pageNum = ref(1);
const pageSize = ref(10);
const total = ref(0);
const totalPages = ref(0);
const chartCanvas = ref(null);

// 获取用户参加的课程
const fetchJoinedCourses = () => {
  if (!userId) return;
  
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/progress/joined-course/${userId}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      joinedCourses.value = res.data.data;
      // 如果有课程，默认选择第一个
      if (joinedCourses.value.length > 0) {
        selectedCourseId.value = joinedCourses.value[0].courseId;
      }
    } else {
      console.error('获取参加的课程失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取参加的课程出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 获取课程进度
const fetchCourseProgress = () => {
  if (!userId || !selectedCourseId.value) return;
  
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get('http://localhost:8080/api/progress/progress-of-course', {
    params: {
      userId: userId,
      courseId: selectedCourseId.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      courseProgress.value = res.data.data;
      updateChart();
    } else {
      console.error('获取课程进度失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程进度出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 获取课程详细信息
const fetchCourseDetail = () => {
  if (!selectedCourseId.value) return;
  
  const token = localStorage.getItem('token');
  
  axios.get(`http://localhost:8080/api/progress/detail/${selectedCourseId.value}`, {
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      courseDetail.value = res.data.data;
    } else {
      console.error('获取课程详情失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取课程详情出错:', err);
  });
};

// 获取已完成资料
const fetchFinishedMaterials = () => {
  if (!userId || !selectedCourseId.value) return;
  
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get('http://localhost:8080/api/progress/finished', {
    params: {
      userId: userId,
      courseId: selectedCourseId.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      finishedMaterials.value = res.data.data.items.map(item => ({
        ...item,
        status: 'finished'
      }));
      total.value = res.data.data.total;
      totalPages.value = res.data.data.totalPages;
      updateDisplayedMaterials();
    } else {
      console.error('获取已完成资料失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取已完成资料出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 获取未完成资料
const fetchUnfinishedMaterials = () => {
  if (!userId || !selectedCourseId.value) return;
  
  isLoading.value = true;
  const token = localStorage.getItem('token');
  
  axios.get('http://localhost:8080/api/progress/unfinished', {
    params: {
      userId: userId,
      courseId: selectedCourseId.value,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      unfinishedMaterials.value = res.data.data.items.map(item => ({
        ...item,
        status: 'unfinished'
      }));
      total.value = res.data.data.total;
      totalPages.value = res.data.data.totalPages;
      updateDisplayedMaterials();
    } else {
      console.error('获取未完成资料失败:', res.data.msg);
    }
  }).catch(err => {
    console.error('获取未完成资料出错:', err);
  }).finally(() => {
    isLoading.value = false;
  });
};

// 更新显示的资料列表
const updateDisplayedMaterials = () => {
  switch (filterStatus.value) {
    case 'finished':
      displayedMaterials.value = finishedMaterials.value;
      break;
    case 'unfinished':
      displayedMaterials.value = unfinishedMaterials.value;
      break;
    default:
      displayedMaterials.value = [...finishedMaterials.value, ...unfinishedMaterials.value];
  }
};

// 初始化饼图 (原生Canvas实现)
const initChart = () => {
  nextTick(() => {
    const canvas = chartCanvas.value;
    if (!canvas) return;
    
    // 设置Canvas尺寸
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = 200; // 固定高度
    
    // 初始绘制空图表
    drawPieChart(canvas, 0, 0);
  });
};

// 绘制饼图核心函数
const drawPieChart = (canvas, completed, uncompleted) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  // 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const total = completed + uncompleted;
  if (total === 0) {
    // 绘制空状态提示
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#5D4037';
    ctx.textAlign = 'center';
    ctx.fillText('暂无数据', canvas.width / 2, canvas.height / 2);
    return;
  }
  
  // 计算角度
  const completedAngle = (completed / total) * 2 * Math.PI;
  const uncompletedAngle = (uncompleted / total) * 2 * Math.PI;
  
  // 绘制位置与半径
  const centerX = canvas.width / 2;
  const centerY = 90; // 上移一些，留出标题空间
  const radius = Math.min(centerX, centerY) - 20;
  
  // 绘制已完成扇形
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.arc(centerX, centerY, radius, 0, completedAngle);
  ctx.closePath();
  ctx.fillStyle = '#4CAF50';
  ctx.fill();
  
  // 绘制未完成扇形
  ctx.beginPath();
  ctx.moveTo(centerX, centerY);
  ctx.arc(centerX, centerY, radius, completedAngle, completedAngle + uncompletedAngle);
  ctx.closePath();
  ctx.fillStyle = '#FF9800';
  ctx.fill();
  
  // 绘制中心文字 (完成率)
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#5D4037';
  ctx.textAlign = 'center';

  
  // 绘制图表标题
  ctx.font = '16px sans-serif';

};

// 更新饼图数据
const updateChart = () => {
  if (!chartCanvas.value || !courseProgress.value) return;
  
  const completed = courseProgress.value.completedMaterials || 0;
  const total = courseProgress.value.totalMaterials || 0;
  const uncompleted = Math.max(0, total - completed);
  
  drawPieChart(chartCanvas.value, completed, uncompleted);
};

// 计算完成率
const calculateCompletionRate = () => {
  const total = courseProgress.value.totalMaterials || 0;
  if (total === 0) return 0;
  
  const completed = courseProgress.value.completedMaterials || 0;
  return Math.round((completed / total) * 100);
};

// 处理课程变更
const handleCourseChange = () => {
  pageNum.value = 1;
  fetchCourseProgress();
  fetchCourseDetail();
  fetchFinishedMaterials();
  fetchUnfinishedMaterials();
};

// 处理筛选状态变更
const handleFilterChange = (status) => {
  filterStatus.value = status;
  pageNum.value = 1;
  
  if (status === 'finished') {
    fetchFinishedMaterials();
  } else if (status === 'unfinished') {
    fetchUnfinishedMaterials();
  } else {
    fetchFinishedMaterials();
    fetchUnfinishedMaterials();
  }
};

// 处理页码变更
const changePage = (newPage) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    pageNum.value = newPage;
    
    if (filterStatus.value === 'finished') {
      fetchFinishedMaterials();
    } else if (filterStatus.value === 'unfinished') {
      fetchUnfinishedMaterials();
    } else {
      fetchFinishedMaterials();
      fetchUnfinishedMaterials();
    }
  }
};

// 处理资料点击
const handleMaterialClick = (material) => {
    console.log('发送的参数:', { userId, materialId: material.materialId });
  // 只有未完成的资料才需要记录进度
  if (material.status === 'unfinished') {
    const token = localStorage.getItem('token');
    
    axios.post('http://localhost:8080/api/progress/add', 
        {}, // 请求体可为空
        {
            params: { // 这里的参数会被拼接到 URL 后，作为请求参数
            userId: userId,
            materialId: material.materialId
            },
            headers: { 
            'Satoken': `Bearer ${token}`,
            'Content-Type': 'application/json'
            }
        }
    ).then(res => {
      if (res.data.code === 200) {
        // 更新本地状态
        const index = unfinishedMaterials.value.findIndex(
          item => item.materialId === material.materialId
        );
        
        if (index !== -1) {
          const completedItem = { ...unfinishedMaterials.value[index], status: 'finished' };
          unfinishedMaterials.value.splice(index, 1);
          finishedMaterials.value.push(completedItem);
          updateDisplayedMaterials();
          fetchCourseProgress(); // 刷新进度统计
        }
      }
    }).catch(err => {
      console.error('更新资料进度出错:', err);
    });
  }
};

// 页面加载时初始化
onMounted(() => {
  fetchJoinedCourses();
  initChart();
  
  // 监听课程选择变化
  watch(selectedCourseId, (newVal) => {
    if (newVal) {
      fetchCourseProgress();
      fetchCourseDetail();
      fetchFinishedMaterials();
      fetchUnfinishedMaterials();
    }
  });
});
</script>

<style scoped>
.learning-report {
  display: flex;
  height: 100%;
  width: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-color: #FCF9F2;
  gap: 16px;
}

/* 左侧区域样式 */
.report-left {
  width: 33.333%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.course-filter {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
}

.filter-select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FFFFFF;
  color: #5D4037;
  outline: none;
}

.chart-container {
  flex: 0 0 250px;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
}

.chart-legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 15px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #5D4037;
  font-size: 14px;
}

.legend-color {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-color.completed {
  background-color: #4CAF50;
}

.legend-color.pending {
  background-color: #FF9800;
}

.course-detail {
  flex: 1;
  padding: 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-title {
  margin: 0;
  font-size: 16px;
  color: #5D4037;
  padding-bottom: 8px;
  border-bottom: 1px solid #E0D2B5;
}

.detail-item {
  display: flex;
  gap: 12px;
}

.detail-label {
  font-weight: bold;
  color: #5D4037;
  min-width: 80px;
}

.detail-value {
  flex: 1;
  color: #6D4C41;
}

/* 右侧区域样式 */
.report-right {
  width: 66.666%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.table-filters {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 8px 16px;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
}

.materials-table {
  flex: 1;
  background-color: #FFFFFF;
  border-radius: 12px;
  border: 1px solid #E0D2B5;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  overflow: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid #E0D2B5;
}

th {
  background-color: #F8F1E0;
  color: #5D4037;
  font-weight: bold;
  position: sticky;
  top: 0;
}

.material-link {
  color: #1565C0;
  text-decoration: none;
}

.material-link:hover {
  color: #1976D2;
  text-decoration: underline;
}

.status-tag {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.status-tag.completed {
  background-color: #E8F5E9;
  color: #2E7D32;
}

.status-tag.pending {
  background-color: #FFF8E1;
  color: #FF8F00;
}

.empty-cell {
  text-align: center;
  color: #8D6E63;
  padding: 40px;
}

/* 分页控件样式 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  padding: 8px;
}

.page-info {
  color: #5D4037;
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

.filter-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

.filter-btn.active {
  background-color: #D4B987;
  color: #5D4037;
}

.page-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

/* 加载提示样式 */
.loading-tip {
  text-align: center;
  padding: 40px;
  color: #8D6E63;
  font-size: 14px;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>