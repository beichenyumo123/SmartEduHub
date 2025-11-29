<template>
  <div class="personal-center-container">
    <div class="personal-header">
      <h2 class="page-title">个人中心</h2>
    </div>
    
    <!-- 个人信息视图 -->
    <PersonalInformation 
      v-if="currentView === 'information'"
      @switch-to-password="handleSwitchToPassword"
    />
    
    <!-- 密码修改视图 -->
    <UpdatePassword 
      v-if="currentView === 'password'"
      @switch-to-information="handleSwitchToInformation"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import PersonalInformation from './personal/PersonalInformation.vue';
import UpdatePassword from './personal/UpdatePassword.vue';

// 控制当前显示的视图
const currentView = ref('information');

// 切换到密码修改视图
const handleSwitchToPassword = () => {
  currentView.value = 'password';
};

// 切换回个人信息视图
const handleSwitchToInformation = () => {
  currentView.value = 'information';
};
</script>

<style scoped>
.personal-center-container {
  width: 100%;
  height: 100%;
  padding: 20px;
  box-sizing: border-box;
  background-color: #FCF9F2;
}

.personal-header {
  padding: 12px 16px;
  margin-bottom: 20px;
  border-radius: 12px;
  background-color: #F8F1E0;
  border: 1px solid #E0D2B5;
}

.page-title {
  margin: 0;
  font-size: 20px;
  color: #5D4037;
}
</style>