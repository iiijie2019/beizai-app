import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Image, Modal, FlatList,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { generateRoute } from '../../src/services/api';
import { useAppStore } from '../../src/store/useAppStore';
import ChatBubble, { normalizeMessage } from '../../src/components/ChatBubble';
import { TRAVEL_MODES } from '../../src/constants';
import { ChatMessage, ResultPayload, TravelMode } from '../../src/types';
import { extractDestination } from '../../src/utils/destination';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function HomeScreen() {
  const {
    messages, addMessage, setMessages, requirement, updateRequirement,
    loading, setLoading, addTrack, showToast,
    conversations, activeConversationId, newConversation, switchConversation, deleteConversation,
  } = useAppStore();

  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  // 同步锁：React state 更新是异步的，连点时必须用 ref 立即拦住第二次请求
  const sendingRef = useRef(false);
  const insets = useSafeAreaInsets();

  // 只有最新一条 choice 可点击，历史 choice 一律禁用
  const lastChoiceId = [...messages]
    .reverse()
    .find((m) => normalizeMessage(m).type === 'choice')?.id;

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(timer);
  }, [messages.length, loading]);

  const send = async (overrideInput?: string, options?: { skipUserMessage?: boolean }) => {
    if (sendingRef.current || loading) return;
    const text = (overrideInput ?? input).trim();
    if (!text && !Object.keys(requirement).length) return;
    sendingRef.current = true;
    if (overrideInput === undefined) setInput('');

    // 自由输入中提取目的地；换了新目的地则开启新一轮需求，避免上一轮天数/方式串台
    let nextRequirement = requirement;
    if (options?.skipUserMessage !== true && text) {
      const found = extractDestination(text);
      if (found && found !== requirement.location) {
        nextRequirement = { location: found };
        updateRequirement(nextRequirement);
      }
    }

    // 选项点击时由 handleChoice 已添加一条用户气泡，这里不再重复添加
    if (!options?.skipUserMessage) {
      addMessage({ id: uid(), type: 'text', payload: { text: text || '帮我生成路线' }, role: 'user', time: Date.now() });
    }
    setLoading(true);
    try {
      // 先过滤出纯文本对话再截取，避免多轮 choice 卡片把首句目的地挤掉
      const latest = useAppStore.getState().messages;
      const source = options?.skipUserMessage ? latest : latest.slice(0, -1);
      const textHistory = source
        .filter((m) => m.type === 'text')
        .map((m) => ({
          role: m.role,
          content: String((m.payload as any)?.text || ''),
        }))
        .filter((m) => m.content);
      const history = textHistory.slice(-16);
      const data = await generateRoute({ requirement: nextRequirement, history, userInput: text });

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
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const handleChoice = (value: string, label: string) => {
    // 连点保护：请求进行中直接忽略，避免并发打后端导致报错
    if (sendingRef.current || loading) return;

    const fieldMap: Record<string, keyof typeof requirement> = {
      '自驾游': 'travelMode', '公共交通': 'travelMode', '骑行': 'travelMode', '徒步': 'travelMode',
    };
    if (TRAVEL_MODES.includes(value as TravelMode)) {
      updateRequirement({ travelMode: value as TravelMode });
    } else if (fieldMap[value]) {
      updateRequirement({ [fieldMap[value]]: value } as any);
    } else if (/^\d+$/.test(value)) {
      updateRequirement({ days: Number(value) });
    } else if (!/^其他/.test(value) && /今天|明天|后天|周末|下周|元旦|新年|春节|过年|除夕|清明|五一|劳动节|端午|中秋|国庆|十一|假期|\d{1,2}月\d{1,2}日|\d{4}-\d{1,2}-\d{1,2}/.test(value)) {
      // 出行时间段选项，写入 date 供后端查询天气/节假日/高速免费
      updateRequirement({ date: value });
    }
    // 把所有未选中的 choice 全部作废，只保留本次点中的那一条为已选状态，杜绝连点旧卡片
    const current = useAppStore.getState().messages;
    const lastChoiceIdx = current.map((m) => m.type === 'choice' && !m.chosen).lastIndexOf(true);
    if (lastChoiceIdx >= 0) {
      const updated = current.map((m, idx) => {
        if (m.type !== 'choice' || m.chosen) return m;
        return { ...m, chosen: idx === lastChoiceIdx ? value : 'expired' };
      });
      setMessages(updated);
    }

    // 只添加这一条用户消息；send 传 skipUserMessage 避免再生成"xxx（已选择）"
    addMessage({ id: uid(), type: 'text', payload: { text: label }, role: 'user', time: Date.now() });
    void send(`${label}（已选择）`, { skipUserMessage: true });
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
    showToast('✓ 已添加到轨迹列表');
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
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>背仔熊 · 旅途规划师</Text>
          <Text style={styles.headerSub}>告诉我去哪玩，我帮你安排路线</Text>
        </View>
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => setShowHistory(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.historyBtnText}>历史</Text>
          {conversations.length > 0 && (
            <Text style={styles.historyCount}>{conversations.length}</Text>
          )}
        </TouchableOpacity>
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
            <Text style={styles.emptyDesc}>直接说"元旦去成都玩3天"，或告诉我想去哪、玩几天、什么时候出发，我会结合天气与节假日帮你规划路线。</Text>
          </View>
        )}
        {messages.map((m) => (
          <ChatBubble
            key={m.id}
            message={m}
            choiceInteractive={m.id === lastChoiceId}
            onChoice={handleChoice}
            onImport={handleImport}
          />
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

      {/* 历史对话列表 */}
      <Modal visible={showHistory} animationType="fade" transparent onRequestClose={() => setShowHistory(false)}>
        <View style={styles.historyMask}>
          <View style={[styles.historyPanel, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyTitle}>历史对话</Text>
              <TouchableOpacity
                style={styles.newChatBtn}
                onPress={() => {
                  newConversation();
                  setShowHistory(false);
                  showToast('✓ 已开启新对话');
                }}
              >
                <Text style={styles.newChatText}>+ 新对话</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setShowHistory(false)}>
                <Text style={styles.closeText}>关闭</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={conversations}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.historyList}
              renderItem={({ item }) => {
                const active = item.id === activeConversationId;
                const d = new Date(item.updatedAt);
                const dateStr = `${d.getMonth() + 1}-${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                return (
                  <View style={[styles.historyRow, active && styles.historyRowActive]}>
                    <TouchableOpacity
                      style={styles.historyRowMain}
                      onPress={() => {
                        switchConversation(item.id);
                        setShowHistory(false);
                      }}
                    >
                      <Text style={styles.historyRowTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.historyRowMeta}>
                        {item.messages.length} 条消息 · {dateStr}{active ? ' · 当前' : ''}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.historyDelBtn}
                      onPress={() => deleteConversation(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.historyDelText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8' },
  header: { flexDirection: 'row', alignItems: 'center', paddingBottom: 14, paddingHorizontal: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerText: { flex: 1 },
  historyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E6F4EA', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  historyBtnText: { fontSize: 12, color: '#1B7A43', fontWeight: '500' },
  historyCount: { fontSize: 10, color: '#FFF', backgroundColor: '#1B7A43', borderRadius: 8, paddingHorizontal: 5, marginLeft: 5, overflow: 'hidden' },
  historyMask: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  historyPanel: { maxHeight: '80%', backgroundColor: '#F7F9F8', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 14 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#E6EAE7' },
  historyTitle: { fontSize: 16, fontWeight: '600', color: '#222', flex: 1 },
  newChatBtn: { backgroundColor: '#1B7A43', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, marginRight: 10 },
  newChatText: { fontSize: 12, color: '#FFF', fontWeight: '500' },
  closeBtn: { paddingHorizontal: 8, paddingVertical: 7 },
  closeText: { fontSize: 12, color: '#888' },
  historyList: { paddingTop: 8, paddingBottom: 20 },
  historyRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#EEE' },
  historyRowActive: { borderColor: '#1B7A43', backgroundColor: '#F0FAF3' },
  historyRowMain: { flex: 1 },
  historyRowTitle: { fontSize: 14, color: '#222', fontWeight: '500' },
  historyRowMeta: { fontSize: 11, color: '#999', marginTop: 5 },
  historyDelBtn: { paddingHorizontal: 8 },
  historyDelText: { fontSize: 13, color: '#BBB' },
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
