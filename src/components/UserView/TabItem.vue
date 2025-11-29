<template>
  <div 
    class="tab-item"
    :class="{ 'tab-item--active': isActive }"
    @click="handleClick"
  >
    <span class="tab-item__icon">{{ icon }}</span>
    <span class="tab-item__text">{{ title }}</span>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue';

// 定义属性
const props = defineProps({
  title: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: false
  }
});

// 定义事件
const emit = defineEmits(['click']);

// 点击事件处理
const handleClick = () => {
  emit('click');
};
</script>

<style scoped>
.tab-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-radius: 12px;
  margin: 8px auto;
  cursor: pointer;
  transition: all 0.3s ease;
  background-color: #F5E8C7;
  color: #6D4C41;
  position: relative;
  z-index: 2;
  width: 66.67%;
  max-width: 66.67%;
  /* 基础阴影 - 向右下45度 */
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.08);
}

.tab-item:hover {
  background-color: #E6D2A9;
  transform: translateX(4px);
  /* 增强hover状态阴影，保持45度方向 */
  box-shadow: 3px 3px 10px rgba(0, 0, 0, 0.12);
}

.tab-item--active {
  background-color: #D4B987;
  color: #5D4037;
  transform: translateX(8px);
  /* 增强选中状态阴影，保持45度方向 */
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.15);
  font-weight: 500;
}

.tab-item__icon {
  font-size: 20px;
  width: 24px;
  text-align: center;
}

.tab-item__text {
  font-size: 16px;
}
</style>
    