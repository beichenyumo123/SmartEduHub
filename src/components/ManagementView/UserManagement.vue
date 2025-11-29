<template>
  <div class="user-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <UserManagementData 
          @user-selected="handleUserSelected"
          ref="userDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <UserManagementAction 
          :selected-user="selectedUser"
          @user-deleted="handleUserDeleted"
          @user-added="handleUserAdded"
          @user-updated="handleUserUpdated"
          @refresh-users="refreshUserList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import UserManagementData from './UserManagement/UserManagementData.vue';
import UserManagementAction from './UserManagement/UserManagementAction.vue';

export default {
  name: 'UserManagement',
  components: {
    UserManagementData,
    UserManagementAction
  },
  data() {
    return {
      selectedUser: null
    };
  },
  methods: {
    // 处理用户选择 - 向父组件(tab.vue)传递选中的用户
    handleUserSelected(user) {
      this.selectedUser = user;
      this.$emit('user-selected', user);
    },
    
    // 处理用户删除
    handleUserDeleted(userId) {
      this.selectedUser = null;
      this.$emit('user-selected', null);
      this.notifyUpdate();
    },
    
    // 处理用户新增
    handleUserAdded(newUser) {
      this.notifyUpdate();
    },
    
    // 处理用户更新
    handleUserUpdated(updatedUser) {
      this.selectedUser = updatedUser;
      this.$emit('user-selected', updatedUser);
      this.notifyUpdate();
    },
    
    // 刷新用户列表
    refreshUserList() {
      if (this.$refs.userDataComponent) {
        this.$refs.userDataComponent.fetchUsers();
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
/* 根容器填充父元素空间（tab.vue的main-content） */
.management-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 主体区域使用flex布局，确保子元素占满空间 */
.management-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0; /* 解决flex子元素高度计算问题 */
}

/* 数据区域固定占比2/3，操作区域1/3，空间足够时保持不变 */
.data-section {
  flex: 2; /* 固定比例 */
  overflow: hidden;
  background-color: #3A3A37; /* 与tab.vue的data-section背景统一 */
}

.action-section {
  flex: 1; /* 固定比例 */
  overflow: hidden;
  background-color: #454542; /* 与tab.vue的action-section背景统一 */
  border-left: 1px solid rgba(255, 255, 255, 0.1); /* 使用tab.vue中的边框样式 */
}

/* 响应式断点与tab.vue保持一致（800px），避免布局冲突 */
@media (max-width: 800px) {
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
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
}
</style>
    