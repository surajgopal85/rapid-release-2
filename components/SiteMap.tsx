import { Pressable, Text, View } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { INJECTION_SITES } from '../lib/injectionSites';
import { journal as j, pine } from './JournalDesign';
import type { Dose } from '../store/doses';

export default function SiteMap({
  site,
  choose,
  disabled,
  doses,
}: {
  site: string | null;
  choose: (v: string | null) => void;
  disabled: boolean;
  doses: Dose[];
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={j.label}>YOUR RIGHT YOUR LEFT</Text>
      <View style={{ width: 220, height: 280, alignSelf: 'center' }}>
        <Svg width={220} height={280} accessible={false}>
          <Circle cx={110} cy={22} r={19} fill="#D5E6DB" />
          <Path
            fill="#D5E6DB"
            d="M99 43 Q110 49 121 43 L155 54 Q170 56 176 83 L194 157 Q188 167 178 161 L149 91 L142 138 Q154 159 148 192 L137 268 Q127 278 119 268 L110 184 L101 268 Q93 278 83 268 L72 192 Q66 159 78 138 L71 91 L42 161 Q32 167 26 157 L44 83 Q50 56 65 54 Z"
          />
        </Svg>
        {[
          [136, 122],
          [84, 122],
          [136, 181],
          [84, 181],
          [162, 75],
          [58, 75],
        ].map(([x, y], i) => {
          const label = INJECTION_SITES[i],
            selected = site === label;
          return (
            <Pressable
              key={label}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => choose(selected ? null : label)}
              style={{
                position: 'absolute',
                left: x - 22,
                top: y - 22,
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: selected ? 26 : 18,
                  height: selected ? 26 : 18,
                  borderRadius: 14,
                  borderColor: pine,
                  borderWidth: 2,
                  backgroundColor: selected ? pine : '#FFFEFA',
                }}
              />
            </Pressable>
          );
        })}
      </View>
      <Text style={j.body}>{site ?? 'Tap a marker or choose a label below.'}</Text>
      {site && (
        <Text style={j.body}>
          {doses.find((d) => d.site === site)
            ? 'Last logged here · ' +
              new Date(doses.find((d) => d.site === site)!.takenAt).toLocaleDateString()
            : 'No previous logs here'}
        </Text>
      )}
    </View>
  );
}
