// mobile-app/App.tsx
import React, { useEffect, useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  FlatList, SafeAreaView, StatusBar, Modal,
  KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import { useTodoStore, Todo } from './store';
import { Trash2, Plus, X, LogOut, Calendar, Clock, XCircle } from 'lucide-react-native';
import AuthScreen from './AuthScreen';
import DateTimePicker from '@react-native-community/datetimepicker';

const PRIORITY_COLORS: any = { High: '#EF4444', Medium: '#3B82F6', Low: '#10B981' };

export default function App() {
  const { isAuthenticated, checkLogin, logout, todos, fetchTodos, addTodo, toggleTodo, deleteTodo, getProgress } = useTodoStore();
  
  // UI State
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Personal');
  
  // Date Picker State
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [showPicker, setShowPicker] = useState(false);
  const [mode, setMode] = useState<'date' | 'time'>('date');

  useEffect(() => { checkLogin(); }, []);

  if (!isAuthenticated) return <AuthScreen />;

  const handleCreate = () => {
    if (!title.trim()) return;
    addTodo({ title, priority, category, deadline });
    
    // Reset form
    setTitle('');
    setDeadline(undefined);
    setModalVisible(false);
  };

  // LOGIC CHỌN NGÀY GIỜ (Đã sửa lại cho mượt)
  const showDatepicker = () => {
    setMode('date');
    setShowPicker(true);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    // Nếu người dùng bấm Cancel (Hủy)
    if (event.type === 'dismissed') {
      setShowPicker(false);
      return;
    }

    const currentDate = selectedDate || deadline || new Date();

    if (Platform.OS === 'android') {
      setShowPicker(false); // Tắt bảng Date đi
      
      if (mode === 'date') {
        // Nếu vừa chọn xong Ngày, thì lưu tạm và mở tiếp bảng Giờ
        setDeadline(currentDate);
        setMode('time');
        setTimeout(() => setShowPicker(true), 100); // Mở lại bảng Time
      } else {
        // Nếu vừa chọn xong Giờ, thì lưu lại kết quả cuối cùng
        // Kết hợp ngày đã chọn + giờ vừa chọn
        const finalDate = new Date(deadline || new Date());
        finalDate.setHours(currentDate.getHours());
        finalDate.setMinutes(currentDate.getMinutes());
        setDeadline(finalDate);
      }
    } else {
      // Logic cho iOS (Chọn luôn cả ngày giờ)
      setDeadline(currentDate);
    }
  };

  const clearDeadline = () => {
    setDeadline(undefined); // Xóa thời gian đã chọn
  };

  const formatDeadline = (dateString?: string | Date) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return `${date.getHours()}:${date.getMinutes() < 10 ? '0' : ''}${date.getMinutes()} - ${date.getDate()}/${date.getMonth() + 1}`;
  };

  const progress = getProgress();

  const renderItem = ({ item }: { item: Todo }) => (
    <View style={[styles.card, item.isCompleted && styles.cardCompleted]}>
      <View style={[styles.priorityStrip, { backgroundColor: PRIORITY_COLORS[item.priority] }]} />
      <TouchableOpacity style={styles.cardContent} onPress={() => toggleTodo(item.id, !item.isCompleted)}>
        <View style={styles.cardHeader}>
          <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
            <View style={styles.badge}><Text style={styles.badgeText}>{item.category}</Text></View>
            {item.deadline && (
              <View style={[styles.badge, {backgroundColor: '#FEF3C7'}]}>
                <Clock size={10} color="#D97706" style={{marginRight: 4}} />
                <Text style={{fontSize: 10, color: '#D97706', fontWeight: '700'}}>
                  {formatDeadline(item.deadline)}
                </Text>
              </View>
            )}
          </View>
          {item.isCompleted && <Text style={styles.doneText}>Hoàn thành</Text>}
        </View>
        <Text style={[styles.taskTitle, item.isCompleted && styles.textCompleted]}>{item.title}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => deleteTodo(item.id)} style={styles.deleteBtn}>
        <Trash2 size={20} color="#94A3B8" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.dateText}>Hôm nay</Text>
            <Text style={styles.greeting}>My Tasks 🔔</Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}><LogOut size={20} color="#EF4444" /></TouchableOpacity>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} /></View>
          <Text style={styles.progressText}>{Math.round(progress * 100)}% hoàn thành</Text>
        </View>
      </View>

      <FlatList data={todos} keyExtractor={(item) => item.id.toString()} renderItem={renderItem} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} />

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}><Plus size={32} color="#FFF" /></TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Thêm công việc</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}><X size={24} color="#64748B" /></TouchableOpacity>
            </View>
            
            <TextInput style={styles.input} placeholder="Nhập tên công việc..." value={title} onChangeText={setTitle} autoFocus />
            
            {/* Hàng chọn ngày giờ đã nâng cấp */}
            <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 20}}>
              <TouchableOpacity 
                style={[styles.dateButton, deadline && styles.dateButtonActive]} 
                onPress={showDatepicker}
              >
                <Calendar size={20} color={deadline ? '#FFF' : '#64748B'} />
                <Text style={[styles.dateButtonText, deadline && {color: '#FFF'}]}>
                  {deadline ? formatDeadline(deadline) : 'Đặt lịch nhắc nhở'}
                </Text>
              </TouchableOpacity>

              {/* Nút Xóa (Chỉ hiện khi đã chọn giờ) */}
              {deadline && (
                <TouchableOpacity onPress={clearDeadline} style={styles.clearDateBtn}>
                  <XCircle size={24} color="#EF4444" />
                </TouchableOpacity>
              )}
            </View>

            {/* Picker Logic */}
            {showPicker && (
              <DateTimePicker 
                testID="dateTimePicker"
                value={deadline || new Date()} 
                mode={Platform.OS === 'ios' ? 'datetime' : mode} // iOS cho chọn cả 2, Android từng cái một
                is24Hour={true}
                display="default" 
                onChange={onDateChange} 
              />
            )}

            <View style={styles.optionRow}>
              {['High', 'Medium', 'Low'].map((p) => (
                <TouchableOpacity key={p} style={[styles.optionChip, priority === p && { backgroundColor: PRIORITY_COLORS[p], borderColor: PRIORITY_COLORS[p] }]} onPress={() => setPriority(p)}>
                  <Text style={[styles.optionText, priority === p && { color: '#FFF' }]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.createButton} onPress={handleCreate}>
              <Text style={styles.createButtonText}>Tạo & Lên lịch</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { padding: 24, backgroundColor: '#FFF', paddingBottom: 24 },
  dateText: { fontSize: 14, color: '#64748B', fontWeight: '600' },
  greeting: { fontSize: 26, fontWeight: '800', color: '#0F172A' },
  logoutBtn: { padding: 10, backgroundColor: '#FEF2F2', borderRadius: 12 },
  progressContainer: { marginTop: 16 },
  progressBarBg: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#3B82F6' },
  progressText: { marginTop: 6, fontSize: 12, color: '#64748B', textAlign: 'right' },
  listContent: { padding: 20, paddingBottom: 100 },
  card: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 16, marginBottom: 16, overflow: 'hidden', elevation: 2 },
  cardCompleted: { opacity: 0.6, backgroundColor: '#F1F5F9' },
  priorityStrip: { width: 6, height: '100%' },
  cardContent: { flex: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center' },
  badgeText: { fontSize: 10, color: '#475569', fontWeight: '700' },
  doneText: { fontSize: 10, color: '#10B981', fontWeight: 'bold' },
  taskTitle: { fontSize: 16, fontWeight: '600', color: '#334155' },
  textCompleted: { textDecorationLine: 'line-through', color: '#94A3B8' },
  deleteBtn: { justifyContent: 'center', paddingRight: 16 },
  fab: { position: 'absolute', bottom: 32, right: 24, width: 64, height: 64, borderRadius: 32, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center', elevation: 6 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  input: { backgroundColor: '#F1F5F9', padding: 16, borderRadius: 12, fontSize: 16, marginBottom: 20 },
  optionRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  optionChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', marginRight: 8 },
  optionText: { fontSize: 14, fontWeight: '500' },
  createButton: { backgroundColor: '#3B82F6', padding: 16, borderRadius: 12, alignItems: 'center' },
  createButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  // STYLE MỚI CHO DATE PICKER
  dateButton: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F1F5F9', alignSelf: 'flex-start' },
  dateButtonActive: { backgroundColor: '#0F172A' },
  dateButtonText: { marginLeft: 8, color: '#64748B', fontWeight: '600', fontSize: 14 },
  clearDateBtn: { marginLeft: 12, padding: 8 }, // Style cho nút Xóa
});