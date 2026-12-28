import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useGroups } from '../context/GroupContext';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import {
  applyBackupRestore,
  type BackupValidationResult,
  buildFinancialCsvExport,
  buildFullBackupBundle,
  validateAndAnalyzeBackup,
} from '../services/backup.service';
import { initializeDatabase } from '../storage/database';
import { useTheme } from '../theme/ThemeContext';
import type {
  ConflictStrategy,
  DeletedRecordSummary,
} from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatDateTime } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'Backup'>;

function downloadOnWeb(filename: string, content: string, mime: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BackupScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const {
    preferences,
    transactions,
    categories,
    paymentMethods,
    updatePreferences,
    reloadDatabase,
  } = useFinance();
  const {
    deletedRecords,
    refreshLifeData,
    restoreTrashRecord,
    purgeTrashRecord,
  } = useLife();
  const { refreshGroupsData } = useGroups();
  const { showToast } = useToast();

  const [exportOutput, setExportOutput] = useState('');
  const [importInput, setImportInput] = useState('');
  const [analysis, setAnalysis] = useState<BackupValidationResult | null>(null);
  const [strategy, setStrategy] = useState<ConflictStrategy>('skip_duplicates');
  const [confirmPurge, setConfirmPurge] = useState<DeletedRecordSummary | null>(
    null,
  );

  useEffect(() => {
    refreshLifeData().catch(() => undefined);
  }, [refreshLifeData]);

  const handleExportJson = async () => {
    const snap = await initializeDatabase();
    const json = buildFullBackupBundle(snap);
    setExportOutput(json);
    await updatePreferences({ lastBackupAtUtc: new Date().toISOString() });
    if (Platform.OS === 'web') {
      downloadOnWeb(
        `avora-backup-${new Date().toISOString().slice(0, 10)}.json`,
        json,
        'application/json',
      );
    }
    showToast({ message: 'Full backup exported.', kind: 'success' });
  };

  const handleExportCsv = () => {
    const csv = buildFinancialCsvExport({
      transactions,
      categories,
      paymentMethods,
    });
    setExportOutput(csv);
    if (Platform.OS === 'web') {
      downloadOnWeb(
        `avora-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
        'text/csv',
      );
    }
    showToast({ message: 'Spreadsheet CSV exported.', kind: 'success' });
  };

  const handleValidateImport = async () => {
    const snap = await initializeDatabase();
    const res = validateAndAnalyzeBackup(importInput, snap);
    setAnalysis(res);
    if (!res.valid) {
      showToast({ message: res.error, kind: 'error' });
    }
  };

  const handleExecuteRestore = async () => {
    if (!analysis || !analysis.valid) return;
    const outcome = await applyBackupRestore({
      bundle: analysis.bundle,
      strategy,
    });
    await Promise.all([
      reloadDatabase(),
      refreshLifeData(),
      refreshGroupsData(),
    ]);
    setAnalysis(null);
    setImportInput('');
    showToast({
      message: `Restored ${outcome.importedCount} item(s), skipped ${outcome.skippedCount} duplicate(s).`,
      kind: 'success',
    });
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Data Backup & Restore"
        subtitle="Keep a safe copy of your records"
        showBack
        onBack={() => navigation.goBack()}
      />

      <AppCard title="Backup Status" elevated>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Your financial and personal records are stored privately on this
          device. Exporting a backup keeps your data safe if you switch phones
          or reinstall Avora.
        </Text>
        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, marginTop: 6 },
          ]}
        >
          Last Backup:{' '}
          {preferences.lastBackupAtUtc
            ? formatDateTime(preferences.lastBackupAtUtc)
            : 'No backup created yet'}
        </Text>
      </AppCard>

      <AppCard title="Export Your Data">
        <View style={styles.btnRow}>
          <AppButton
            title="Create Full Backup"
            size="sm"
            icon="download"
            onPress={handleExportJson}
          />
          <AppButton
            title="Export Spreadsheet (CSV)"
            size="sm"
            variant="secondary"
            icon="upload"
            onPress={handleExportCsv}
          />
        </View>
        {exportOutput ? (
          <View style={{ marginTop: spacing.sm }}>
            <InputField
              label="Backup Data (Copy or Save Safely)"
              value={exportOutput}
              onChangeText={() => undefined}
              multiline
              numberOfLines={5}
            />
          </View>
        ) : null}
      </AppCard>

      <AppCard
        title="Restore from Backup"
        subtitle="Checks for duplicates automatically so existing records aren't overwritten"
      >
        <InputField
          label="Paste Saved Backup Text"
          value={importInput}
          onChangeText={val => {
            setImportInput(val);
            setAnalysis(null);
          }}
          placeholder="Paste your saved Avora backup text here…"
          multiline
          numberOfLines={4}
          autoCapitalize="none"
        />
        <AppButton
          title="Check Backup"
          size="sm"
          variant="secondary"
          onPress={handleValidateImport}
        />

        {analysis && !analysis.valid ? (
          <Text
            style={[
              typography.caption,
              { color: colors.danger, marginTop: spacing.sm },
            ]}
          >
            {analysis.error}
          </Text>
        ) : null}

        {analysis && analysis.valid ? (
          <View
            style={[
              styles.reportBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
                marginTop: spacing.md,
              },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              Ready to Restore ({analysis.report.totalIncoming} records)
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.textSecondary, marginVertical: 4 },
              ]}
            >
              New items: {analysis.report.newCount} • Already present:{' '}
              {analysis.report.duplicateCount}
            </Text>
            <View style={[styles.btnRow, { marginVertical: 8 }]}>
              <AppButton
                title="Skip Duplicates"
                size="sm"
                variant={
                  strategy === 'skip_duplicates' ? 'primary' : 'secondary'
                }
                onPress={() => setStrategy('skip_duplicates')}
              />
              <AppButton
                title="Keep Both Copies"
                size="sm"
                variant={
                  strategy === 'import_as_copy' ? 'primary' : 'secondary'
                }
                onPress={() => setStrategy('import_as_copy')}
              />
            </View>
            <AppButton
              title="Restore Backup"
              fullWidth
              onPress={handleExecuteRestore}
            />
          </View>
        ) : null}
      </AppCard>

      <Text
        style={[
          typography.heading,
          { color: colors.text, marginBottom: spacing.sm },
        ]}
      >
        Recently Deleted ({deletedRecords.length})
      </Text>

      {deletedRecords.length === 0 ? (
        <EmptyState
          icon="trash"
          title="Recently Deleted is empty"
          description="Items you delete appear here so you can recover them if needed."
        />
      ) : (
        deletedRecords.map(rec => (
          <AppCard key={`${rec.entity}:${rec.id}`}>
            <View style={styles.trashRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  {rec.title}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {rec.subtitle} • Deleted {formatDateTime(rec.deletedAtUtc)}
                </Text>
              </View>
              <View style={styles.trashActions}>
                <AppButton
                  title="Restore"
                  size="sm"
                  variant="secondary"
                  onPress={async () => {
                    await restoreTrashRecord(rec.entity, rec.id);
                    showToast({ message: 'Item restored.', kind: 'success' });
                  }}
                />
                <AppButton
                  title="Remove"
                  size="sm"
                  variant="danger"
                  onPress={() => setConfirmPurge(rec)}
                />
              </View>
            </View>
          </AppCard>
        ))
      )}

      <ConfirmationDialog
        visible={Boolean(confirmPurge)}
        title="Permanently Remove Item?"
        message={`"${
          confirmPurge?.title ?? ''
        }" will be removed permanently and cannot be recovered.`}
        confirmLabel="Remove"
        destructive
        onCancel={() => setConfirmPurge(null)}
        onConfirm={async () => {
          if (confirmPurge) {
            await purgeTrashRecord(confirmPurge.entity, confirmPurge.id);
            showToast({ message: 'Removed permanently.', kind: 'warning' });
          }
          setConfirmPurge(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  reportBox: { borderWidth: 1, padding: 12 },
  trashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  trashActions: { flexDirection: 'row', gap: 6 },
});
