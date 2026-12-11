import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
  | 'dashboard'
  | 'transactions'
  | 'analytics'
  | 'budgets'
  | 'settings'
  | 'plus'
  | 'minus'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'chevron-right'
  | 'chevron-down'
  | 'search'
  | 'filter'
  | 'sort'
  | 'calendar'
  | 'clock'
  | 'wallet'
  | 'card'
  | 'bank'
  | 'cash'
  | 'food'
  | 'transport'
  | 'shopping'
  | 'home'
  | 'health'
  | 'entertainment'
  | 'bills'
  | 'travel'
  | 'education'
  | 'salary'
  | 'freelance'
  | 'investment'
  | 'gift'
  | 'repeat'
  | 'bell'
  | 'shield'
  | 'sparkles'
  | 'edit'
  | 'trash'
  | 'copy'
  | 'check'
  | 'close'
  | 'info'
  | 'warning'
  | 'sun'
  | 'moon'
  | 'palette'
  | 'tag'
  | 'users'
  | 'download'
  | 'upload'
  | 'expand'
  | 'tasks'
  | 'habits'
  | 'notes'
  | 'goals'
  | 'pin'
  | 'lock'
  | 'unlock'
  | 'refresh'
  | 'cloud-download'
  | 'history'
  | 'backup'
  | 'flame'
  | 'sliders'
  | 'chevron-up';

type AppIconProps = {
  name: AppIconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

/**
 * Cohesive stroke-based SVG icon set shared across Android, iOS, and Web.
 */
export function AppIcon({
  name,
  size = 18,
  color,
  strokeWidth = 1.75,
}: AppIconProps): React.JSX.Element {
  const common: CommonProps = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {renderIconPaths(name, common, color)}
    </Svg>
  );
}

type CommonProps = {
  stroke: string;
  strokeWidth: number;
  strokeLinecap: 'round';
  strokeLinejoin: 'round';
  fill: 'none';
};

function renderIconPaths(
  name: AppIconName,
  p: CommonProps,
  color: string,
): React.JSX.Element {
  switch (name) {
    case 'dashboard':
      return (
        <>
          <Rect x="3" y="3" width="7" height="9" rx="2" {...p} />
          <Rect x="14" y="3" width="7" height="5" rx="2" {...p} />
          <Rect x="14" y="12" width="7" height="9" rx="2" {...p} />
          <Rect x="3" y="16" width="7" height="5" rx="2" {...p} />
        </>
      );
    case 'transactions':
      return (
        <>
          <Path d="M8 6h13M8 12h13M8 18h13" {...p} />
          <Circle cx="4" cy="6" r="1" fill={color} />
          <Circle cx="4" cy="12" r="1" fill={color} />
          <Circle cx="4" cy="18" r="1" fill={color} />
        </>
      );
    case 'analytics':
      return (
        <>
          <Line x1="4" y1="20" x2="20" y2="20" {...p} />
          <Rect x="6" y="11" width="3" height="6" rx="1" {...p} />
          <Rect x="11" y="7" width="3" height="10" rx="1" {...p} />
          <Rect x="16" y="4" width="3" height="13" rx="1" {...p} />
        </>
      );
    case 'budgets':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M12 3v9l6.3 3.6" {...p} />
        </>
      );
    case 'settings':
      return (
        <>
          <Circle cx="12" cy="12" r="3" {...p} />
          <Path
            d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"
            {...p}
          />
        </>
      );
    case 'plus':
      return <Path d="M12 5v14M5 12h14" {...p} />;
    case 'minus':
      return <Path d="M5 12h14" {...p} />;
    case 'arrow-up':
      return <Path d="M12 19V5M6 11l6-6 6 6" {...p} />;
    case 'arrow-down':
      return <Path d="M12 5v14M6 13l6 6 6-6" {...p} />;
    case 'arrow-left':
      return <Path d="M19 12H5M11 6l-6 6 6 6" {...p} />;
    case 'arrow-right':
      return <Path d="M5 12h14M13 6l6 6-6 6" {...p} />;
    case 'chevron-right':
      return <Polyline points="9 6 15 12 9 18" {...p} />;
    case 'chevron-down':
      return <Polyline points="6 9 12 15 18 9" {...p} />;
    case 'search':
      return (
        <>
          <Circle cx="11" cy="11" r="7" {...p} />
          <Line x1="20" y1="20" x2="16.2" y2="16.2" {...p} />
        </>
      );
    case 'filter':
      return <Path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" {...p} />;
    case 'sort':
      return (
        <Path
          d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"
          {...p}
        />
      );
    case 'calendar':
      return (
        <>
          <Rect x="3" y="5" width="18" height="16" rx="2" {...p} />
          <Path d="M16 3v4M8 3v4M3 10h18" {...p} />
        </>
      );
    case 'clock':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Polyline points="12 7 12 12 15 14" {...p} />
        </>
      );
    case 'wallet':
      return (
        <>
          <Rect x="3" y="6" width="18" height="13" rx="2" {...p} />
          <Path d="M16 12h5v3h-5a1.5 1.5 0 0 1 0-3z" {...p} />
          <Path d="M6 6V5a2 2 0 0 1 2-2h9" {...p} />
        </>
      );
    case 'card':
      return (
        <>
          <Rect x="2" y="5" width="20" height="14" rx="2" {...p} />
          <Line x1="2" y1="10" x2="22" y2="10" {...p} />
        </>
      );
    case 'bank':
      return (
        <>
          <Path d="M3 9l9-5 9 5H3z" {...p} />
          <Path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" {...p} />
        </>
      );
    case 'cash':
      return (
        <>
          <Rect x="2" y="6" width="20" height="12" rx="2" {...p} />
          <Circle cx="12" cy="12" r="3" {...p} />
        </>
      );
    case 'food':
      return (
        <>
          <Path d="M7 3v8a3 3 0 0 0 3 3v7M7 3v4M10 3v4" {...p} />
          <Path d="M16 3c2 2 2 6 0 8v10" {...p} />
        </>
      );
    case 'transport':
      return (
        <>
          <Rect x="4" y="7" width="16" height="10" rx="2" {...p} />
          <Path d="M6 7l2-3h8l2 3M6 17v2M18 17v2" {...p} />
          <Circle cx="8" cy="13" r="1" fill={color} />
          <Circle cx="16" cy="13" r="1" fill={color} />
        </>
      );
    case 'shopping':
      return (
        <>
          <Path d="M6 7h12l1 13H5L6 7z" {...p} />
          <Path d="M9 7V6a3 3 0 0 1 6 0v1" {...p} />
        </>
      );
    case 'home':
      return (
        <>
          <Path d="M3 11l9-7 9 7" {...p} />
          <Path d="M5 10v10h14V10" {...p} />
        </>
      );
    case 'health':
      return (
        <Path
          d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"
          {...p}
        />
      );
    case 'entertainment':
      return (
        <>
          <Rect x="3" y="6" width="18" height="12" rx="2" {...p} />
          <Polyline points="10 9 15 12 10 15 10 9" {...p} />
        </>
      );
    case 'bills':
      return (
        <>
          <Path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" {...p} />
          <Path d="M9 8h6M9 12h6" {...p} />
        </>
      );
    case 'travel':
      return (
        <Path
          d="M21 16v-2l-8-5V4a1 1 0 0 0-2 0v5l-8 5v2l8-2.5V19l-2 1.5V22l3-1 3 1v-1.5L13 19v-5.5l8 2.5z"
          {...p}
        />
      );
    case 'education':
      return (
        <>
          <Path d="M2 10l10-5 10 5-10 5-10-5z" {...p} />
          <Path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" {...p} />
        </>
      );
    case 'salary':
      return (
        <>
          <Rect x="3" y="7" width="18" height="13" rx="2" {...p} />
          <Path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" {...p} />
          <Path d="M3 13h18" {...p} />
        </>
      );
    case 'freelance':
      return (
        <>
          <Rect x="3" y="5" width="18" height="12" rx="2" {...p} />
          <Path d="M2 20h20" {...p} />
        </>
      );
    case 'investment':
      return (
        <>
          <Polyline points="3 17 9 11 13 15 21 7" {...p} />
          <Polyline points="15 7 21 7 21 13" {...p} />
        </>
      );
    case 'gift':
      return (
        <>
          <Rect x="3" y="8" width="18" height="13" rx="2" {...p} />
          <Path d="M12 8v13M3 12h18" {...p} />
          <Path
            d="M12 8c-2.5 0-4-1.5-4-3s1.5-2 2.5-1.5C11.5 4 12 6 12 8zm0 0c2.5 0 4-1.5 4-3s-1.5-2-2.5-1.5C12.5 4 12 6 12 8z"
            {...p}
          />
        </>
      );
    case 'repeat':
      return (
        <>
          <Polyline points="17 2 21 6 17 10" {...p} />
          <Path d="M3 11V9a3 3 0 0 1 3-3h15" {...p} />
          <Polyline points="7 22 3 18 7 14" {...p} />
          <Path d="M21 13v2a3 3 0 0 1-3 3H3" {...p} />
        </>
      );
    case 'bell':
      return (
        <>
          <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...p} />
          <Path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" {...p} />
        </>
      );
    case 'shield':
      return (
        <>
          <Path
            d="M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z"
            {...p}
          />
          <Polyline points="9 12 11 14 15 10" {...p} />
        </>
      );
    case 'sparkles':
      return (
        <>
          <Path
            d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"
            {...p}
          />
          <Path
            d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"
            {...p}
          />
        </>
      );
    case 'edit':
      return (
        <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" {...p} />
      );
    case 'trash':
      return (
        <>
          <Path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" {...p} />
        </>
      );
    case 'copy':
      return (
        <>
          <Rect x="9" y="9" width="11" height="11" rx="2" {...p} />
          <Path
            d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
            {...p}
          />
        </>
      );
    case 'check':
      return <Polyline points="5 13 9 17 19 7" {...p} />;
    case 'close':
      return <Path d="M6 6l12 12M18 6L6 18" {...p} />;
    case 'info':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M12 16v-4M12 8h.01" {...p} />
        </>
      );
    case 'warning':
      return (
        <>
          <Path d="M12 3L2 20h20L12 3z" {...p} />
          <Path d="M12 9v5M12 17h.01" {...p} />
        </>
      );
    case 'sun':
      return (
        <>
          <Circle cx="12" cy="12" r="4" {...p} />
          <Path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            {...p}
          />
        </>
      );
    case 'moon':
      return <Path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" {...p} />;
    case 'palette':
      return (
        <>
          <Path
            d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 2.5-2.5c0-.7-.3-1.3-.7-1.8-.4-.5-.2-1.2.4-1.4A6 6 0 0 0 21 10a9 9 0 0 0-9-7z"
            {...p}
          />
          <Circle cx="8" cy="10" r="1" fill={color} />
          <Circle cx="12" cy="7.5" r="1" fill={color} />
          <Circle cx="16" cy="10" r="1" fill={color} />
        </>
      );
    case 'tag':
      return (
        <>
          <Path
            d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"
            {...p}
          />
          <Circle cx="7.5" cy="7.5" r="1.2" fill={color} />
        </>
      );
    case 'users':
      return (
        <>
          <Circle cx="9" cy="8" r="3" {...p} />
          <Path d="M3 20a6 6 0 0 1 12 0" {...p} />
          <Circle cx="17" cy="9" r="2.5" {...p} />
          <Path d="M16 14.5a5 5 0 0 1 5 5.5" {...p} />
        </>
      );
    case 'download':
      return <Path d="M12 4v11M7 11l5 5 5-5M4 20h16" {...p} />;
    case 'upload':
      return <Path d="M12 16V5M7 9l5-5 5 5M4 20h16" {...p} />;
    case 'expand':
      return <Path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" {...p} />;
    case 'tasks':
      return (
        <>
          <Rect x="3" y="4" width="18" height="16" rx="3" {...p} />
          <Polyline points="8 11 11 14 16 8" {...p} />
        </>
      );
    case 'habits':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Polyline points="8.5 12.5 11 15 16 9" {...p} />
        </>
      );
    case 'notes':
      return (
        <>
          <Path
            d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
            {...p}
          />
          <Polyline points="15 3 15 8 20 8" {...p} />
          <Path d="M8 13h8M8 17h5" {...p} />
        </>
      );
    case 'goals':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Circle cx="12" cy="12" r="5" {...p} />
          <Circle cx="12" cy="12" r="1.5" fill={color} />
        </>
      );
    case 'pin':
      return (
        <>
          <Path d="M12 17v5M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5z" {...p} />
        </>
      );
    case 'lock':
      return (
        <>
          <Rect x="4" y="11" width="16" height="10" rx="2" {...p} />
          <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...p} />
        </>
      );
    case 'unlock':
      return (
        <>
          <Rect x="4" y="11" width="16" height="10" rx="2" {...p} />
          <Path d="M8 11V7a4 4 0 0 1 7.6-1.7" {...p} />
        </>
      );
    case 'refresh':
      return (
        <>
          <Path d="M21 12a9 9 0 1 1-2.64-6.36" {...p} />
          <Polyline points="21 3 21 9 15 9" {...p} />
        </>
      );
    case 'cloud-download':
      return (
        <>
          <Path
            d="M19 16.5a4 4 0 0 0-1-7.87 6 6 0 0 0-11.5-1.4A4.5 4.5 0 0 0 5 16.5"
            {...p}
          />
          <Path d="M12 12v8M9 17l3 3 3-3" {...p} />
        </>
      );
    case 'history':
      return (
        <>
          <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" {...p} />
          <Polyline points="3 3 3 8 8 8" {...p} />
          <Polyline points="12 7 12 12 15 14" {...p} />
        </>
      );
    case 'backup':
      return (
        <>
          <Path d="M4 7a8 3 0 1 0 16 0A8 3 0 1 0 4 7" {...p} />
          <Path d="M4 7v5c0 1.66 3.58 3 8 3s8-1.34 8-3V7" {...p} />
          <Path d="M4 12v5c0 1.66 3.58 3 8 3s8-1.34 8-3v-5" {...p} />
        </>
      );
    case 'flame':
      return (
        <Path
          d="M12 22c4.4 0 7-3 7-7 0-3.5-2.5-6-4-8-.3 2-1.5 3-2.5 3C13 6 11.5 3.5 9 2c.3 3.2-1 5.2-2.5 7C5.5 10.2 5 12.2 5 15c0 4 2.6 7 7 7z"
          {...p}
        />
      );
    case 'sliders':
      return (
        <>
          <Path
            d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"
            {...p}
          />
        </>
      );
    case 'chevron-up':
      return <Polyline points="18 15 12 9 6 15" {...p} />;
  }
}
