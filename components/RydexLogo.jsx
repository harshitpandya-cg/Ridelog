import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { COLORS } from '../constants/theme';

// Vector Rydex emblem: intersecting gradient orbital rings weaving around a sleek car silhouette
export default function RydexLogo({
  size = 160,
  bgColor = COLORS.primary,
  showWordmark = false,
}) {
  const height = showWordmark ? Math.round(size * 1.05) : Math.round(size * 0.84);
  const viewBox = showWordmark ? '0 0 220 230' : '0 0 220 185';

  return (
    <Svg width={size} height={height} viewBox={viewBox} fill="none">
      <Defs>
        <LinearGradient id="rydexGrad" x1="15%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0%" stopColor="#6378F6" />
          <Stop offset="52%" stopColor="#22D3EE" />
          <Stop offset="100%" stopColor="#14F1D9" />
        </LinearGradient>
      </Defs>

      <G translateX={10} translateY={8}>
        {/* Back orbital ring */}
        <Ellipse
          cx={100}
          cy={86}
          rx={86}
          ry={38}
          rotation={-40}
          originX={100}
          originY={86}
          stroke="url(#rydexGrad)"
          strokeWidth={6.5}
          strokeLinecap="round"
        />

        {/* Dark gap stroke under car silhouette for clean interlocking weave */}
        <Path
          d="M 18 82 C 38 78, 52 62, 82 59 C 106 57, 124 68, 138 74 C 158 76, 174 82, 182 91 L 178 100 L 34 100 C 26 95, 22 89, 18 82 Z"
          stroke={bgColor}
          strokeWidth={12}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Sleek streamlined car silhouette */}
        <Path
          d="M 18 82 C 38 78, 52 62, 82 59 C 106 57, 124 68, 138 74 C 158 76, 174 82, 182 91 L 178 100 L 34 100 C 26 95, 22 89, 18 82 Z"
          stroke="url(#rydexGrad)"
          strokeWidth={5.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Cabin window accent line */}
        <Path
          d="M 86 73 L 130 73"
          stroke="url(#rydexGrad)"
          strokeWidth={4.5}
          strokeLinecap="round"
        />

        {/* Front and rear wheel arcs */}
        <Path
          d="M 45 101 A 12 12 0 0 0 69 101"
          stroke="url(#rydexGrad)"
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <Path
          d="M 135 101 A 12 12 0 0 0 159 101"
          stroke="url(#rydexGrad)"
          strokeWidth={5.5}
          strokeLinecap="round"
        />

        {/* Dark gap stroke under second orbital ring for interlocking weave */}
        <Ellipse
          cx={100}
          cy={86}
          rx={86}
          ry={38}
          rotation={40}
          originX={100}
          originY={86}
          stroke={bgColor}
          strokeWidth={12}
        />

        {/* Second foreground orbital ring */}
        <Ellipse
          cx={100}
          cy={86}
          rx={86}
          ry={38}
          rotation={40}
          originX={100}
          originY={86}
          stroke="url(#rydexGrad)"
          strokeWidth={6.5}
          strokeLinecap="round"
        />
      </G>

      {/* Futuristic geometric R Y D E X wordmark */}
      {showWordmark ? (
        <G>
          {/* R */}
          <Path
            d="M 38 192 L 38 210 M 38 192 L 49 192 C 53 192, 53 200, 49 200 L 38 200 M 46 200 L 53 210"
            stroke="url(#rydexGrad)"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Y */}
          <Path
            d="M 73 192 L 80 201 L 87 192 M 80 201 L 80 210"
            stroke="url(#rydexGrad)"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* D with center dot */}
          <Path
            d="M 106 192 L 113 192 C 120 192, 120 210, 113 210 L 106 210 Z"
            stroke="url(#rydexGrad)"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={112} cy={201} r={1.6} fill="#22D3EE" />
          {/* E */}
          <Path
            d="M 149 192 L 138 192 M 148 201 L 138 201 M 149 210 L 138 210"
            stroke="url(#rydexGrad)"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* X */}
          <Path
            d="M 168 192 L 182 210 M 182 192 L 168 210"
            stroke="url(#rydexGrad)"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </G>
      ) : null}
    </Svg>
  );
}
