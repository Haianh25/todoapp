import { create } from 'zustand';
import axios from 'axios';
import { Alert, Platform, Linking } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';

// ⚠️ QUAN TRỌNG: Sửa IP này thành IP máy tính của bạn
const API_URL = 'http://10.100.10.61:3000'; 

// Cấu hình hiển thị thông báo
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface Todo {
  id: number;
  title: string;
  isCompleted: boolean;
  category: string;
  priority: string;
  deadline?: string;
}

interface TodoStore {
  isAuthenticated: boolean;
  todos: Todo[];
  checkLogin: () => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchTodos: () => Promise<void>;
  addTodo: (data: { title: string; category: string; priority: string; deadline?: Date }) => Promise<void>;
  toggleTodo: (id: number, isCompleted: boolean) => Promise<void>;
  deleteTodo: (id: number) => Promise<void>;
  getProgress: () => number;
  requestPermissions: () => Promise<void>;
}

export const useTodoStore = create<TodoStore>((set, get) => ({
  isAuthenticated: false,
  todos: [],

  // --- QUẢN LÝ QUYỀN ---
  requestPermissions: async () => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      });
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      Alert.alert('Cần quyền thông báo', 'Vui lòng vào Cài đặt > Expo Go > Thông báo để bật lên.', [
        { text: 'Mở Cài đặt', onPress: () => Linking.openSettings() },
        { text: 'Hủy', style: 'cancel' }
      ]);
    }
    
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }
  },

  // --- AUTH ---
  checkLogin: async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        set({ isAuthenticated: true });
        get().requestPermissions();
        get().fetchTodos();
      }
    } catch (e) {}
  },

  login: async (email, password) => {
    try {
      const res = await axios.post(`${API_URL}/auth/login`, { email, password });
      const token = res.data.access_token;
      await SecureStore.setItemAsync('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      set({ isAuthenticated: true });
      get().requestPermissions();
      get().fetchTodos();
    } catch (e) { Alert.alert('Lỗi', 'Sai thông tin đăng nhập'); }
  },

  register: async (email, password) => {
    try {
      await axios.post(`${API_URL}/auth/register`, { email, password });
      Alert.alert('Thành công', 'Đăng ký xong!');
    } catch (e) { Alert.alert('Lỗi', 'Email đã tồn tại'); }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('token');
    set({ isAuthenticated: false, todos: [] });
  },

  fetchTodos: async () => {
    try {
      const res = await axios.get(`${API_URL}/todos`);
      set({ todos: res.data });
    } catch (e) {}
  },

  // 🔴 ĐÃ SỬA LOGIC TÍNH GIÂY Ở ĐÂY
  addTodo: async (newTask) => {
    let savedTask = null;

    // 1. Lưu Server
    try {
      const response = await axios.post(`${API_URL}/todos`, newTask);
      savedTask = response.data;
      set((state) => ({ todos: [savedTask, ...state.todos] }));
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể lưu công việc');
      return;
    }

    // 2. Đặt lịch (Dùng logic tính giây để Fix lỗi trên iPhone)
    try {
      if (newTask.deadline) {
        const triggerDate = new Date(newTask.deadline);
        const now = new Date();
        
        // Tính khoảng cách từ giờ đến lúc báo (đơn vị: giây)
        const secondsFromNow = (triggerDate.getTime() - now.getTime()) / 1000;

        console.log(`🕒 Còn lại: ${secondsFromNow} giây nữa sẽ báo`);

        if (secondsFromNow > 0) {
            await Notifications.scheduleNotificationAsync({
              content: {
                  title: "Nhắc nhở công việc 🔔",
                  body: `Đến giờ làm: ${newTask.title}`,
                  sound: true,
                  badge: 1,
                  data: { taskId: savedTask.id }
              },
              // ✅ FIX: Dùng { seconds: ... } thay vì Date object trực tiếp
              trigger: { 
                seconds: Math.floor(secondsFromNow), // Làm tròn xuống
                repeats: false 
              },
            });
            Alert.alert('Đã lên lịch', `Sẽ nhắc sau ${Math.ceil(secondsFromNow / 60)} phút nữa.`);
        } else {
            console.log('⚠️ Thời gian đã qua, không đặt thông báo.');
        }
      }
    } catch (notifError) {
      console.log('Vẫn lỗi Notification:', notifError);
    }
  },

  toggleTodo: async (id, isCompleted) => {
    set((state) => ({ todos: state.todos.map((t) => t.id === id ? { ...t, isCompleted } : t) }));
    try { await axios.patch(`${API_URL}/todos/${id}`, { isCompleted }); } catch(e){}
  },

  deleteTodo: async (id) => {
    set((state) => ({ todos: state.todos.filter((t) => t.id !== id) }));
    try { await axios.delete(`${API_URL}/todos/${id}`); } catch(e){}
  },

  getProgress: () => {
    const { todos } = get();
    if (todos.length === 0) return 0;
    return todos.filter(t => t.isCompleted).length / todos.length;
  }
}));