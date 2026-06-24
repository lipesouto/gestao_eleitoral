import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';

import { Spacing } from '@/constants/theme';

const STROKE = '#0D6343';
const PAD_HEIGHT = 180;

type Props = {
  value: string;
  onChange: (svg: string) => void;
  theme: { text: string; textSecondary: string; backgroundSelected: string };
  onDrawStart?: () => void;
  onDrawEnd?: () => void;
};

/**
 * Pad de assinatura sem dependência nativa nem rasterização: o traço é capturado
 * com react-native-svg + PanResponder e salvo como markup SVG (string), evitando o
 * `toDataURL` nativo (instável). Re-renderiza a assinatura salva com <SvgXml/>.
 */
export function SignatureField({ value, onChange, theme, onDrawStart, onDrawEnd }: Props) {
  const pathsRef = useRef<string[]>([]);
  const currentRef = useRef('');
  const widthRef = useRef(0);
  const [paths, setPaths] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [width, setWidth] = useState(0);

  const pt = (e: any) =>
    `${e.nativeEvent.locationX.toFixed(1)} ${e.nativeEvent.locationY.toFixed(1)}`;

  const buildSvg = () => {
    const body = pathsRef.current
      .map(
        (d) =>
          `<path d="${d}" stroke="${STROKE}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
      .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(widthRef.current)}" height="${PAD_HEIGHT}"><rect width="100%" height="100%" fill="#FFFFFF"/>${body}</svg>`;
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        onDrawStart?.();
        currentRef.current = `M ${pt(e)}`;
        setCurrent(currentRef.current);
      },
      onPanResponderMove: (e) => {
        currentRef.current += ` L ${pt(e)}`;
        setCurrent(currentRef.current);
      },
      onPanResponderRelease: () => {
        if (currentRef.current) {
          pathsRef.current = [...pathsRef.current, currentRef.current];
          setPaths(pathsRef.current);
        }
        currentRef.current = '';
        setCurrent('');
        onDrawEnd?.();
        if (pathsRef.current.length > 0) onChange(buildSvg());
      },
      onPanResponderTerminate: () => onDrawEnd?.(),
    }),
  ).current;

  const clear = () => {
    pathsRef.current = [];
    currentRef.current = '';
    setPaths([]);
    setCurrent('');
    onChange('');
  };

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };

  const empty = paths.length === 0 && current === '';
  const savedSvg = empty && value.startsWith('<svg'); // assinatura feita no app (vetor)
  const savedImg = empty && value.startsWith('data:'); // assinatura vinda do site (PNG data URL)

  return (
    <View style={styles.wrap}>
      <View
        onLayout={onLayout}
        style={[styles.pad, { borderColor: theme.backgroundSelected }]}
        {...responder.panHandlers}>
        {savedSvg && width > 0 ? <SvgXml xml={value} width={width} height={PAD_HEIGHT} /> : null}
        {savedImg ? (
          <Image source={{ uri: value }} style={StyleSheet.absoluteFill} contentFit="contain" />
        ) : null}
        {width > 0 && (
          <Svg width={width} height={PAD_HEIGHT} style={StyleSheet.absoluteFill}>
            {paths.map((d, i) => (
              <Path
                key={i}
                d={d}
                stroke={STROKE}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {current ? (
              <Path
                d={current}
                stroke={STROKE}
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </Svg>
        )}
        {empty && !value && <Text style={styles.placeholder}>Assine aqui</Text>}
      </View>
      <Pressable onPress={clear} hitSlop={8} style={styles.clearBtn}>
        <Text style={[styles.clearText, { color: theme.textSecondary }]}>Limpar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.one },
  pad: {
    height: PAD_HEIGHT,
    borderWidth: 1,
    borderRadius: Spacing.two,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { position: 'absolute', color: '#9AA7A0', fontSize: 14 },
  clearBtn: { alignSelf: 'flex-end', paddingVertical: Spacing.one, paddingHorizontal: Spacing.two },
  clearText: { fontSize: 13, fontWeight: '600' },
});
