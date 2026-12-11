import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { APP_VERSION } from '../shared/appInfo';
import { CHANGELOG_ENTRIES, type ChangelogEntry } from '../shared/changelog';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'WhatsNew'>;

function CategorySection({
  title,
  items,
  color,
}: {
  title: string;
  items: ReadonlyArray<string>;
  color: string;
}): React.JSX.Element | null {
  const { colors, typography } = useTheme();
  if (!items || items.length === 0) return null;
  return (
    <View style={styles.catBlock}>
      <Text
        style={[
          typography.micro,
          { color, marginBottom: 4, letterSpacing: 0.7 },
        ]}
      >
        {title.toUpperCase()}
      </Text>
      {items.map((item, idx) => (
        <Text
          key={idx}
          style={[
            typography.caption,
            { color: colors.textSecondary, marginBottom: 3 },
          ]}
        >
          • {item.replace(/\*\*/g, '')}
        </Text>
      ))}
    </View>
  );
}

function ReleaseCard({
  entry,
  isLatest,
}: {
  entry: ChangelogEntry;
  isLatest: boolean;
}): React.JSX.Element {
  const { colors, radius, typography } = useTheme();
  const hasCategories =
    entry.categories &&
    (entry.categories.newFeatures.length > 0 ||
      entry.categories.improvements.length > 0 ||
      entry.categories.bugFixes.length > 0 ||
      entry.categories.security.length > 0 ||
      entry.categories.performance.length > 0);

  return (
    <AppCard elevated={isLatest}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={[typography.subheading, { color: colors.text }]}>
            Version {entry.version}
          </Text>
          {entry.date ? (
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {entry.date}
            </Text>
          ) : null}
        </View>
        {isLatest ? (
          <View
            style={[
              styles.latestPill,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Text style={[typography.micro, { color: colors.primary }]}>
              LATEST
            </Text>
          </View>
        ) : null}
      </View>

      {hasCategories ? (
        <View style={{ marginTop: 10 }}>
          <CategorySection
            title="New Features"
            items={entry.categories.newFeatures}
            color={colors.success}
          />
          <CategorySection
            title="Improvements"
            items={entry.categories.improvements}
            color={colors.info}
          />
          <CategorySection
            title="Bug Fixes"
            items={entry.categories.bugFixes}
            color={colors.warning}
          />
          <CategorySection
            title="Performance"
            items={entry.categories.performance}
            color={colors.primary}
          />
          <CategorySection
            title="Security"
            items={entry.categories.security}
            color={colors.danger}
          />
        </View>
      ) : (
        <View style={{ marginTop: 10 }}>
          {entry.highlights.map((h, i) => (
            <Text
              key={i}
              style={[
                typography.caption,
                { color: colors.textSecondary, marginBottom: 4 },
              ]}
            >
              • {h.replace(/\*\*/g, '')}
            </Text>
          ))}
        </View>
      )}
    </AppCard>
  );
}

export function WhatsNewScreen({ navigation }: Props): React.JSX.Element {
  const { otaState } = useLife();
  const displayVersion = otaState.installedOtaVersion || APP_VERSION;
  const userReleases = CHANGELOG_ENTRIES.filter(entry =>
    /^\d+\.\d+\.\d+/.test(entry.version),
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="What's New"
        subtitle={`Avora Version ${displayVersion}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      {otaState.status === 'available' || otaState.status === 'ready' ? (
        <AppCard
          title="Update Available"
          subtitle={`Version ${
            otaState.availableManifest?.otaVersion ?? ''
          } is ready to install.`}
        >
          <AppButton
            title="Open App Updates"
            size="sm"
            icon="cloud-download"
            onPress={() => navigation.navigate('Updates')}
          />
        </AppCard>
      ) : null}

      {userReleases.map((entry, idx) => (
        <ReleaseCard key={entry.version} entry={entry} isLatest={idx === 0} />
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  latestPill: { paddingHorizontal: 10, paddingVertical: 4 },
  catBlock: { marginBottom: 8 },
});
