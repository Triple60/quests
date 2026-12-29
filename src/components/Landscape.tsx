import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** The painted backdrop: first light over a trail into the hills. */
export function Landscape() {
  // Several screens can be mounted at once on web, so gradient ids must be unique.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} aria-hidden>
      <Svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1F5661" />
            <Stop offset="0.38" stopColor="#5F9C98" />
            <Stop offset="0.62" stopColor="#F2D3A0" />
          </LinearGradient>
          <LinearGradient id={`far${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#6FA39E" />
            <Stop offset="1" stopColor="#A9C2AC" />
          </LinearGradient>
          <LinearGradient id={`mid${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3F7A7B" />
            <Stop offset="1" stopColor="#6B9C8D" />
          </LinearGradient>
        </Defs>
        <Path d="M0 0H1600V1000H0Z" fill={`url(#sky${id})`} />
        <Circle cx="800" cy="520" r="54" fill="#FBE9C3" />
        <Path
          d="M0 560L110 500L190 530L330 400L400 452L470 420L590 540L690 500L800 560L930 470L1010 505L1150 370L1230 440L1290 410L1430 530L1600 460V1000H0Z"
          fill={`url(#far${id})`}
        />
        <Path
          d="M0 640C120 570 220 580 330 620S560 690 700 640S930 560 1080 610S1390 680 1600 580V1000H0Z"
          fill={`url(#mid${id})`}
        />
        <Path d="M0 760C200 670 380 690 560 730S900 790 1100 720S1420 670 1600 740V1000H0Z" fill="#275D63" />
        <Path
          d="M846 744C900 770 800 790 742 816C660 852 800 872 868 900C930 926 850 964 792 1000H930C960 960 1010 920 940 884C880 854 770 848 830 818C880 794 920 772 862 743Z"
          fill="#D9C79A"
        />
        <Path d="M0 880C140 800 300 800 470 860S640 960 700 1000H0Z" fill="#183F47" />
        <Path d="M1600 850C1460 800 1290 820 1160 890S1010 980 980 1000H1600Z" fill="#183F47" />
      </Svg>
    </View>
  );
}
