/** 游玩方式 */
export type TravelMode = '自驾游' | '公共交通' | '骑行' | '徒步';

/** 结构化出行需求 */
export interface TripRequirement {
  date?: string;
  location?: string;
  departure?: string;
  destination?: string;
  days?: number;
  hoursPerDay?: number;
  travelMode?: TravelMode;
}

/** AI 返回的消息类型 */
export type MessageType = 'text' | 'choice' | 'result' | 'info';

export interface TextPayload {
  text: string;
}
export interface ChoiceOption {
  value: string;
  label: string;
}
export interface ChoicePayload {
  question: string;
  options: ChoiceOption[];
}
export interface ActivityItem {
  time: string;
  name: string;
  location: string;
  duration: string;
  note?: string;
}
export interface DayPlan {
  day: number;
  theme: string;
  activities: ActivityItem[];
}
export interface ResultPayload {
  title: string;
  summary: string;
  totalDays: number;
  travelMode: TravelMode;
  days: DayPlan[];
  tips: string[];
}
export interface WeatherDay {
  date: string;
  desc: string;
  maxTemp: number;
  minTemp: number;
  rainProb: number;
}
export interface HolidayHit {
  name: string;
  start: string;
  end: string;
  tollFree: boolean;
}
export interface InfoPayload {
  dateRange: string;
  destination: string;
  weather: { available: boolean; note?: string; days: WeatherDay[] };
  holidays: HolidayHit[];
  tollFree: { applies: boolean; summary: string };
  summaryLines?: string[];
}
export interface ChatMessage {
  id: string;
  type: MessageType;
  payload: TextPayload | ChoicePayload | ResultPayload | InfoPayload;
  role: 'user' | 'assistant';
  time: number;
  chosen?: string;
}

/** 轨迹（路线）记录 */
export interface TrackRecord {
  id: string;
  title: string;
  summary: string;
  travelMode: TravelMode;
  totalDays: number;
  days: DayPlan[];
  tips: string[];
  date: string;
  createdAt: number;
  coverEmoji?: string;
}

/** 拍照预设 */
export interface CameraPreset {
  id: string;
  name: string;
  filter: string;
  exposure: number;
  iso: number;
  createdAt: number;
}

/** 用户信息 */
export interface UserProfile {
  name: string;
  avatarUri?: string;
  signature: string;
}
