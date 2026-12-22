import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Image,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { generateRoute } from '../../src/services/api';
import { useAppStore } from '../../src/store/useAppStore';
import ChatBubble from '../../src/components/ChatBubble';
import { TRAVEL_MODES } from '../../src/constants';
import { ChatMessage, ResultPayload, TravelMode } from '../../src/types';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function HomeScreen() {
  const {
    messages, addMessage, requirement, updateRequirement,
    loading, setLoading, addTrack,
  } = useAppStore();

  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(timer);
  }, [messages.length, loading]);

  const send = async (overrideInput?: string) => {
    const text = (overrideInput ?? input).trim();
    if (!text && !Object.keys(requirement).length) return;
    setInput('');

    addMessage({ id: uid(), type: 'text', payload: { text: text || '帮我生成路线' }, role: 'user', time: Date.now() });
    setLoading(true);
    try {
      const history = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.type === 'text' ? String((m.payload as any).text) : JSON.stringify(m.payload),
      }));
      const data = await generateRoute({ requirement, history, userInput: text });

      data.forEach((msg, i) => {
        const m: ChatMessage = {
          id: uid(), type: msg.type, payload: msg.payload, role: 'assistant',
          time: Date.now() + i,
        };
        addMessage(m);
      });
    } catch (e: any) {
      addMessage({
        id: uid(), type: 'text', role: 'assistant', time: Date.now(),
        payload: { text: `抱歉，请求失败了：${e.message}。请确认后端已启动，且 DeepSeek Key 已配置。` },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChoice = (value: string, label: string) => {
    const fieldMap: Record<string, keyof typeof requirement> = {
      '自驾游': 'travelMode', '公共交通': 'travelMode', '骑行': 'travelMode', '徒步': 'travelMode',
    };
    if (TRAVEL_MODES.includes(value as TravelMode)) {
      updateRequirement({ travelMode: value as TravelMode });
    } else if (fieldMap[value]) {
      updateRequirement({ [fieldMap[value]]: value } as any);
    } else if (/^\d+$/.test(value)) {
      updateRequirement({ days: Number(value) });
    }
    addMessage({ id: uid(), type: 'text', payload: { text: label }, role: 'user', time: Date.now() });
    setTimeout(() => send(`${label}（已选择）`), 50);
  };

  const handleImport = (p: ResultPayload) => {
    addTrack({
      id: uid(),
      title: p.title,
      summary: p.summary,
      travelMode: p.travelMode,
      totalDays: p.totalDays,
      days: p.days,
      tips: p.tips,
      date: requirement.date || new Date().toISOString().slice(0, 10),
      createdAt: Date.now(),
      coverEmoji: '🧭',
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      // Android 用 height 才能随键盘上移；iOS 用 padding
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* 顶部品牌区（避开状态栏/刘海） */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Image source={require('../../assets/images/beizai-mascot.png')} style={styles.mascot} resizeMode="contain" />
        <View>
          <Text style={styles.headerTitle}>背仔熊 · 旅途规划师</Text>
          <Text style={styles.headerSub}>告诉我去哪玩，我帮你安排路线</Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.chat}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {messages.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>你好，我是背仔熊 🐻</Text>
            <Text style={styles.emptyDesc}>直接说"我想去成都玩3天"，或告诉我时间、地点、天数，我来帮你规划路线。</Text>
          </View>
        )}
        {messages.map((m) => (
          <ChatBubble key={m.id} message={m} onChoice={handleChoice} onImport={handleImport} />
        ))}
        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#1B7A43" />
            <Text style={styles.loadingText}>背仔熊正在思考路线...</Text>
          </View>
        )}
      </ScrollView>

      {/* 输入栏（键盘弹起时随 KeyboardAvoidingView 上浮） */}
      <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="说点什么，比如：想去云南玩5天"
          placeholderTextColor="#AAA"
          multiline
          maxLength={500}
          onSubmitEditing={() => send()}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => send()} disabled={loading}>
          <Text style={styles.sendText}>发送</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  header: { flexDirection: 'row', alignItems: 'center', paddingBottom: 14, paddingHorizontal: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  mascot: { width: 46, height: 46, marginRight: 10 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#1B7A43' },
  headerSub: { fontSize: 12, color: '#999', marginTop: 2 },
  chat: { flex: 1 },
  chatContent: { padding: 14, paddingBottom: 20 },
  empty: { padding: 30, alignItems: 'center', marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 10 },
  emptyDesc: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  loadingText: { fontSize: 13, color: '#888' },
  inputBar: { flexDirection: 'row', paddingTop: 10, paddingHorizontal: 10, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EEE', alignItems: 'flex-end' },
  input: { flex: 1, borderWidth: 1, borderColor: '#DDD', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, maxHeight: 100, fontSize: 14, backgroundColor: '#FAFAFA' },
  sendBtn: { marginLeft: 8, backgroundColor: '#1B7A43', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20 },
  sendText: { color: '#FFF', fontSize: 14, fontWeight: '500' },
});
