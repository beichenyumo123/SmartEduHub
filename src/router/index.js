import { createRouter, createWebHistory } from 'vue-router';
// 导入UserView组件（而非原来的Main）
import UserView from '../components/UserView.vue'; 
import Login from '../Login.vue';
import Register from '../Register.vue';
import ManagementView from '../components/ManagementView.vue';
const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'Login', component: Login },
  // 关键：将/main路径指向UserView组件
  { path: '/main', name: 'Main', component: UserView }, 
  { path: '/admin', name: 'Admin', component: ManagementView },
  { path: '/register', name: 'Register', component: Register }
];

const router = createRouter({
  history: createWebHistory(), // 使用HTML5历史模式（推荐，无需#）
  routes
});

export default router;