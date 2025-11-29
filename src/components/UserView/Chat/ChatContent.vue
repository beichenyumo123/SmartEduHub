<template>
  <div class="chat-container">
    <!-- 左侧 2/3：聊天消息区域 -->
    <div class="chat-message-area">
      <!-- 聊天顶部：标题 + 操作按钮 -->
      <div class="chat-header">
        <h3 class="chat-title">
          {{ isInGroup ? `群聊 (${currentGroupName || `ID: ${currentGroupId}`})` : (currentTargetUserName || '私聊') }}
        </h3>
        <div class="chat-actions">
          <!-- 非群聊时显示：创建/加入群聊 -->
          <button 
            v-if="!isInGroup" 
            class="btn chat-btn create-group-btn"
            @click="handleCreateGroup"
          >
            创建群聊
          </button>
          <button 
            v-if="!isInGroup" 
            class="btn chat-btn join-group-btn"
            @click="handleJoinGroup"
          >
            加入群聊
          </button>
          <!-- 群聊时显示：退出群聊 -->
          <button 
            v-if="isInGroup" 
            class="btn chat-btn leave-group-btn"
            @click="handleLeaveGroup"
          >
            退出群聊
          </button>
        </div>
      </div>

      <!-- 消息列表 -->
      <div class="message-list" ref="messageListRef" @scroll="handleMessageListScroll">
        <!-- 加载历史提示 -->
        <div v-if="isLoadingHistory" class="loading-history">
          加载历史消息中...
        </div>
        
        <!-- 消息项：默认头像统一用 🧑 -->
        <div 
          v-for="(msg, index) in messageList" 
          :key="`${msg.id || msg.from}-${msg.to || msg.groupId}-${index}`" 
          :class="['message-item', msg.from === currentUserId ? 'my-message' : 'other-message']"
        >
          <div class="message-avatar">🧑</div>
          <div class="message-content">
            <div class="message-sender">
              {{ msg.fromName || (msg.type === 'system' ? '系统' : '未知用户') }}
            </div>
            <div class="message-bubble">
              {{ msg.message }}
            </div>
            <div class="message-time">
              {{ formatDisplayTime(msg.time || msg.sendTime) }}  <!-- 使用格式化后的时间显示 -->
            </div>
          </div>
        </div>
        
        <!-- 到达最早消息提示 -->
        <div v-if="!hasMoreHistory && messageList.length > 0" class="no-more-history">
          已加载全部历史消息
        </div>
      </div>

      <!-- 消息输入框 -->
      <div class="message-input-area">
        <input
          type="text"
          class="message-input"
          v-model="inputMessage"
          placeholder="请输入消息..."
          @keyup.enter="handleSendMessage"
          :disabled="!wsConnected"
        >
        <button 
          class="btn send-btn"
          @click="handleSendMessage"
          :disabled="!wsConnected || !inputMessage.trim()"
        >
          发送
        </button>
      </div>
    </div>

    <!-- 右侧 1/3：列表 + 系统消息区域 -->
    <div class="chat-sidebar">
      <!-- 上 2/3：群聊 + 在线用户列表 -->
      <div class="chat-list-area">
        <!-- 列表切换标签 -->
        <div class="list-tabs">
          <button 
            class="list-tab"
            :class="{ 'active-tab': activeListTab === 'group' }"
            @click="activeListTab = 'group'"
          >
            群聊列表
          </button>
          <button 
            class="list-tab"
            :class="{ 'active-tab': activeListTab === 'user' }"
            @click="activeListTab = 'user'"
          >
            在线用户
          </button>
        </div>

        <!-- 群聊列表 -->
        <div v-if="activeListTab === 'group'" class="group-list">
          <div 
            v-for="group in groupList" 
            :key="group.id"  
            class="group-item"
            @click="handleSelectGroup(group.id)"
          >
            {{ group.name || `群聊 ${group.id}` }}  <!-- 显示群名称 -->
          </div>
          <div v-if="groupList.length === 0" class="empty-tip">暂无群聊</div>
        </div>

        <!-- 在线用户列表 -->
        <div v-if="activeListTab === 'user'" class="online-user-list">
          <div 
            v-for="(userName, userId) in onlineUsers" 
            :key="userId"
            class="online-user-item"
            @click="handleSelectUser(Number(userId), userName)"  
            :class="{ 'active-user': currentTargetUserId === Number(userId) }"  
          >
            🟢 {{ userName }} (ID: {{ userId }})
          </div>
          <div v-if="Object.keys(onlineUsers).length === 0" class="empty-tip">暂无在线用户</div>
        </div>
      </div>

      <!-- 下 1/3：系统消息通知区 -->
      <div class="system-message-area">
        <h4 class="system-title">系统通知</h4>
        <div class="system-message-list" ref="systemMessageListRef">
          <div 
            v-for="(msg, index) in systemMessageList" 
            :key="index"
            class="system-message-item"
          >
            {{ msg }}
          </div>
        </div>
        <div class="user-infomation">
            当前用户: {{ currentUserName }} (ID: {{ currentUserId }})
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';
const router = useRouter();

// 1. 基础状态定义
const currentUserId = ref(null); // 当前登录用户ID（数字类型）
const currentUserName = ref(''); // 当前登录用户名
const ws = ref(null); // WebSocket实例
const wsConnected = ref(false); // WebSocket连接状态
const isInGroup = ref(false); // 是否在群聊中
const currentGroupId = ref(null); // 当前群聊ID（数字）
const currentGroupName = ref(''); // 当前群聊名称
const currentTargetUserId = ref(null); // 当前私聊目标用户ID（数字）
const currentTargetUserName = ref(''); // 当前私聊目标用户名

// 2. 列表状态
const groupList = ref([]); // 群聊列表（{id: number, name: string}）
const onlineUsers = ref({}); // 在线用户列表（{userId: userName}）
const activeListTab = ref('group'); // 右侧列表激活标签（group/user）

// 3. 消息状态
const messageList = ref([]); // 聊天消息列表
const systemMessageList = ref([]); // 系统消息列表
const inputMessage = ref(''); // 聊天输入框内容

// 4. 历史记录相关状态
const isLoadingHistory = ref(false); // 是否正在加载历史记录
const hasMoreHistory = ref(true); // 是否还有更多历史记录可加载
const currentPage = ref(1); // 当前页码
const pageSize = ref(20); // 每页条数

// 5. DOM引用
const messageListRef = ref(null); // 消息列表DOM
const systemMessageListRef = ref(null); // 系统消息列表DOM

// 工具函数：格式化时间为后端需要的格式 (yyyy-MM-dd HH:mm:ss)
const formatBackendTime = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// 工具函数：格式化显示时间（仅显示时分秒，或完整日期时间）
const formatDisplayTime = (timeStr) => {
  if (!timeStr) return new Date().toLocaleTimeString();
  
  // 处理后端返回的ISO格式时间（如2025-09-13T19:02:53）
  if (timeStr.includes('T')) {
    timeStr = timeStr.replace('T', ' ');
  }
  
  // 如果包含日期部分，只显示时间部分
  if (timeStr.includes(' ')) {
    return timeStr.split(' ')[1];
  }
  return timeStr;
};

// 5. 初始化：获取用户信息 + 建立WebSocket连接
onMounted(() => {
  // 从localStorage获取当前用户信息（登录时存储的）
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
  currentUserId.value = userInfo.userId ? Number(userInfo.userId) : null; // 转为数字
  currentUserName.value = userInfo.username || '默认用户';

  if (!currentUserId.value) {
    addSystemMessage('未获取到用户信息，请重新登录');
    router.push('/login');
    return;
  }

  // 建立WebSocket连接
  initWebSocket();

  // 获取用户已加入的群聊列表
  fetchUserGroups();
});

// 6. 销毁：关闭WebSocket连接
onUnmounted(() => {
  if (ws.value) {
    ws.value.close(1000, '页面关闭');
  }
});

// 7. WebSocket初始化
const initWebSocket = () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      addSystemMessage('未获取到登录令牌，请重新登录');
      router.push('/login');
      return;
    }

    // 验证token格式（JWT通常为3段式字符串）
    if (!token.includes('.')) {
      addSystemMessage('令牌格式错误，请重新登录');
      localStorage.removeItem('token');
      router.push('/login');
      return;
    }

    // 建立WebSocket连接（携带token）
    const wsUrl = `ws://localhost:8080/chat?token=${encodeURIComponent(token)}`;
    ws.value = new WebSocket(wsUrl);

    // 连接成功
    ws.value.onopen = () => {
      wsConnected.value = true;
      addSystemMessage('WebSocket连接成功，可开始聊天');
      // 连接成功后请求在线用户列表
      // requestOnlineUserList();
    };

    // 接收消息
    ws.value.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        handleReceivedMessage(message);
      } catch (error) {
        console.error('JSON解析失败:', error, '原始数据:', event.data);
        addSystemMessage(`收到无效消息: ${event.data.substring(0, 50)}...`);
      }
    };

    // 连接关闭
    ws.value.onclose = (event) => {
      wsConnected.value = false;
      addSystemMessage(`WebSocket连接关闭：${event.reason || '未知原因'}`);
      // 尝试重连（3秒后）
      setTimeout(initWebSocket, 3000);
    };

    // 连接错误
    ws.value.onerror = (error) => {
      wsConnected.value = false;
      addSystemMessage(`WebSocket错误：${error.message || '未知错误'}`);
    };
  } catch (error) {
    addSystemMessage(`WebSocket初始化失败：${error.message}`);
  }
};

// 8. 处理收到的消息
const handleReceivedMessage = (message) => {
  console.log('收到消息:', message);

  // 确保 messageList 是数组
  if (!Array.isArray(messageList.value)) {
    messageList.value = [];
  }

  switch (message.type) {
    // 系统消息
    case 'system':
      addSystemMessage(message.message);
      // 处理创建群聊成功
      const createGroupMatch = message.message.match(/群聊创建成功，群ID：(\d+)，群名称：(.+)/);
      if (createGroupMatch) {
          const groupId = Number(createGroupMatch[1]);
          const groupName = createGroupMatch[2];
          // 添加到群聊列表
          if (!groupList.value.find(g => g.id === groupId)) {
              groupList.value.push({ id: groupId, name: groupName });
          }
      }
      
      // 处理加入群聊成功
      const joinGroupMatch = message.message.match(/已加入群聊：(\d+)，群名称：(.+)/);
      if (joinGroupMatch) {
          const groupId = Number(joinGroupMatch[1]);
          const groupName = joinGroupMatch[2];
          // 更新当前群聊名称
          if (currentGroupId.value === groupId) {
              currentGroupName.value = groupName;
          }
          // 添加到群聊列表
          if (!groupList.value.find(g => g.id === groupId)) {
              groupList.value.push({ id: groupId, name: groupName });
          }
      }
    break;

    // 私聊消息
    case 'user':
      // 显示当前私聊窗口中，自己与目标用户之间的消息
      // 检查消息是否与当前聊天对象相关
      const isRelatedToCurrentChat = 
        (message.from === currentUserId.value && message.to === currentTargetUserId.value) ||
        (message.from === currentTargetUserId.value && message.to === currentUserId.value);
      
      if (isRelatedToCurrentChat) {
        messageList.value.push(message);
        scrollToBottom(messageListRef);
      }
      break;

    // 群聊消息
    case 'group':
      // 仅显示当前群聊的消息
      if (message.to === currentGroupId.value) {
        messageList.value.push(message);
        scrollToBottom(messageListRef);
      }
      break;

    // 在线用户列表更新
    case 'online':
      onlineUsers.value = message.onlineUsers || {};
      addSystemMessage(`在线用户更新，当前在线${Object.keys(onlineUsers.value).length}人`);
      break;

    default:
      addSystemMessage(`收到未知类型消息：${JSON.stringify(message)}`);
  }
};

// 9. 发送聊天消息（私聊/群聊）
const handleSendMessage = () => {
  if (!inputMessage.value.trim() || !wsConnected.value) return;

  // 构建符合规范的消息格式
  const message = {
    message: inputMessage.value.trim(),
    time: formatBackendTime(new Date()) // 使用正确的时间格式
  };

  // 群聊消息
  if (isInGroup.value && currentGroupId.value) {
    message.type = 'group';
    message.to = currentGroupId.value;
    message.isGroup = true;
    console.log('发送群聊消息:', message);
  } 
  // 私聊消息
  else if (currentTargetUserId.value) {
    message.type = 'user';
    message.to = currentTargetUserId.value;
    message.from = currentUserId.value;
  } 
  // 无目标
  else {
    addSystemMessage('请先选择聊天对象（群聊或在线用户）');
    return;
  }


  // 发送WebSocket消息
  ws.value.send(JSON.stringify(message));
  scrollToBottom(messageListRef);
  // 清空输入框
  inputMessage.value = '';
};

// 10. 群聊操作：创建群聊
const handleCreateGroup = () => {
  if (!wsConnected.value) {
    addSystemMessage('WebSocket未连接，无法创建群聊');
    return;
  }

  const groupName = prompt('请输入群聊名称：');
  if (!groupName?.trim()) {
    addSystemMessage('群聊名称不能为空');
    return;
  }

  // 发送创建群聊命令（符合系统消息规范）
  const createGroupMsg = {
    type: 'system',
    command: 'create_group',
    message: groupName.trim(), // 群聊名称
    time: formatBackendTime(new Date()) // 使用正确的时间格式
  };
  ws.value.send(JSON.stringify(createGroupMsg));
};

// 11. 群聊操作：加入群聊
const handleJoinGroup = () => {
  if (!wsConnected.value) {
    addSystemMessage('WebSocket未连接，无法加入群聊');
    return;
  }

  const groupId = prompt('请输入要加入的群聊ID：');
  if (!groupId || isNaN(groupId)) {
    addSystemMessage('请输入有效的群聊ID（数字）');
    return;
  }
  const parsedGroupId = Number(groupId);

  // 发送加入群聊命令（符合系统消息规范）
  const joinGroupMsg = {
    type: 'system',
    command: 'join_group',
    to: parsedGroupId,
    time: formatBackendTime(new Date()) // 使用正确的时间格式
  };
  ws.value.send(JSON.stringify(joinGroupMsg));

  // 加入成功后切换到该群聊（实际需等后端反馈）
  isInGroup.value = true;
  currentGroupId.value = parsedGroupId;
  currentTargetUserId.value = null;
  currentTargetUserName.value = '';
  messageList.value = []; // 清空历史消息
  
  // 重置分页状态并加载历史记录
  resetPagination();
  fetchGroupChatHistory(parsedGroupId);
  
  addSystemMessage(`正在加入群聊 ${parsedGroupId}...`);
};

// 12. 群聊操作：退出群聊
const handleLeaveGroup = () => {
  if (!wsConnected.value || !isInGroup.value || !currentGroupId.value) return;

  if (!confirm(`确定要退出群聊 ${currentGroupName || currentGroupId.value} 吗？`)) return;

  // 发送退出群聊命令（符合系统消息规范）
  const leaveGroupMsg = {
    type: 'system',
    command: 'leave_group',
    to: currentGroupId.value,
    time: formatBackendTime(new Date()) // 使用正确的时间格式
  };
  ws.value.send(JSON.stringify(leaveGroupMsg));

  // 清除群聊相关状态
  resetGroupState();
};

// 13. 列表操作：选择群聊
const handleSelectGroup = (groupId) => {
  if (!wsConnected.value) {
    addSystemMessage('WebSocket未连接，无法进入群聊');
    return;
  }
  groupId = Number(groupId); // 确保为数字

  // 先退出当前群聊（如果有的话）
  if (isInGroup.value && currentGroupId.value && currentGroupId.value !== groupId) {
    const leaveMsg = {
      type: 'system',
      command: 'leave_group',
      to: currentGroupId.value,
      time: formatBackendTime(new Date()) // 使用正确的时间格式
    };
    ws.value.send(JSON.stringify(leaveMsg));
  }

  // 加入新群聊（符合系统消息规范）
  const joinMsg = {
    type: 'system',
    command: 'join_group',
    to: groupId,
    time: formatBackendTime(new Date()) // 使用正确的时间格式
  };
  ws.value.send(JSON.stringify(joinMsg));

  // 更新状态
  isInGroup.value = true;
  currentGroupId.value = groupId;
  // 更新群名称
  const group = groupList.value.find(g => g.id === groupId);
  currentGroupName.value = group?.name || '';
  currentTargetUserId.value = null;
  currentTargetUserName.value = '';
  messageList.value = [];
  
  // 重置分页状态并加载历史记录
  resetPagination();
  fetchGroupChatHistory(groupId);
  
  addSystemMessage(`正在加入群聊 ${groupId}...`);
};

// 14. 列表操作：选择私聊用户
const handleSelectUser = (userId, userName) => {
  if (!wsConnected.value) {
    addSystemMessage('WebSocket未连接，无法发起私聊');
    return;
  }

  isInGroup.value = false;
  currentTargetUserId.value = userId;
  currentTargetUserName.value = userName;
  currentGroupId.value = null;
  currentGroupName.value = '';
  messageList.value = []; // 清空历史消息
  
  // 重置分页状态并加载历史记录
  resetPagination();
  fetchUserChatHistory(currentUserId.value, userId);
  
  addSystemMessage(`开始与 ${userName}（ID: ${userId}） 私聊`);
};

// 15. 历史记录操作：获取用户聊天记录
const fetchUserChatHistory = (fromUserId, toUserId) => {
  if (!fromUserId || !toUserId || isLoadingHistory.value) return;
  
  isLoadingHistory.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`/api/chat/chatHistory/userChatHistory/${fromUserId}/${toUserId}`, {
    params: {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      const { items, totalPages } = res.data.data;
      
      // 转换历史记录格式以适应前端显示
      const formattedMessages = items.map(item => ({
        id: item.id,
        from: item.fromUserId,
        to: item.toUserId,
        message: item.message,
        sendTime: item.sendTime,
        fromName: item.fromUserId === currentUserId.value ? currentUserName.value : currentTargetUserName.value
      }));

      
      // 如果是第一页，直接替换，否则添加到前面
      if (currentPage.value === 1) {
        messageList.value = formattedMessages;
      } else {
        messageList.value = [...formattedMessages, ...messageList.value];
      }
      
      // 判断是否还有更多历史记录
      hasMoreHistory.value = currentPage.value < totalPages;
      
      // 如果是第一页，滚动到底部，否则保持在当前位置
      if (currentPage.value === 1) {
        scrollToBottom(messageListRef);
      } else {
        // 计算滚动位置，保持在加载前的相对位置
        nextTick(() => {
          if (messageListRef.value) {
            const scrollHeightAfter = messageListRef.value.scrollHeight;
            const scrollHeightBefore = scrollHeightAfter - formattedMessages.length * 100; // 估算每条消息高度
            messageListRef.value.scrollTop = scrollHeightAfter - scrollHeightBefore;
          }
        });
      }
    } else {
      addSystemMessage('获取聊天历史记录失败: ' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('获取用户聊天历史失败:', err);
    addSystemMessage('获取聊天历史记录失败: ' + (err.message || '网络错误'));
  }).finally(() => {
    isLoadingHistory.value = false;
  });
};

// 16. 历史记录操作：获取群聊聊天记录
const fetchGroupChatHistory = (groupId) => {
  if (!groupId || isLoadingHistory.value) return;
  
  isLoadingHistory.value = true;
  const token = localStorage.getItem('token');
  
  axios.get(`/api/chat/chatHistory/groupChatHistory/${groupId}`, {
    params: {
      pageNum: currentPage.value,
      pageSize: pageSize.value
    },
    headers: { 
      'Satoken': `Bearer ${token}` 
    }
  }).then(res => {
    if (res.data.code === 200 && res.data.data) {
      const { items, totalPages } = res.data.data;
      
      // 转换历史记录格式以适应前端显示
      const formattedMessages = items.map(item => ({
        id: item.id,
        from: item.fromUserId,
        to: item.groupId,
        groupId: item.groupId,
        message: item.message,
        sendTime: item.sendTime,
        fromName: item.fromUserName
      }));
      
      // 如果是第一页，直接替换，否则添加到前面
      if (currentPage.value === 1) {
        messageList.value = formattedMessages;
      } else {
        messageList.value = [...formattedMessages, ...messageList.value];
      }
      
      // 判断是否还有更多历史记录
      hasMoreHistory.value = currentPage.value < totalPages;
      
      // 如果是第一页，滚动到底部，否则保持在当前位置
      if (currentPage.value === 1) {
        scrollToBottom(messageListRef);
      } else {
        // 计算滚动位置，保持在加载前的相对位置
        nextTick(() => {
          if (messageListRef.value) {
            const scrollHeightAfter = messageListRef.value.scrollHeight;
            const scrollHeightBefore = scrollHeightAfter - formattedMessages.length * 100; // 估算每条消息高度
            messageListRef.value.scrollTop = scrollHeightAfter - scrollHeightBefore;
          }
        });
      }
    } else {
      addSystemMessage('获取群聊历史记录失败: ' + (res.data.msg || '未知错误'));
    }
  }).catch(err => {
    console.error('获取群聊历史失败:', err);
    addSystemMessage('获取群聊历史记录失败: ' + (err.message || '网络错误'));
  }).finally(() => {
    isLoadingHistory.value = false;
  });
};

// 17. 处理消息列表滚动事件（用于加载更多历史记录）
const handleMessageListScroll = () => {
  if (messageListRef.value && !isLoadingHistory.value && hasMoreHistory.value) {
    // 当滚动到顶部时加载更多历史记录
    if (messageListRef.value.scrollTop <= 10) {
      currentPage.value++;
      if (isInGroup.value && currentGroupId.value) {
        fetchGroupChatHistory(currentGroupId.value);
      } else if (currentTargetUserId.value) {
        fetchUserChatHistory(currentUserId.value, currentTargetUserId.value);
      }
    }
  }
};

// 18. 重置分页状态
const resetPagination = () => {
  currentPage.value = 1;
  hasMoreHistory.value = true;
  isLoadingHistory.value = false;
};

// 19. 工具函数：添加系统消息
const addSystemMessage = (content) => {
  if (!Array.isArray(systemMessageList.value)) {
    systemMessageList.value = [];
  }
  const time = new Date().toLocaleTimeString();
  systemMessageList.value.push(`[${time}] ${content}`);
  scrollToBottom(systemMessageListRef);
};

// 20. 工具函数：滚动到列表底部
const scrollToBottom = (ref) => {
  nextTick(() => {
    if (ref.value) {
      ref.value.scrollTop = ref.value.scrollHeight;
    }
  });
};

// 21. 重置群聊状态
const resetGroupState = () => {
  isInGroup.value = false;
  currentGroupId.value = null;
  currentGroupName.value = '';
  messageList.value = [];
  addSystemMessage('已退出当前群聊');
};

// 22. 请求用户已加入的群聊列表
const fetchUserGroups = () => {
  axios.get('/api/chat/groups', {
    headers: { 'Satoken': `Bearer ${localStorage.getItem('token')}` }
  }).then(res => {
    if (res.data && Array.isArray(res.data)) {
      groupList.value = res.data.map(group => ({
        id: Number(group.groupId),
        name: group.groupName
      }));
    }
  }).catch(err => {
    addSystemMessage('获取群聊列表失败: ' + err.message);
    // 使用本地缓存
    const cachedGroups = localStorage.getItem('groupList');
    if (cachedGroups) {
      groupList.value = JSON.parse(cachedGroups);
    }
  });
};

// 23. 请求在线用户列表（符合规范）
const requestOnlineUserList = () => {
  if (wsConnected.value) {
    ws.value.send(JSON.stringify({
      type: 'online',
      time: formatBackendTime(new Date()) // 使用正确的时间格式
    }));
  }
};

// 监听群聊列表变化，缓存到localStorage
watch(groupList, (newVal) => {
  localStorage.setItem('groupList', JSON.stringify(newVal));
}, { deep: true });

// 监听消息列表变化
watch(
  () => messageList.value,
  (newVal, oldVal) => {
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] messageList变化，触发渲染`);
    console.log(`- 旧消息数: ${oldVal?.length || 0}`);
    console.log(`- 新消息数: ${newVal.length}`);
  },
  { deep: true }
);

// 监听在线用户列表变化
watch(
  () => onlineUsers.value,
  (newVal, oldVal) => {
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] onlineUsers变化，触发渲染`);
    console.log(`- 旧在线用户数: ${Object.keys(oldVal).length}`);
    console.log(`- 新在线用户数: ${Object.keys(newVal).length}`);
  },
  { deep: true }
);
</script>

<style scoped>
.online-user-item.active-user {
  background-color: #D4B987;
  font-weight: bold;
}
/* 整体聊天容器：左右布局 */
.chat-container {
  display: flex;
  width: 100%;
  height: 100%;
  gap: 16px;
  padding: 16px;
  box-sizing: border-box;
}

/* 左侧 2/3：聊天消息区域 */
.chat-message-area {
  width: 66.67%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #E0D2B5;
  overflow: hidden;
}

/* 聊天顶部：标题 + 操作按钮 */
.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #E0D2B5;
  background-color: #F8F1E0;
}

.chat-title {
  margin: 0;
  font-size: 18px;
  color: #5D4037;
}

.chat-actions {
  display: flex;
  gap: 8px;
}

/* 消息列表：可滚动 */
.message-list {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
  background-color: #FCF9F2;
}

/* 加载历史和无更多历史提示 */
.loading-history, .no-more-history {
  text-align: center;
  padding: 8px;
  color: #8D6E63;
  font-size: 12px;
  margin-bottom: 8px;
}

/* 消息项样式 */
.message-item {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  max-width: 80%;
}

/* 自己的消息：右对齐 */
.my-message {
  flex-direction: row-reverse;
  margin-left: auto;
}

/* 头像样式 */
.message-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: #F5E8C7;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 18px;
  flex-shrink: 0;
}

/* 消息内容 */
.message-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.message-sender {
  font-size: 12px;
  color: #8D6E63;
}

/* 消息气泡 */
.message-bubble {
  padding: 8px 12px;
  border-radius: 8px;
  line-height: 1.4;
}

/* 他人消息气泡 */
.other-message .message-bubble {
  background-color: #F5E8C7;
  color: #5D4037;
  border-top-left-radius: 2px;
}

/* 自己消息气泡 */
.my-message .message-bubble {
  background-color: #D4B987;
  color: #5D4037;
  border-top-right-radius: 2px;
}

.message-time {
  font-size: 10px;
  color: #A1887F;
  text-align: right;
}

/* 消息输入区 */
.message-input-area {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid #E0D2B5;
  background-color: #F8F1E0;
}

.message-input {
  flex: 1;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #E0D2B5;
  background-color: #FFFFFF;
  color: #5D4037;
  outline: none;
}

.message-input:disabled {
  background-color: #F0E8D8;
  cursor: not-allowed;
}

/* 右侧 1/3：列表 + 系统消息区域 */
.chat-sidebar {
  width: 33.33%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 上 2/3：列表区域 */
.chat-list-area {
  height: 66.67%;
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #E0D2B5;
  overflow: hidden;
}

/* 列表切换标签 */
.list-tabs {
  display: flex;
  border-bottom: 1px solid #E0D2B5;
  background-color: #F8F1E0;
}

.list-tab {
  flex: 1;
  padding: 12px;
  border: none;
  background: transparent;
  color: #6D4C41;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.list-tab:hover {
  background-color: #F5E8C7;
}

.active-tab {
  background-color: #D4B987;
  color: #5D4037;
}

/* 群聊列表/在线用户列表 */
.group-list, .online-user-list {
  height: calc(100% - 44px);
  padding: 12px;
  overflow-y: auto;
  background-color: #FCF9F2;
}

.group-item, .online-user-item {
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  background-color: #F5E8C7;
  color: #5D4037;
  cursor: pointer;
  transition: all 0.3s ease;
}

.group-item:hover, .online-user-item:hover {
  background-color: #E6D2A9;
  transform: translateX(4px);
}

/* 空列表提示 */
.empty-tip {
  text-align: center;
  color: #8D6E63;
  font-size: 14px;
  padding: 20px;
}

/* 下 1/3：系统消息区域 */
.system-message-area {
  height: 33.33%;
  background-color: #FFFFFF;
  border-radius: 12px;
  box-shadow: 4px 4px 12px rgba(0, 0, 0, 0.05);
  border: 1px solid #E0D2B5;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.system-title {
  margin: 0;
  padding: 8px 12px;
  font-size: 14px;
  color: #5D4037;
  border-bottom: 1px solid #E0D2B5;
  background-color: #F8F1E0;
}

/* 系统消息列表 */
.system-message-list {
  flex: 1;
  padding: 8px 12px;
  overflow-y: auto;
  background-color: #FCF9F2;
  font-size: 12px;
  color: #6D4C41;
}

.system-message-item {
  margin-bottom: 6px;
  padding: 4px 8px;
  border-radius: 4px;
  background-color: #F5E8C7;
}

/* 按钮样式：统一风格 */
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

/* 聊天操作按钮 */
.chat-btn {
  background-color: #F5E8C7;
  color: #6D4C41;
}

.create-group-btn:hover {
  background-color: #E6D2A9;
}

.join-group-btn:hover {
  background-color: #E6D2A9;
}

.leave-group-btn {
  background-color: #F8E0E0;
  color: #D32F2F;
}

.leave-group-btn:hover {
  background-color: #F0C8C8;
}

/* 发送按钮 */
.send-btn, .system-send-btn {
  background-color: #D4B987;
  color: #5D4037;
}

.send-btn:hover, .system-send-btn:hover {
  background-color: #C8A776;
}

/* 滚动条样式优化 */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background-color: #F8F1E0;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background-color: #D4B987;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background-color: #C8A776;
}
/* 系统消息输入区 */
.user-infomation {
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid #E0D2B5;
  background-color: #F8F1E0;
}

</style>
