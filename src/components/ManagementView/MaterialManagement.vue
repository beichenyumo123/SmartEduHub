<template>
  <div class="material-management">
    <div class="management-body">
      <!-- 数据列表区域 -->
      <div class="data-section">
        <MaterialManagementData 
          @material-selected="handleMaterialSelected"
          ref="materialDataComponent"
        />
      </div>
      
      <!-- 操作区域 -->
      <div class="action-section">
        <MaterialManagementAction 
          :selected-material="selectedMaterial"
          @material-deleted="handleMaterialDeleted"
          @material-updated="handleMaterialUpdated"
          @refresh-materials="refreshMaterialList"
        />
      </div>
    </div>
  </div>
</template>

<script>
import MaterialManagementData from './MaterialManagement/MaterialManagementData.vue';
import MaterialManagementAction from './MaterialManagement/MaterialManagementAction.vue';  

export default {
  name: 'MaterialManagement',
  components: {
    MaterialManagementData,
    MaterialManagementAction
  },
  data() {
    return {
      selectedMaterial: null
    };
  },
  methods: {
    // 处理资料选择
    handleMaterialSelected(material) {
      this.selectedMaterial = material;
      this.$emit('material-selected', material);
    },
    
    // 处理资料删除
    handleMaterialDeleted(materialId) {
      this.selectedMaterial = null;
      this.$emit('material-selected', null);
      this.notifyUpdate();
    },
    
    // 处理资料更新
    handleMaterialUpdated(updatedMaterial) {
      this.selectedMaterial = updatedMaterial;
      this.$emit('material-selected', updatedMaterial);
      this.notifyUpdate();
    },
    
    // 刷新资料列表
    refreshMaterialList() {
      if (this.$refs.materialDataComponent) {
        this.$refs.materialDataComponent.fetchMaterials();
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
.material-management {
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

@media (max-width: 1024px) {
  .management-body {
    flex-direction: column;
  }
  .data-section {
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
}
</style>