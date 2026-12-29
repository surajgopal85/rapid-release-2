import { useRef, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Platform,
  Modal,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Rect, Polyline } from 'react-native-svg';
import { journal as j, ink, pine, paper, serif, Masthead } from './JournalDesign';
import { daylight } from '../lib/daylight';

const icons = {
  Today: 'M3 17h18M6 21h12M6 14a6 6 0 0112 0M12 2v2M3 6l2 2M21 6l-2 2',
  Progress: 'M3 4v16h18M6 15l5-6 4 3 6-8',
  Log: 'M12 4v16M4 12h16',
  Journal: 'M4 5q4-2 8 0 4-2 8 0v15q-4-2-8 0-4-2-8 0ZM12 5v15',
  You: 'M16 7a4 4 0 11-8 0 4 4 0 018 0ZM4 21a8 7 0 0116 0',
};
export type Panel = keyof typeof icons;
const panels = Object.keys(icons) as Panel[];

export function Dashboard({
  panel,
  select,
  children,
  sample = false,
  locked = false,
  openMeals,
  actions,
}: {
  openMeals: () => void;
  actions: { title: string; detail: string; icon: string; run: () => void }[];
  panel: Panel;
  select: (p: Panel) => void;
  children: ReactNode;
  sample?: boolean;
  locked?: boolean;
}) {
  const pending = useRef<null | (() => void)>(null);
  const [sheet, setSheet] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      {
        <Modal
          transparent
          visible={sheet}
          onDismiss={() => {
            const next = pending.current;
            pending.current = null;
            next?.();
          }}
          animationType="slide"
          onRequestClose={() => setSheet(false)}
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#102B284D' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
              style={{ flex: 1 }}
              onPress={() => setSheet(false)}
            />
            <View
              style={{
                backgroundColor: paper,
                borderTopLeftRadius: 30,
                borderTopRightRadius: 30,
                maxHeight: '85%',
                padding: 20,
                paddingBottom: 36,
                gap: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={j.heading}>New entry</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSheet(false)}
                  style={{ padding: 12 }}
                >
                  <Text style={j.link}>Close</Text>
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={{ gap: 10 }}>
                {actions.map(({ title, detail, icon, run }) => (
                  <Pressable
                    key={title}
                    accessibilityRole="button"
                    disabled={locked}
                    onPress={() => {
                      if (Platform.OS === 'ios') pending.current = run;
                      setSheet(false);
                      if (Platform.OS !== 'ios') run();
                    }}
                    style={({ pressed }) => [
                      j.card,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 14,
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <View style={{ padding: 12, borderRadius: 18, backgroundColor: '#E3EFE5' }}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">
                        <Path
                          d={icon}
                          stroke={pine}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      </Svg>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={j.heading}>{title}</Text>
                      <Text style={j.body}>{detail}</Text>
                    </View>
                    <Text style={j.link}>›</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      }
      <ScrollView
        key={panel}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[
          j.page,
          { paddingTop: 66, paddingBottom: 30, width: '100%', maxWidth: 680, alignSelf: 'center' },
        ]}
      >
        <Masthead tag={__DEV__ ? (sample ? '14.1 · SAMPLE' : '14.1 · DEV') : sample ? 'SAMPLE' : 'MY JOURNAL'} />
        <View style={{ gap: 3 }}>
          <Text accessibilityRole="header" style={j.title}>
            {panel === 'Log' ? 'New entry' : panel}
          </Text>
          {sample ? (
            <Text style={j.body}>Sample journal · Changes aren’t saved</Text>
          ) : panel === 'Today' ? (
            <Text style={j.body}>
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          ) : null}
        </View>
        {(panel === 'Journal' || panel === 'Today') && !locked && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable accessibilityRole="button" onPress={() => setSheet(true)}
              style={({pressed}) => ({ flex: 1, alignItems: 'center', justifyContent: 'center',
                padding: 13, borderRadius: 16, borderWidth:1, borderColor:'#BD723F', backgroundColor: pressed ? '#F3A766' : '#FFBF86' })}>
              <Text style={[j.link, {color: ink}]}>＋ Add entry</Text>
            </Pressable>
            <Pressable accessibilityRole="button"
              onPress={() => select(panel === 'Today' ? 'Journal' : 'Today')}
              style={({pressed}) => ({ flex: 1, alignItems: 'center', justifyContent: 'center',
                padding: 13, borderRadius: 16, borderWidth:1.5, borderColor:pine, backgroundColor: pressed ? (panel === 'Journal' ? ink : '#C9DDD2') : panel === 'Journal' ? pine : '#E3EFE5' })}>
              <Text style={[j.link, panel === 'Journal' && {color:'white'}]}>{panel === 'Today' ? 'View history →' : '← Today'}</Text>
            </Pressable>
          </View>
        )}
        {panel === 'Today' && !locked && (
          <Pressable accessibilityRole="button" onPress={openMeals}
            style={({pressed}) => ({ flexDirection:'row', alignItems:'center', gap:10,
              borderRadius:16, paddingHorizontal:16, minHeight:52, backgroundColor:pressed?'#204E43':ink })}>
            <Svg width={21} height={21} viewBox="0 0 24 24" accessible={false}>
              <Path d={symbols.meal} stroke="#FFBF86" strokeWidth={1.8} fill="none" strokeLinecap="round"/>
            </Svg>
            <Text style={{fontFamily:serif, fontSize:20, color:paper}}>Nourish</Text>
            <Text style={{flex:1,textAlign:'right',color:paper,fontWeight:'600'}}>Meal ideas →</Text>
          </Pressable>
        )}
        {children}
      </ScrollView>
      <View style={s.bar}>
        {panels.map((name) => {
          const active = panel === name,
            central = name === 'Log',
            color = active ? pine : '#52675F';
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={name}
              accessibilityState={{ selected: active, disabled: locked }}
              disabled={locked}
              onPress={() => (central ? setSheet(true) : select(name))}
              style={({ pressed }) => [s.item, { opacity: pressed ? 0.6 : 1 }]}
            >
              <View style={[s.icon, active && { backgroundColor: '#DDEDE1' }, central && s.plus]}>
                <Svg width={23} height={23} viewBox="0 0 24 24" accessible={false}>
                  <Path
                    d={icons[name]}
                    fill="none"
                    stroke={central ? ink : color}
                    strokeWidth={active ? 2.3 : 1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
              <Text
                style={{
                  fontSize: 12,
                  textAlign: 'center',
                  color,
                  fontWeight: active ? '700' : '500',
                }}
              >
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Landscape({
  label,
  title,
  detail,
  children,
}: {
  label: string;
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  const [hour, setHour] = useState(() => new Date().getHours());
  const [rise] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    const timer = setInterval(update, 60000);
    const app = AppState.addEventListener('change', update);
    let live = true,
      changed = false;
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduce) => {
      changed = true;
      if (reduce) {
        rise.stopAnimation();
        rise.setValue(1);
      }
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!live || reduce || changed) return;
        rise.setValue(0);
        Animated.timing(rise, {
          toValue: 1,
          duration: 1150,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      })
      .catch(() => {});
    return () => {
      live = false;
      clearInterval(timer);
      app.remove();
      motion.remove();
      rise.stopAnimation();
    };
  }, [rise]);
  const theme = daylight(hour);
  return (
    <View style={[j.hero, { backgroundColor: theme.sky }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={theme.orb} stopOpacity={0} />
              <Stop offset="100%" stopColor={theme.orb} stopOpacity={0.16} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#sky)" />
        </Svg>
      </View>
      <View style={{ padding: 20, paddingBottom: 0, gap: 9 }}>
        <Text style={[j.label, { color: '#F7EAD6' }]}>{label}</Text>
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontFamily: serif, fontSize: 30, color: 'white' }}
        >
          {title}
        </Text>
        <Text style={{ color: '#F4F5EB', fontSize: 15, lineHeight: 21 }}>{detail}</Text>
        {children}
      </View>
      <View pointerEvents="none" accessible={false} style={{ height: 87, overflow: 'hidden' }}>
        <Animated.View
          style={{
            position: 'absolute',
            right: '12%',
            top: 10,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [64, 0] }) },
            ],
          }}
        >
          <Svg width={68} height={68}>
            <Circle cx={34} cy={34} r={33} fill={theme.orb} />
            {theme.name === 'Night' && <Circle cx={46} cy={23} r={27} fill={theme.sky} />}
          </Svg>
        </Animated.View>
        <Svg width="100%" height={87} viewBox="0 0 360 87" preserveAspectRatio="none">
          <Path d="M0 62 Q74 10 160 51 T360 36 V87 H0Z" fill={theme.far} opacity={0.6} />
          <Path d="M0 69 C120 97 177 14 277 54 Q321 69 360 56 V87 H0Z" fill={theme.far} />
        </Svg>
        <Animated.View
          style={{
            position: 'absolute',
            left: -12,
            right: -12,
            top: 0,
            transform: [
              { translateX: rise.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
            ],
          }}
        >
          <Svg width="100%" height={87} viewBox="0 0 360 87" preserveAspectRatio="none">
            <Path d="M0 44 C100 36 148 90 271 67 Q324 50 360 62 V87 H0Z" fill={theme.near} />
            <Path
              d="M0 60 Q40 55 108 73 T272 78 T360 71"
              stroke="#FAEED6"
              opacity={0.72}
              strokeWidth={1.3}
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

export function Metric({
  label,
  value,
  open,
  trend = [],
}: {
  label: string;
  value: string;
  open: () => void;
  trend?: number[];
}) {
  const low = Math.min(...trend),
    span = Math.max(1, Math.max(...trend) - low);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => [
        j.card,
        {
          padding: 15,
          flexBasis: 135,
          flexGrow: 1,
          gap: 7,
          backgroundColor: pressed ? '#E4EFE3' : '#FFFEFA',
        },
      ]}
    >
      <Text style={j.label}>{label} ↗</Text>
      <Text style={j.heading}>{value}</Text>
      {trend.length > 1 && (
        <Svg
          accessible={false}
          width="100%"
          height={26}
          viewBox="0 0 120 26"
          preserveAspectRatio="none"
        >
          <Polyline
            fill="none"
            stroke={pine}
            strokeWidth={2}
            strokeLinejoin="round"
            points={trend
              .map((w, i) =>
                [2 + (116 * i) / (trend.length - 1), 23 - (20 * (w - low)) / span].join(','),
              )
              .join(' ')}
          />
        </Svg>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFEFA',
    paddingTop: 10,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderColor: '#E4E6DA',
  },
  item: { flex: 1, alignItems: 'center', gap: 4, minHeight: 54 },
  icon: { width: 46, height: 32, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  plus: { height: 44, width: 44, borderRadius: 22, marginTop: -4, backgroundColor: '#FFBF86' },
});

export const symbols = {
  meal: 'M3 3v5q0 4 4 4t4-4V3M7 3v18M19 21V3q-5 4-5 11h5',
  dose: 'M6 19a5 5 0 010-7l7-7a5 5 0 017 7l-7 7a5 5 0 01-7 0M9 9l7 7',
  weight: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 9q5-5 10 0M12 11l2-4',
  check: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0M8 12l3 3 5-6',
  past: 'M3 12a9 9 0 109-9M12 7v5l4 2M3 4v6h6',
};
