import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  ChatMessage,
  TextPayload,
  ChoicePayload,
  ResultPayload,
  InfoPayload,
} from '../types';

interface Props {
  message: ChatMessage;
  /** 只有最新一条 choice 可交互，历史 choice 一律禁用防连点 */
  choiceInteractive?: boolean;
  onChoice?: (value: string, label: string) => void;
  onImport?: (payload: ResultPayload) => void;
}

/**
 * 兜底：若 payload.text 里其实是一段 JSON 字符串（后端降级或模型异常导致），
 * 尝试解析还原成结构化消息，避免把原始 JSON 直接显示给用户。
 */
export function normalizeMessage(message: ChatMessage): ChatMessage {
  const p: any = message.payload;
  if (!p || typeof p.text !== 'string') return message;
  const t = p.text.trim();
  const looksJson = (t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'));
  if (!looksJson) return message;

  try {
    const parsed = JSON.parse(t);
    // 数组：取第一条可渲染的消息
    const candidate = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!candidate || typeof candidate !== 'object') return message;
    if (candidate.type && candidate.payload) {
      return { ...message, type: candidate.type, payload: candidate.payload };
    }
    // 单纯的对象消息
    if (candidate.question && Array.isArray(candidate.options)) {
      return { ...message, type: 'choice', payload: candidate };
    }
    if (candidate.title && Array.isArray(candidate.days)) {
      return { ...message, type: 'result', payload: candidate };
    }
    if (typeof candidate.text === 'string') {
      return { ...message, type: 'text', payload: { text: candidate.text } };
    }
  } catch {
    // 解析失败保持原样
  }
  return message;
}

/** 根据消息类型渲染不同样式 */
export default function ChatBubble(props: Props) {
  const message = normalizeMessage(props.message);
  const { onChoice, onImport } = props;

  if (message.role === 'user') {
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          <Text style={styles.userText}>{String((message.payload as TextPayload).text || '')}</Text>
        </View>
      </View>
    );
  }

  if (message.type === 'choice') {
    const p = message.payload as ChoicePayload;
    const canPick = props.choiceInteractive !== false && !message.chosen;
    return (
      <View style={styles.aiRow}>
        <View style={styles.avatar}><Text style={styles.avatarText}>🐻</Text></View>
        <View style={[styles.aiBubble, styles.choiceBubble]}>
          <Text style={styles.aiText}>{p.question}</Text>
          <View style={styles.optionsWrap}>
            {(p.options || []).map((opt, idx) => {
              const chosen = message.chosen === opt.value;
              return (
                <TouchableOpacity
                  key={`${opt.value}-${idx}`}
                  style={[
                    styles.optionBtn,
                    chosen && styles.optionBtnChosen,
                    !canPick && !chosen && styles.optionBtnDisabled,
                  ]}
                  onPress={() => canPick && onChoice?.(opt.value, opt.label)}
                  disabled={!canPick}
                >
                  <Text style={[
                    styles.optionText,
                    chosen && styles.optionTextChosen,
                    !canPick && !chosen && styles.optionTextDisabled,
                  ]}>
                    {chosen ? `✓ ${opt.label}` : opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    );
  }

  if (message.type === 'result') {
    const p = message.payload as ResultPayload;
    return (
      <View style={styles.aiRow}>
        <View style={styles.avatar}><Text style={styles.avatarText}>🐻</Text></View>
        <View style={[styles.aiBubble, styles.resultBubble]}>
          <View style={styles.resultHeader}>
            <Text style={styles.resultTitle}>{p.title}</Text>
            <View style={styles.badge}><Text style={styles.badgeText}>{p.travelMode}</Text></View>
          </View>
          <Text style={styles.resultSummary}>{p.summary}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta}>📅 {p.totalDays} 天</Text>
            <Text style={styles.meta}>🗺️ {p.days?.length || 0} 段行程</Text>
          </View>
          {(p.days || []).slice(0, 2).map((d, idx) => (
            <View key={`${d.day}-${idx}`} style={styles.dayPreview}>
              <Text style={styles.dayTitle}>第 {d.day} 天 · {d.theme}</Text>
              {(d.activities || []).slice(0, 3).map((a, i) => (
                <Text key={i} style={styles.activity}>  {a.time}  {a.name}</Text>
              ))}
            </View>
          ))}
          {(p.days?.length || 0) > 2 && (
            <Text style={styles.more}>……还有 {p.days.length - 2} 天</Text>
          )}
          <TouchableOpacity style={styles.importBtn} onPress={() => onImport?.(p)}>
            <Text style={styles.importBtnText}>＋ 导入到轨迹列表</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (message.type === 'info') {
    const p = message.payload as InfoPayload;
    return (
      <View style={styles.aiRow}>
        <View style={styles.avatar}><Text style={styles.avatarText}>🐻</Text></View>
        <View style={[styles.aiBubble, styles.infoBubble]}>
          <Text style={styles.infoTitle}>🗓️ 出行参考 · {p.dateRange}</Text>

          <View style={styles.infoSection}>
            <Text style={styles.infoLabel}>🌤️ 天气</Text>
            {p.weather?.available && p.weather.days?.length ? (
              p.weather.days.map((d, i) => (
                <Text key={`${d.date}-${i}`} style={styles.infoLine}>
                  {d.date.slice(5)}  {d.desc}  {d.minTemp}~{d.maxTemp}℃  降水 {d.rainProb}%
                </Text>
              ))
            ) : (
              <Text style={styles.infoMuted}>{p.weather?.note || '暂无天气预报'}</Text>
            )}
          </View>

          <View style={styles.infoSection}>
            <Text style={styles.infoLabel}>📅 节假日</Text>
            {p.holidays?.length ? (
              p.holidays.map((h, i) => (
                <Text key={`${h.name}-${h.start}-${i}`} style={styles.infoLine}>
                  {h.name}  {h.start} ~ {h.end}  {h.tollFree ? '（高速免费）' : '（高速不免费）'}
                </Text>
              ))
            ) : (
              <Text style={styles.infoMuted}>不涉及法定节假日</Text>
            )}
          </View>

          <View style={styles.infoSection}>
            <Text style={styles.infoLabel}>🚗 高速通行</Text>
            <Text style={styles.infoLine}>{p.tollFree?.summary}</Text>
          </View>
        </View>
      </View>
    );
  }

  // text
  const p = message.payload as TextPayload;
  return (
    <View style={styles.aiRow}>
      <View style={styles.avatar}><Text style={styles.avatarText}>🐻</Text></View>
      <View style={styles.aiBubble}>
        <Text style={styles.aiText}>{p.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: { alignItems: 'flex-end', marginVertical: 6 },
  userBubble: { backgroundColor: '#1B7A43', padding: 12, borderRadius: 14, maxWidth: '80%' },
  userText: { color: '#FFF', fontSize: 14, lineHeight: 20 },
  aiRow: { flexDirection: 'row', marginVertical: 8, alignItems: 'flex-start' },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  avatarText: { fontSize: 18 },
  aiBubble: { backgroundColor: '#FFF', padding: 13, borderRadius: 14, maxWidth: '82%', borderWidth: 1, borderColor: '#EEE' },
  aiText: { fontSize: 14, color: '#222', lineHeight: 21 },
  choiceBubble: { borderColor: '#B7DCC4' },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  optionBtn: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: '#1B7A43' },
  optionBtnChosen: { backgroundColor: '#1B7A43' },
  optionBtnDisabled: { borderColor: '#DDD', backgroundColor: '#F7F7F7' },
  optionText: { color: '#1B7A43', fontSize: 13 },
  optionTextChosen: { color: '#FFF' },
  optionTextDisabled: { color: '#AAA' },
  resultBubble: { borderColor: '#F0C36D', backgroundColor: '#FFFDF7' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultTitle: { fontSize: 16, fontWeight: '600', color: '#222', flexShrink: 1 },
  badge: { backgroundColor: '#F0A868', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: '#FFF', fontSize: 11 },
  resultSummary: { fontSize: 13, color: '#666', marginTop: 6, lineHeight: 19 },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
  meta: { fontSize: 12, color: '#888' },
  dayPreview: { marginTop: 10, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: '#C8E6D0' },
  dayTitle: { fontSize: 13, fontWeight: '500', color: '#333', marginBottom: 4 },
  activity: { fontSize: 12, color: '#666', lineHeight: 18 },
  more: { fontSize: 12, color: '#999', marginTop: 6 },
  importBtn: { marginTop: 12, backgroundColor: '#1B7A43', padding: 10, borderRadius: 10, alignItems: 'center' },
  importBtnText: { color: '#FFF', fontSize: 13, fontWeight: '500' },
  infoBubble: { backgroundColor: '#F2F8FF', borderColor: '#C9DFF5' },
  infoTitle: { fontSize: 14, fontWeight: '600', color: '#1F5C99', marginBottom: 8 },
  infoSection: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#DCEBFA' },
  infoLabel: { fontSize: 12, fontWeight: '600', color: '#2C6BA8', marginBottom: 4 },
  infoLine: { fontSize: 12, color: '#444', lineHeight: 19 },
  infoMuted: { fontSize: 12, color: '#8899AA', lineHeight: 18 },
});
